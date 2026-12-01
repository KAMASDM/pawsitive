const { buildUserInsights, userTimeline } = require('./domain/adminInsights');

module.exports = ({ functions, admin, adminEmail }) => {
  const requireAdmin = context => {
    if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Sign in to continue.');
    if (context.auth.token.role !== 'admin' && (context.auth.token.email || '').toLowerCase() !== adminEmail) throw new functions.https.HttpsError('permission-denied', 'Admin access is required.');
  };
  const read = path => admin.database().ref(path).once('value').then(snapshot => snapshot.val() || {});
  const listAccounts = async () => {
    const accounts = [];
    let pageToken;
    do {
      const page = await admin.auth().listUsers(1000, pageToken);
      for (const user of page.users) accounts.push({ uid: user.uid, email: user.email || '', displayName: user.displayName || '', createdAt: Date.parse(user.metadata.creationTime) || 0, lastSignInAt: Date.parse(user.metadata.lastRefreshTime || user.metadata.lastSignInTime) || 0 });
      pageToken = page.pageToken;
    } while (pageToken && accounts.length < 20000);
    return accounts;
  };

  return {
    // Read-only. With `uid`, one person's recent activity; otherwise the whole report.
    getAdminUserInsights: functions.runWith({ memory: '1GB', timeoutSeconds: 120, maxInstances: 3 }).https.onCall(async (data, context) => {
      requireAdmin(context);
      if (data?.uid !== undefined) {
        if (typeof data.uid !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(data.uid)) throw new functions.https.HttpsError('invalid-argument', 'Invalid user.');
        const [events, completions] = await Promise.all([read(`productEvents/${data.uid}`), read(`activityCompletions/${data.uid}`)]);
        return { timeline: userTimeline(events, completions) };
      }
      const days = [7, 30, 90].includes(data?.days) ? data.days : 30;
      const [accounts, profiles, pets, events, completions] = await Promise.all([listAccounts(), read('users'), read('userPets'), read('productEvents'), read('activityCompletions')]);
      const slim = Object.fromEntries(Object.entries(profiles).map(([uid, profile]) => [uid, { displayName: profile?.displayName, email: profile?.email, createdAt: profile?.createdAt, productMeasurementEnabled: profile?.productMeasurementEnabled }]));
      return buildUserInsights({ accounts, profiles: slim, pets, events, completions, days });
    }),
  };
};
