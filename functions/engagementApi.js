const { buildEngagementCandidates, engagementAllowed, DAY } = require('./domain/engagement');
const catalog = require('./domain/engagementCatalog.json');
const { hashKey, localClock, timeZoneFor } = require('./domain/careReminders');

const millis = value => typeof value?.toMillis === 'function' ? value.toMillis() : Number(value) || 0;
const prune = (value, cutoff) => Object.fromEntries(Object.entries(value || {}).filter(([, item]) => typeof item === 'number' ? item >= cutoff : (item.at || item.primaryAt || 0) >= cutoff));

async function runEngagementScheduler({ db, firestore, notifyUser, now = new Date() }) {
  const at = now.getTime();
  let currentQuiz;
  const loadQuiz = async () => {
    if (currentQuiz !== undefined) return currentQuiz;
    const snapshot = await firestore.collection('weeklyQuiz').where('startTime', '<=', now).orderBy('startTime', 'desc').limit(1).get();
    const document = snapshot.docs[0];
    currentQuiz = document && Array.isArray(document.data().questions) && document.data().questions.length ? { ...document.data(), id: document.id, startTime: millis(document.data().startTime), endTime: millis(document.data().endTime) } : null;
    return currentQuiz;
  };
  let cursor = null;
  const counts = { checked: 0, accepted: 0, skipped: 0, failed: 0 };
  for (;;) {
    let query = db.ref('users').orderByChild('notificationPreferences/push/engagement').endAt(true).limitToFirst(101);
    query = cursor ? query.startAt(true, cursor) : query.startAt(true);
    const page = [];
    (await query.once('value')).forEach(child => { if (child.key !== cursor) page.push([child.key, child.val()]); });
    for (const [uid, user] of page.slice(0, 100)) {
      counts.checked++;
      if (!engagementAllowed(user, now)) { counts.skipped++; continue; }
      try {
        const { date } = localClock(now, timeZoneFor(user));
        const read = path => db.ref(path).once('value').then(snapshot => snapshot.val() || {});
        const [pets, routines, records, state, devices, events, completions] = await Promise.all([
          read(`userPets/${uid}`), read(`careRoutines/${uid}`), read(`careDays/${uid}/${date}`), read(`notificationEngagementState/${uid}`), read(`notificationDevices/${uid}`),
          user.productMeasurementEnabled === false ? {} : db.ref(`productEvents/${uid}`).orderByChild('timestamp').limitToLast(50).once('value').then(snapshot => snapshot.val() || {}),
          read(`activityCompletions/${uid}/${date}`),
        ]);
        if (!user.fcmToken && !Object.values(devices).some(device => device?.token)) { counts.skipped++; continue; }
        if (state.days?.[date]?.status === 'accepted' || state.days?.[date]?.primaryAt) { counts.skipped++; continue; }
        const latestPosts = {};
        if (user.notificationPreferences.engagement?.categories?.memories !== false) {
          const petIds = Object.keys(pets).sort((a, b) => a.localeCompare(b));
          const selectedPet = petIds.length ? petIds[Math.floor(Date.parse(date) / DAY) % petIds.length] : null;
          await Promise.all((selectedPet ? [selectedPet] : []).map(async id => {
            const posts = await db.ref(`petPosts/${id}`).orderByChild('timestamp').limitToLast(1).once('value');
            latestPosts[id] = Math.max(0, ...Object.values(posts.val() || {}).map(post => millis(post.timestamp)));
          }));
        }
        const quiz = user.notificationPreferences.engagement?.categories?.learning === false ? null : await loadQuiz();
        const quizCompleted = quiz ? (await firestore.collection(`users/${uid}/quizHistory`).where('quizId', '==', quiz.id).limit(1).get()).docs.length > 0 : false;
        const context = { user, pets, routines, records, events, latestPosts, quiz, quizCompleted, completions, now };
        if (!buildEngagementCandidates({ ...context, state }).length) { counts.skipped++; continue; }
        const stateRef = db.ref(`notificationEngagementState/${uid}`);
        const claim = await stateRef.transaction(current => {
          current = current || {};
          const day = current.days?.[date];
          if (day?.status === 'accepted' || day?.primaryAt || day?.leaseUntil > at) return;
          const candidates = buildEngagementCandidates({ ...context, state: current });
          const candidate = day?.templateId ? candidates.find(item => item.templateId === day.templateId) : candidates[0];
          if (!candidate) return;
          return { ...current, days: { ...prune(current.days, at - 14 * DAY), [date]: { status: 'sending', at, leaseUntil: at + 120000, templateId: candidate.templateId, notificationId: candidate.id } } };
        });
        if (!claim.committed) { counts.skipped++; continue; }
        const selected = buildEngagementCandidates({ ...context, state: claim.snapshot.val() }).find(item => item.templateId === claim.snapshot.val().days[date].templateId);
        // Recheck consent and a newly arrived care/message notification after claiming.
        const freshUser = await read(`users/${uid}`);
        const freshState = await read(`notificationEngagementState/${uid}`);
        if (!selected || !buildEngagementCandidates({ ...context, user: freshUser, state: freshState }).some(item => item.templateId === selected.templateId)) {
          await stateRef.child(`days/${date}`).update({ status: 'skipped', leaseUntil: null }); counts.skipped++; continue;
        }
        const result = await notifyUser(uid, { ...selected, deliveryKey: selected.id });
        await stateRef.transaction(current => {
          // Admin RTDB transactions may first run with an empty local cache.
          // Supply the known snapshot so that an abort does not strand the lease.
          current = current || freshState;
          if (current?.days?.[date]?.notificationId !== selected.id) return;
          const accepted = result?.accepted > 0;
          return { ...current,
            ...(accepted ? { lastSentAt: at, lastCategory: selected.category, unopened: (current.lastOpenedAt || 0) >= (current.lastSentAt || 1) ? 1 : (current.unopened || 0) + 1, ...(selected.category === 'reengagement' ? { lastReturnAt: at } : {}), history: { ...prune(current.history, at - 30 * DAY), [selected.templateId]: at } } : {}),
            days: { ...current.days, [date]: { ...current.days[date], status: accepted ? 'accepted' : result?.failed ? 'failed' : 'skipped', leaseUntil: null } },
          };
        });
        if (result?.accepted) counts.accepted++; else if (result?.failed) counts.failed++; else counts.skipped++;
      } catch (error) { counts.failed++; console.warn('[dailyEngagementNotifications] Account processing failed', error.code || 'unknown'); }
    }
    if (page.length < 100) break;
    cursor = page[99][0];
  }
  return counts;
}

