// Counts are aggregated measured activity. A visit is not proof of a successful action.
const USEFUL_ACTIONS = new Set(['routine_completed', 'health_record_saved', 'medication_saved', 'record_import_saved', 'memory_created', 'quiz_completed', 'activity_completed', 'place_saved', 'care_invitation_accepted']);
function summarizeUsage(accounts, now = Date.now(), days = 7) {
  const since = now - days * 86400000;
  const summary = { windowDays: days, activeAccounts: 0, sessions: 0, accountsWithUsefulAction: 0, featureVisits: {}, actions: {}, serviceSearches: {}, dailyMoment: { viewedAccounts: 0, openedAccounts: 0, completedAccounts: 0 } };
  for (const records of Object.values(accounts || {})) {
    const events = Object.values(records || {}).filter(event => Number.isFinite(event?.timestamp) && event.timestamp >= since && event.timestamp <= now);
    if (!events.length) continue;
    summary.activeAccounts++;
    summary.sessions += new Set(events.map(event => event.sessionId).filter(Boolean)).size;
    if (events.some(event => USEFUL_ACTIONS.has(event.name))) summary.accountsWithUsefulAction++;
    for (const [name, key] of [['activity_viewed', 'viewedAccounts'], ['daily_idea_opened', 'openedAccounts'], ['activity_completed', 'completedAccounts']]) if (events.some(event => event.name === name && event.screen === 'home')) summary.dailyMoment[key]++;
    const visited = new Set(), acted = new Set(), searched = new Set();
    for (const event of events) {
      if (event.name === 'feature_opened' && typeof event.screen === 'string') visited.add(event.screen);
      if (USEFUL_ACTIONS.has(event.name)) acted.add(event.name);
      if (/^service_(walker|vet|grooming|boarding|training|store)_searched$/.test(event.name)) searched.add(event.name.slice(8, -9));
    }
    for (const [keys, target] of [[visited, summary.featureVisits], [acted, summary.actions], [searched, summary.serviceSearches]]) for (const key of keys) target[key] = (target[key] || 0) + 1;
  }
  return summary;
}
module.exports = { summarizeUsage };
