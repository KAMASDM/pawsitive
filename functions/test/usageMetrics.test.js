const test = require('node:test');
const assert = require('node:assert/strict');
const { summarizeUsage } = require('../domain/usageMetrics');
const now = 2000000000;
const event = (name, extra = {}) => ({ name, timestamp: now - 1000, sessionId: 'session', ...extra });
test('usage separates visits from completed actions and deduplicates per account', () => {
  const result = summarizeUsage({ a: { a: event('feature_opened', { screen: 'home' }), b: event('feature_opened', { screen: 'home' }), c: event('routine_completed'), d: event('routine_completed'), e: event('service_walker_searched'), f: event('service_walker_searched') }, b: { a: event('feature_opened', { screen: 'services' }), b: event('service_walker_searched') } }, now);
  assert.equal(result.activeAccounts, 2); assert.equal(result.sessions, 2);
  assert.equal(result.accountsWithUsefulAction, 1);
  assert.deepEqual(result.featureVisits, { home: 1, services: 1 });
  assert.deepEqual(result.actions, { routine_completed: 1 });
  assert.deepEqual(result.serviceSearches, { walker: 2 });
});
test('usage excludes invalid, future and old events and emits no account identifiers', () => {
  const result = summarizeUsage({ secretAccountId: { a: event('memory_created', { timestamp: now - 8 * 86400000 }), b: event('routine_completed', { timestamp: now + 1 }), c: event('health_record_saved', { timestamp: 'invalid' }) } }, now);
  assert.equal(result.activeAccounts, 0); assert.equal(result.sessions, 0);
  assert.equal(JSON.stringify(result).includes('secretAccountId'), false);
  assert.deepEqual(summarizeUsage(null, now), result);
});

test('daily moment funnel counts unique home impressions, opens and completions separately', () => {
  const result = summarizeUsage({ a: { a: event('activity_viewed', { screen: 'home' }), b: event('daily_idea_opened', { screen: 'home' }), c: event('activity_completed', { screen: 'home' }), d: event('activity_completed', { screen: 'home' }) }, b: { a: event('activity_viewed', { screen: 'home' }), b: event('activity_completed', { screen: 'learn' }) } }, now);
  assert.deepEqual(result.dailyMoment, { viewedAccounts: 2, openedAccounts: 1, completedAccounts: 1 });
});