module.exports = ({ functions, admin, notifyUser }) => {
  const requireUser = context => {
    if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Sign in to continue.');
    return context.auth.uid;
  };
  return {
    dailyEngagementNotifications: functions.runWith({ memory: '512MB', timeoutSeconds: 540 }).pubsub.schedule('*/30 * * * *').timeZone('UTC').onRun(async () => {
      const result = await runEngagementScheduler({ db: admin.database(), firestore: admin.firestore(), notifyUser });
      console.log('[dailyEngagementNotifications]', result);
      return result;
    }),
    recordEngagementOpen: functions.https.onCall(async (data, context) => {
      const uid = requireUser(context);
      if (!/^[a-f0-9]{40}$/.test(data?.notificationId || '')) throw new functions.https.HttpsError('invalid-argument', 'Invalid notification.');
      const stateRef = admin.database().ref(`notificationEngagementState/${uid}`);
      const existing = (await stateRef.once('value')).val();
      if (!Object.values(existing?.days || {}).some(day => day.notificationId === data.notificationId)) return { recorded: false };
      const result = await stateRef.transaction(state => {
        state = state || existing;
        if (!state || !Object.values(state.days || {}).some(day => day.notificationId === data.notificationId)) return;
        return { ...state, lastOpenedAt: Date.now(), unopened: 0 };
      });
      return { recorded: result.committed };
    }),
    completePetActivity: functions.https.onCall(async (data, context) => {
      const uid = requireUser(context);
      const { petId, activityId } = data || {};
      if (typeof petId !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(petId) || !catalog.some(activity => activity.id === activityId)) throw new functions.https.HttpsError('invalid-argument', 'Choose a pet and an available activity.');
      const db = admin.database();
      const [pet, user] = await Promise.all([db.ref(`userPets/${uid}/${petId}`).once('value'), db.ref(`users/${uid}`).once('value')]);
      if (!pet.exists()) throw new functions.https.HttpsError('permission-denied', 'Choose a pet you own.');
      const { speciesFor } = require('./domain/engagement');
      if (catalog.find(activity => activity.id === activityId).species !== speciesFor(pet.val())) throw new functions.https.HttpsError('invalid-argument', 'Choose an activity for this pet type.');
      const { date } = localClock(new Date(), timeZoneFor(user.val() || {}));
      const saved = await db.ref(`activityCompletions/${uid}/${date}/${petId}/${activityId}`).transaction(current => current || { completedAt: Date.now() });
      return { saved: true, date, completedAt: saved.snapshot.val().completedAt };
    }),
  };
};
module.exports.runEngagementScheduler = runEngagementScheduler;
