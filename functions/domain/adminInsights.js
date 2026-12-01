// Admin view of who uses Pawppy and what they do. Built from first-party product
// events (kept for 90 days, absent for people who turned measurement off), saved
// pet-activity completions and account records. Counts describe measured activity only.
const catalog = require('./engagementCatalog.json');

const DAY = 86400000;
// Each measured action belongs to one activity type. Sessions, sign-up and
// onboarding are not preferences, so they are left out of the ranking.
const ACTIVITY_TYPES = [
  { id: 'routines', label: 'Daily care routines', events: ['routine_created', 'routine_completed', 'routine_corrected', 'starter_plan_saved'] },
  { id: 'health', label: 'Health records', events: ['health_record_saved', 'medication_saved', 'record_import_started', 'record_import_saved'] },
  { id: 'activities', label: 'Pet activity ideas', events: ['daily_idea_opened', 'activity_completed'] },
  { id: 'services', label: 'Finding services', events: ['service_walker_searched', 'service_vet_searched', 'service_grooming_searched', 'service_boarding_searched', 'service_training_searched', 'service_store_searched'] },
  { id: 'places', label: 'Pet-friendly places', events: ['place_viewed', 'place_saved'] },
  { id: 'learning', label: 'Quizzes and learning', events: ['quiz_completed'] },
  { id: 'memories', label: 'Memories and community', events: ['memory_created'] },
  { id: 'family', label: 'Family and caregivers', events: ['care_invitation_shared', 'care_invitation_accepted', 'handover_saved', 'care_update_saved'] },
  { id: 'sharing', label: 'Safety and weekly cards', events: ['safety_card_enabled', 'safety_card_shared', 'weekly_card_created', 'weekly_card_shared'] },
  { id: 'reminders', label: 'Reminders and settings', events: ['notification_setup_succeeded', 'notification_opened', 'preferences_saved'] },
];
const TYPE_OF = Object.fromEntries(ACTIVITY_TYPES.flatMap(type => type.events.map(name => [name, type.id])));
const TYPE_LABEL = Object.fromEntries(ACTIVITY_TYPES.map(type => [type.id, type.label]));
const SECTION_LABELS = { home: 'Home', pets: 'My pets', care: 'Care', notifications: 'Notifications', settings: 'Settings', discover: 'Discover', shop: 'Shop', activity: 'Challenges', learn: 'Learn', services: 'Services', community: 'Community', profile: 'Profile', family: 'Family', login: 'Sign in', other: 'Other' };
const EVENT_LABELS = {
  session_started: 'Opened the app', signup_completed: 'Signed up', onboarding_started: 'Started onboarding', onboarding_completed: 'Finished onboarding', onboarding_skipped: 'Skipped onboarding', feature_opened: 'Visited', pet_created: 'Added a pet',
  routine_created: 'Created a routine', routine_completed: 'Completed a routine', routine_corrected: 'Corrected a routine', starter_plan_saved: 'Saved a starter plan',
  health_record_saved: 'Saved a health record', medication_saved: 'Saved a medication', record_import_started: 'Started a record import', record_import_saved: 'Imported a record',
  daily_idea_opened: 'Opened the daily idea', activity_viewed: 'Saw the daily idea', activity_completed: 'Completed a pet activity',
  place_viewed: 'Viewed a place', place_saved: 'Saved a place', quiz_completed: 'Completed a quiz', memory_created: 'Saved a memory',
  care_invitation_shared: 'Invited a caregiver', care_invitation_accepted: 'Accepted a care invitation', handover_saved: 'Saved care instructions', care_update_saved: 'Posted a care update',
  safety_card_enabled: 'Enabled a safety card', safety_card_shared: 'Shared a safety card', weekly_card_created: 'Created a weekly card', weekly_card_shared: 'Shared a weekly card',
  notification_setup_succeeded: 'Turned on notifications', notification_setup_failed: 'Notification setup failed', notification_opened: 'Opened a notification', preferences_saved: 'Saved preferences',
  safety_link_signup: 'Joined from a safety card', week_link_signup: 'Joined from a weekly card', family_link_signup: 'Joined from a family invite',
};
const eventLabel = event => {
  const service = /^service_(\w+)_searched$/.exec(event.name || '');
  if (service) return `Searched for ${service[1] === 'vet' ? 'a vet' : service[1] === 'store' ? 'a pet store' : service[1]}`;
  if (event.name === 'feature_opened') return `Visited ${SECTION_LABELS[event.screen] || 'a page'}`;
  return EVENT_LABELS[event.name] || 'Other activity';
};
const validEvents = records => Object.values(records || {}).filter(event => event && Number.isFinite(event.timestamp) && typeof event.name === 'string');
const rank = (map, extra = () => ({})) => [...map.entries()].map(([id, value]) => ({ id, users: value.users.size, actions: value.actions, ...extra(id) })).sort((a, b) => b.users - a.users || b.actions - a.actions || String(a.id).localeCompare(String(b.id)));
const bump = (map, id, uid, amount = 1) => { const entry = map.get(id) || { users: new Set(), actions: 0 }; entry.users.add(uid); entry.actions += amount; map.set(id, entry); };

