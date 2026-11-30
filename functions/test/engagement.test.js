const { test } = require('node:test');
const assert = require('node:assert/strict');
const { buildEngagementCandidates, engagementAllowed, DAY } = require('../domain/engagement');
const { channelEnabled, localClock } = require('../domain/careReminders');
const catalog = require('../domain/engagementCatalog.json');
const now = new Date('2026-11-27T18:30:00Z');
const user = () => ({ notificationPreferences: { timeZone: 'UTC', push: { engagement: true }, engagement: { time: '18:00' } } });
const context = extra => ({ user: user(), pets: { milo: { name: 'Milo', type: 'Dog' } }, routines: { play: { active: true, petId: 'milo', startDate: '2020-01-01' } }, now, ...extra });

test('daily ideas require explicit consent, push permission, local time and quiet-hour eligibility', () => {
  assert.equal(engagementAllowed({}, now), false);
  assert.equal(channelEnabled({}, 'push', 'engagement'), false);
  assert.equal(channelEnabled(user(), 'email', 'engagement'), false);
  assert.equal(engagementAllowed(user(), now), true);
  const value = user(); value.notificationPreferences.push.enabled = false;
  assert.equal(engagementAllowed(value, now), false);
  value.notificationPreferences.push.enabled = true;
  value.notificationPreferences.quietHours = { enabled: true, start: '18:00', end: '07:00' };
  assert.equal(engagementAllowed(value, now), false);
  assert.equal(engagementAllowed(user(), new Date('2026-11-27T20:00:00Z')), false);
  const india = user(); india.notificationPreferences.timeZone = 'Asia/Kolkata';
  assert.equal(engagementAllowed(india, new Date('2026-11-27T12:30:00Z')), true);
  assert.equal(localClock(new Date('2026-11-27T23:45:00Z'), 'Asia/Kolkata').date, '2026-11-28');
});

test('activity ideas match the selected species and link to real catalog content', () => {
  for (const type of ['Dog', 'Cat', 'Rabbit']) {
    const result = buildEngagementCandidates(context({ pets: { milo: { name: 'Milo', type } } }));
    const ideas = result.filter(item => item.data.activityId);
    assert.ok(ideas.length);
    for (const idea of ideas) {
      const activity = catalog.find(item => item.id === idea.data.activityId);
      assert.equal(activity.species, type === 'Rabbit' ? 'other' : type.toLowerCase());
      assert.match(idea.data.click_action, /^\/learn\/activities\//);
      assert.doesNotMatch(idea.body, /undefined|\{petName\}/);
    }
  }
});

test('care reminders and same-day useful notifications suppress optional suggestions', () => {
  const care = context({ pets: { milo: { name: 'Milo', type: 'Dog', vaccinations: [{ nextDue: '2026-11-28' }] } } });
  assert.deepEqual(buildEngagementCandidates(care), []);
  const pending = context(); pending.user.notificationPreferences.push.routines = true;
  assert.deepEqual(buildEngagementCandidates(pending), []);
  assert.deepEqual(buildEngagementCandidates(context({ state: { days: { '2026-11-27': { primaryAt: now.getTime() - 1000 } } } })), []);
});

test('completed activities, saved routines, recent memories and opted-out categories are skipped', () => {
  const result = buildEngagementCandidates(context({ completions: { milo: { 'dog-sniff': { completedAt: now.getTime() } } }, latestPosts: { milo: now.getTime() - DAY } }));
  assert.equal(result.some(item => ['dog-sniff', 'save-memory', 'starter-plan'].includes(item.templateId)), false);
  const value = user(); value.notificationPreferences.engagement.categories = { activities: false, localDiscovery: false, learning: false, memories: false, reengagement: false };
  assert.deepEqual(buildEngagementCandidates(context({ user: value })), []);
});

test('suggestions rotate without repeating a template for seven days', () => {
  const first = buildEngagementCandidates(context());
  const history = { [first[0].templateId]: now.getTime() - DAY };
  const next = buildEngagementCandidates(context({ state: { history } }));
  assert.ok(next.length);
  assert.equal(next.some(item => item.templateId === first[0].templateId), false);
  assert.deepEqual(buildEngagementCandidates(context()), first);
});

test('ignored campaigns reduce frequency and recent sessions avoid an unnecessary push', () => {
  assert.deepEqual(buildEngagementCandidates(context({ state: { lastSentAt: now.getTime() - 2 * DAY, unopened: 3 } })), []);
  assert.deepEqual(buildEngagementCandidates(context({ state: { lastSentAt: now.getTime() - 6 * DAY, unopened: 6 } })), []);
  assert.deepEqual(buildEngagementCandidates(context({ events: { one: { name: 'session_started', timestamp: now.getTime() - 1000 } } })), []);
});

test('measurement opt-out ignores behavioural history while retaining chosen preferences', () => {
  const value = user(); value.productMeasurementEnabled = false;
  const result = buildEngagementCandidates(context({ user: value, events: { one: { name: 'session_started', timestamp: now.getTime() - 5 * DAY } } }));
  assert.ok(result.length);
  assert.equal(result.some(item => item.category === 'reengagement'), false);
});

test('local discovery uses saved city and permitted service interest without invented listings', () => {
  const value = user(); value.onboarding = { city: 'Pune' };
  const result = buildEngagementCandidates(context({ user: value, events: { one: { name: 'service_grooming_searched', timestamp: now.getTime() - DAY } } }));
  const local = result.find(item => item.templateId === 'local-grooming');
  assert.match(local.body, /Search for pet grooming/);
  assert.match(local.data.click_action, /service=grooming/);
  assert.doesNotMatch(local.body, /available|highly rated|walkers/i);
});

test('quizzes need current content, learning interest and no existing completion', () => {
  const value = user(); value.onboarding = { interests: ['Learning'] };
  const quiz = { id: 'current', startTime: now.getTime() - DAY, endTime: now.getTime() + DAY };
  assert.ok(buildEngagementCandidates(context({ user: value, quiz })).some(item => item.category === 'learning'));
  assert.equal(buildEngagementCandidates(context({ user: value, quiz, quizCompleted: true })).some(item => item.category === 'learning'), false);
  assert.equal(buildEngagementCandidates(context({ user: value, quiz: { ...quiz, endTime: now.getTime() - 1 } })).some(item => item.category === 'learning'), false);
});
