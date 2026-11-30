const { test, before, after, beforeEach, mock } = require('node:test');
const assert = require('node:assert/strict');
process.env.FIREBASE_DATABASE_EMULATOR_HOST = '127.0.0.1:9015';
process.env.GCLOUD_PROJECT = 'demo-pawppy';
process.env.FIREBASE_CONFIG = JSON.stringify({ projectId: 'demo-pawppy', databaseURL: 'https://demo-pawppy-default-rtdb.firebaseio.com' });
const handlers = require('../functions');
const admin = require('../functions/node_modules/firebase-admin');
const db = admin.database();
let sends, failures;
const user = (extra = {}) => ({ productMeasurementEnabled: false, notificationPreferences: { timeZone: 'UTC', email: { enabled: false }, push: { engagement: true }, engagement: { time: '18:00', categories: { activities: true, memories: false, learning: false, localDiscovery: false, reengagement: false } } }, ...extra });
const context = uid => ({ auth: { uid, token: { email_verified: true } } });
const seed = async (uid = 'alice', extra = {}) => db.ref().update({
  [`users/${uid}`]: user(extra),
  [`userPets/${uid}/milo`]: { name: 'Milo', type: 'Dog' },
  [`careRoutines/${uid}/play`]: { active: true, petId: 'milo', startDate: '2020-01-01' },
  [`notificationDevices/${uid}/one`]: { token: `${uid}-local-token-one` },
  [`notificationDevices/${uid}/two`]: { token: `${uid}-local-token-two` },
});

before(() => {
  mock.timers.enable({ apis: ['Date'], now: new Date('2026-11-27T18:30:00Z') });
  mock.method(admin.messaging(), 'send', async message => { sends.push(message); if (failures > 0) { failures--; throw Object.assign(new Error('Test provider failure'), { code: 'messaging/server-unavailable' }); } return 'local-provider-acceptance'; });
});
beforeEach(async () => { sends = []; failures = 0; await db.ref().remove(); });
after(async () => { mock.restoreAll(); mock.timers.reset(); await db.ref().remove(); await admin.app().delete(); });

test('existing accounts and accounts with push disabled are not enrolled', async () => {
  await seed('alice', { notificationPreferences: { timeZone: 'UTC', push: {} } });
  await seed('bob', { notificationPreferences: { timeZone: 'UTC', push: { engagement: true, enabled: false } } });
  await handlers.dailyEngagementNotifications.run({});
  assert.equal(sends.length, 0);
  assert.equal((await db.ref('notifications').once('value')).exists(), false);
});

test('overlapping scheduled runs accept one campaign per day and deduplicate all devices', async () => {
  await seed();
  await Promise.all([handlers.dailyEngagementNotifications.run({}), handlers.dailyEngagementNotifications.run({})]);
  await handlers.dailyEngagementNotifications.run({});
  assert.equal(sends.length, 2);
  assert.equal(new Set(sends.map(send => send.data.notificationId)).size, 1);
  assert.match(sends[0].webpush.fcm_options.link, /\/learn\/activities\/dog-/);
  assert.match(sends[0].webpush.fcm_options.link, /notificationId=[a-f0-9]{40}/);
  const state = (await db.ref('notificationEngagementState/alice').once('value')).val();
  assert.equal(state.days['2026-11-27'].status, 'accepted');
  assert.equal(state.unopened, 1);
  assert.equal(Object.keys((await db.ref('notifications/alice').once('value')).val()).length, 1);
});

test('failed provider attempts retry the same campaign without duplicating inbox items', async () => {
  await seed(); failures = 2;
  await handlers.dailyEngagementNotifications.run({});
  assert.equal((await db.ref('notificationEngagementState/alice/days/2026-11-27/status').once('value')).val(), 'failed');
  const first = sends[0].data.notificationId;
  await handlers.dailyEngagementNotifications.run({});
  assert.equal(sends.length, 4);
  assert.equal(sends.at(-1).data.notificationId, first);
  assert.equal(Object.keys((await db.ref('notifications/alice').once('value')).val()).length, 1);
  assert.equal((await db.ref('notificationEngagementState/alice/days/2026-11-27/status').once('value')).val(), 'accepted');
});

test('a useful notification or a saved health date suppresses the optional campaign', async () => {
  await seed();
  await db.ref('notificationEngagementState/alice/days/2026-11-27').set({ primaryAt: Date.now() });
  await handlers.dailyEngagementNotifications.run({});
  assert.equal(sends.length, 0);
  await db.ref('notificationEngagementState/alice').remove();
  await db.ref('userPets/alice/milo/vaccinations').set([{ name: 'Saved vaccine', nextDue: '2026-11-28' }]);
  await handlers.dailyHealthNotifications.run({});
  assert.equal(sends.length, 2);
  assert.ok((await db.ref('notificationEngagementState/alice/days/2026-11-27/primaryAt').once('value')).val());
  await handlers.dailyEngagementNotifications.run({});
  assert.equal(sends.length, 2);
});

test('quiet hours, opted-out categories and missing devices produce no engagement push', async () => {
  await seed();
  await db.ref('users/alice/notificationPreferences/quietHours').set({ enabled: true, start: '18:00', end: '07:00' });
  await handlers.dailyEngagementNotifications.run({});
  await db.ref('users/alice/notificationPreferences/quietHours').remove();
  await db.ref('users/alice/notificationPreferences/engagement/categories/activities').set(false);
  await handlers.dailyEngagementNotifications.run({});
  await db.ref('users/alice/notificationPreferences/engagement/categories/activities').set(true);
  await db.ref('notificationDevices/alice').remove();
  await handlers.dailyEngagementNotifications.run({});
  assert.equal(sends.length, 0);
});

test('campaign opens can only update the signed-in account and reduce repeated unopened nudges', async () => {
  await seed(); await handlers.dailyEngagementNotifications.run({});
  const notificationId = sends[0].data.notificationId;
  await assert.rejects(handlers.recordEngagementOpen.run({ notificationId }, {}), error => error.code === 'unauthenticated');
  assert.deepEqual(await handlers.recordEngagementOpen.run({ notificationId, uid: 'alice' }, context('bob')), { recorded: false });
  assert.deepEqual(await handlers.recordEngagementOpen.run({ notificationId }, context('alice')), { recorded: true });
  assert.equal((await db.ref('notificationEngagementState/alice/unopened').once('value')).val(), 0);
});

test('activities require pet ownership, matching species and valid catalog IDs, and retries are idempotent', async () => {
  await seed();
  const data = { petId: 'milo', activityId: 'dog-sniff' };
  await assert.rejects(handlers.completePetActivity.run(data, {}), error => error.code === 'unauthenticated');
  await assert.rejects(handlers.completePetActivity.run(data, context('bob')), error => error.code === 'permission-denied');
  await assert.rejects(handlers.completePetActivity.run({ ...data, activityId: 'cat-play' }, context('alice')), error => error.code === 'invalid-argument');
  await assert.rejects(handlers.completePetActivity.run({ ...data, petId: '../bob' }, context('alice')), error => error.code === 'invalid-argument');
  const first = await handlers.completePetActivity.run(data, context('alice'));
  assert.equal(first.date, '2026-11-27');
  assert.deepEqual(await handlers.completePetActivity.run(data, context('alice')), first);
  assert.equal(Object.keys((await db.ref('activityCompletions/alice/2026-11-27/milo').once('value')).val()).length, 1);
});