function buildUserInsights({ accounts = [], profiles = {}, pets = {}, events = {}, completions = {}, now = Date.now(), days = 30 } = {}) {
  const since = now - days * DAY;
  const sinceDay = new Date(since).toISOString().slice(0, 10);
  const types = new Map(), sections = new Map(), ideas = new Map();
  const totals = { users: 0, activeUsers: 0, newUsers: 0, withPets: 0, measurementOff: 0, sessions: 0 };
  const known = new Map(accounts.map(account => [account.uid, account]));
  for (const uid of Object.keys(profiles || {})) if (!known.has(uid)) known.set(uid, { uid });

  const users = [...known.values()].map(account => {
    const uid = account.uid;
    const profile = profiles?.[uid] || {};
    const all = validEvents(events?.[uid]);
    const recent = all.filter(event => event.timestamp >= since && event.timestamp <= now);
    const perType = {};
    let actions = 0;
    for (const event of recent) {
      const type = TYPE_OF[event.name];
      if (type) { bump(types, type, uid); perType[type] = (perType[type] || 0) + 1; actions++; }
      if (event.name === 'feature_opened' && SECTION_LABELS[event.screen] && event.screen !== 'login') bump(sections, event.screen, uid);
    }
    let completed = 0;
    for (const [day, byPet] of Object.entries(completions?.[uid] || {})) {
      if (day < sinceDay) continue;
      for (const done of Object.values(byPet || {})) for (const id of Object.keys(done || {})) { bump(ideas, id, uid); completed++; }
    }
    const sessions = new Set(recent.map(event => event.sessionId).filter(Boolean)).size;
    const lastEvent = all.reduce((latest, event) => Math.max(latest, event.timestamp), 0);
    const lastActiveAt = Math.max(lastEvent, Number(account.lastSignInAt) || 0) || null;
    const joinedAt = Number(account.createdAt) || Number(profile.createdAt) || null;
    const petCount = Object.keys(pets?.[uid] || {}).length;
    const measurementOff = profile.productMeasurementEnabled === false;
    const top = Object.entries(perType).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
    totals.users++;
    if (recent.length || (lastActiveAt && lastActiveAt >= since)) totals.activeUsers++;
    if (joinedAt && joinedAt >= since) totals.newUsers++;
    if (petCount) totals.withPets++;
    if (measurementOff) totals.measurementOff++;
    totals.sessions += sessions;
    return { uid, name: String(profile.displayName || account.displayName || '').trim() || 'Unnamed', email: account.email || profile.email || '', joinedAt, lastActiveAt, pets: petCount, sessions, actions, petActivities: completed, topActivity: top ? TYPE_LABEL[top[0]] : '', measurementOff, installed: recent.some(event => event.platform === 'installed') };
  }).sort((a, b) => (b.lastActiveAt || 0) - (a.lastActiveAt || 0) || a.name.localeCompare(b.name));

  const byId = Object.fromEntries(catalog.map(item => [item.id, item]));
  return {
    windowDays: days, generatedAt: now, totals, users,
    activityTypes: rank(types, id => ({ label: TYPE_LABEL[id] })),
    sections: rank(sections, id => ({ label: SECTION_LABELS[id] })),
    petActivities: rank(ideas, id => ({ label: byId[id]?.title || id, species: byId[id]?.species || '' })).slice(0, 12),
  };
}

// One person's recent measured activity, newest first.
function userTimeline(records, completions, limit = 80) {
  const byId = Object.fromEntries(catalog.map(item => [item.id, item]));
  const items = validEvents(records).filter(event => event.name !== 'activity_viewed').map(event => ({ at: event.timestamp, label: eventLabel(event), type: TYPE_LABEL[TYPE_OF[event.name]] || '', platform: event.platform === 'installed' ? 'Installed app' : 'Browser' }));
  for (const byPet of Object.values(completions || {})) for (const done of Object.values(byPet || {})) for (const [id, record] of Object.entries(done || {})) {
    if (Number.isFinite(record?.completedAt)) items.push({ at: record.completedAt, label: `Did “${byId[id]?.title || 'a pet activity'}” with their pet`, type: TYPE_LABEL.activities, platform: '' });
  }
  return items.sort((a, b) => b.at - a.at).slice(0, limit);
}

module.exports = { ACTIVITY_TYPES, buildUserInsights, userTimeline };
