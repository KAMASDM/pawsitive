const { localClock, timeZoneFor, isQuietTime, hashKey, buildHealthReminders, buildRoutineBriefing, channelEnabled } = require('./careReminders');
const activities = require('./engagementCatalog.json');
const DAY = 86400000;
const CATEGORY_KEYS = ['activities', 'localDiscovery', 'learning', 'memories', 'reengagement'];
const objects = value => Object.entries(value || {}).filter(([, item]) => item && typeof item === 'object');
const timeMinutes = value => /^([01]\d|2[0-3]):[0-5]\d$/.test(value || '') ? Number(value.slice(0, 2)) * 60 + Number(value.slice(3)) : null;
const clean = value => typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 80) : '';
const speciesFor = pet => ['dog', 'cat'].includes(String(pet?.type).toLowerCase()) ? String(pet.type).toLowerCase() : 'other';

function engagementAllowed(user, now = new Date()) {
  const prefs = user?.notificationPreferences;
  if (prefs?.push?.enabled === false || prefs?.push?.engagement !== true || isQuietTime(user, now)) return false;
  const current = timeMinutes(localClock(now, timeZoneFor(user)).time);
  const chosen = timeMinutes(prefs.engagement?.time) ?? 1080;
  // A late scheduler must not wake someone with yesterday's suggestion.
  return current >= chosen && current < Math.min(chosen + 120, 1440);
}

function buildEngagementCandidates({ user, pets = {}, routines = {}, records = {}, events = {}, state = {}, latestPosts = {}, completions = {}, quiz = null, quizCompleted = false, now = new Date() }) {
  if (!engagementAllowed(user, now)) return [];
  const timestamp = now.getTime();
  const { date } = localClock(now, timeZoneFor(user));
  if (state.days?.[date]?.primaryAt) return [];
  if (buildHealthReminders(pets, user, now).some(item => channelEnabled(user, 'push', item.type))) return [];
  if (user.notificationPreferences.push.routines === true && buildRoutineBriefing(routines, records, pets, user, now)) return [];
  const ignored = state.unopened || 0;
  const cooldown = ignored >= 6 ? 7 * DAY : ignored >= 3 ? 3 * DAY : 20 * 3600000;
  if (state.lastSentAt && timestamp - state.lastSentAt < cooldown) return [];
  const measured = user.productMeasurementEnabled !== false ? Object.values(events || {}).filter(event => Number.isFinite(event?.timestamp) && event.timestamp <= timestamp && timestamp - event.timestamp <= 90 * DAY) : [];
  const lastSession = Math.max(0, ...measured.filter(event => event.name === 'session_started').map(event => event.timestamp));
  if (lastSession && timestamp - lastSession < 2 * 3600000) return [];
  const categories = user.notificationPreferences.engagement?.categories || {};
  const result = [];
  const add = (templateId, category, title, body, path, score, extra = {}) => {
    if (categories[category] === false) return;
    if (state.history?.[templateId] && timestamp - state.history[templateId] < 7 * DAY) return;
    const recentCategory = state.lastCategory === category && timestamp - (state.lastSentAt || 0) < 2 * DAY;
    result.push({ id: hashKey(`engagement|${date}`), type: 'engagement', templateId, category, title, body, score: score - (recentCategory ? 30 : 0), data: { click_action: path, ...extra } });
  };
  const owned = objects(pets).sort(([a], [b]) => a.localeCompare(b));
  const pet = owned.length ? owned[Math.floor(Date.parse(date) / DAY) % owned.length] : null;
  if (pet) {
    const [petId, value] = pet;
    const name = clean(value.name) || 'your pet';
    const activeRoutines = objects(routines).some(([, routine]) => routine.active && pets[routine.petId]);
    if (!activeRoutines) add('starter-plan', 'activities', 'Make care a little easier', `Choose one everyday routine for ${name}.`, `/care/${encodeURIComponent(petId)}/start`, 75);
    for (const activity of activities.filter(item => item.species === speciesFor(value))) {
      if (completions[petId]?.[activity.id]) continue;
      add(activity.id, 'activities', activity.title, activity.body.replaceAll('{petName}', name), `/learn/activities/${activity.id}?pet=${encodeURIComponent(petId)}`, 50, { petId, activityId: activity.id });
    }
    const lastPost = latestPosts[petId];
    if (!lastPost || timestamp - lastPost >= 7 * DAY) add('save-memory', 'memories', 'One little moment, worth keeping', `Add a photo to ${name}’s memories.`, `/community?compose=1&pet=${encodeURIComponent(petId)}`, 45);
    if (lastSession && timestamp - lastSession >= 3 * DAY && timestamp - (state.lastReturnAt || 0) >= 3 * DAY) {
      add('gentle-return', 'reengagement', 'A little time together today?', `Pick one simple activity for you and ${name}.`, `/learn/activities?pet=${encodeURIComponent(petId)}`, 85);
    }
  }
  const saved = objects(user.savedPlaces).filter(([, item]) => Number.isFinite(item.savedAt) && timestamp - item.savedAt >= DAY);
  if (saved.length) add('saved-place', 'localDiscovery', 'Keep your options close', 'Review the current details for a place you saved.', '/saved?tab=places', 65);
  const city = clean(user.onboarding?.city || user.city);
  if (city && pet) {
    const searches = measured.filter(event => /^service_(vet|grooming|boarding|training|store)_searched$/.test(event.name)).sort((a, b) => b.timestamp - a.timestamp);
    const service = searches[0]?.name.split('_')[1] || 'vet';
    const labels = { vet: 'veterinary services', grooming: 'pet grooming', boarding: 'pet boarding', training: 'pet training', store: 'pet stores' };
    add(`local-${service}`, 'localDiscovery', `Explore services around ${city}`, `Search for ${labels[service]} in your saved city and compare provider details.`, `/resource?service=${service}`, 40);
  }
  if (quiz && !quizCompleted && quiz.startTime <= timestamp && quiz.endTime > timestamp) {
    const interested = (Array.isArray(user.onboarding?.interests) && user.onboarding.interests.includes('Learning')) || measured.some(event => event.screen === 'learn' || event.name === 'quiz_completed');
    if (interested) add(`quiz-${hashKey(quiz.id).slice(0, 16)}`, 'learning', 'A little pet knowledge for today', 'Try the current pet quiz and learn something new.', '/quiz', 60);
  }
  // Rotate equally relevant suggestions deterministically, including across retries.
  return result.sort((a, b) => b.score - a.score || hashKey(`${date}|${a.templateId}`).localeCompare(hashKey(`${date}|${b.templateId}`)));
}

module.exports = { CATEGORY_KEYS, engagementAllowed, buildEngagementCandidates, speciesFor, DAY };
