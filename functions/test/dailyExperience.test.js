const test = require('node:test');
const assert = require('node:assert/strict');
const catalog = require('../domain/engagementCatalog.json');

test('daily ideas stay stable within a pet day, rotate over days and respect species', async () => {
  const { dailyActivity } = await import('../../src/domain/dailyExperience.mjs');
  for (const type of ['Dog', 'Cat', 'Other']) {
    const pet = { id: 'pet', type };
    const first = dailyActivity(catalog, '2026-12-01', pet);
    assert.equal(first.species, type.toLowerCase());
    assert.equal(dailyActivity(catalog, '2026-12-01', pet).id, first.id);
    assert.notEqual(dailyActivity(catalog, '2026-12-02', pet).id, first.id);
    assert.notEqual(dailyActivity(catalog, '2026-12-01', pet, 1).id, first.id);
  }
  assert.equal(dailyActivity(catalog, 'not-a-date', { type: 'Dog' }), null);
  assert.equal(dailyActivity(catalog, '2026-12-01', null), null);
});
test('daily progress measures recorded routines, and an empty plan has no invented progress', async () => {
  const { dailyProgress } = await import('../../src/domain/dailyExperience.mjs');
  assert.deepEqual(dailyProgress([]), { total: 0, completed: 0, remaining: 0, percent: 0 });
  assert.deepEqual(dailyProgress([{ completed: true }, { completed: false }, { completed: false }]), { total: 3, completed: 1, remaining: 2, percent: 33 });
});
