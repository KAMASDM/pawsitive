const test = require('node:test');
const assert = require('node:assert/strict');
const { buildUserInsights, userTimeline } = require('../domain/adminInsights');

const now = Date.UTC(2026, 11, 2, 12);
const DAY = 86400000;
const event = (name, daysAgo, extra = {}) => ({ name, screen: 'home', sessionId: `s${daysAgo}`, platform: 'browser', timestamp: now - daysAgo * DAY, ...extra });

test('ranks activity types by how many users did them, inside the window', () => {
  const report = buildUserInsights({
    now, days: 30,
    accounts: [{ uid: 'a', email: 'a@example.com', createdAt: now - 5 * DAY, lastSignInAt: now - DAY }, { uid: 'b', email: 'b@example.com', createdAt: now - 200 * DAY, lastSignInAt: now - 100 * DAY }, { uid: 'c', createdAt: now - 60 * DAY }],
    profiles: { a: { displayName: 'Asha' }, b: { displayName: 'Bela', productMeasurementEnabled: false }, d: { displayName: 'Dev' } },
    pets: { a: { p1: {}, p2: {} }, c: { p3: {} } },
    events: {
      a: { 1: event('routine_completed', 1), 2: event('routine_completed', 2), 3: event('quiz_completed', 2), 4: event('feature_opened', 1, { screen: 'care' }), 5: event('session_started', 1), 6: event('routine_completed', 45) },
      c: { 1: event('routine_created', 3, { platform: 'installed' }), 2: event('feature_opened', 3, { screen: 'care' }), 3: event('feature_opened', 3, { screen: 'shop' }) },
    },
    completions: { a: { '2026-12-01': { p1: { 'dog-sniff': { completedAt: now - DAY } } }, '2026-09-01': { p1: { 'dog-toy': { completedAt: 1 } } } }, c: { '2026-11-30': { p3: { 'dog-sniff': { completedAt: now - 2 * DAY } } } } },
  });
  assert.deepEqual(report.totals, { users: 4, activeUsers: 2, newUsers: 1, withPets: 2, measurementOff: 1, sessions: 3 });
  assert.deepEqual(report.activityTypes.map(type => [type.id, type.users, type.actions]), [['routines', 2, 3], ['learning', 1, 1]]);
  assert.deepEqual(report.sections.map(section => [section.id, section.users]), [['care', 2], ['shop', 1]]);
  assert.deepEqual(report.petActivities.map(item => [item.id, item.users, item.actions]), [['dog-sniff', 2, 2]]);
  assert.equal(report.petActivities[0].label, 'A little sniffing adventure');
  const [first] = report.users;
  assert.deepEqual([first.uid, first.name, first.pets, first.actions, first.topActivity, first.petActivities], ['a', 'Asha', 2, 3, 'Daily care routines', 1]);
  assert.equal(report.users.find(user => user.uid === 'c').installed, true);
  assert.equal(report.users.find(user => user.uid === 'b').measurementOff, true);
  assert.equal(report.users.find(user => user.uid === 'd').name, 'Dev');
});

test('an empty project produces an empty report', () => {
  const report = buildUserInsights({ now });
  assert.equal(report.totals.users, 0);
  assert.deepEqual([report.users, report.activityTypes, report.sections, report.petActivities], [[], [], [], []]);
});

test('a timeline is newest first, readable, and skips passive views', () => {
  const timeline = userTimeline({ 1: event('service_vet_searched', 3), 2: event('feature_opened', 1, { screen: 'shop' }), 3: event('activity_viewed', 0), 4: { name: 'broken' } }, { '2026-12-01': { p1: { 'dog-sniff': { completedAt: now - 2 * DAY } } } });
  assert.deepEqual(timeline.map(item => item.label), ['Visited Shop', 'Did “A little sniffing adventure” with their pet', 'Searched for a vet']);
  assert.equal(userTimeline(null, null).length, 0);
});
