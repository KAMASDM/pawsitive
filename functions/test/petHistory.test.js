const test = require('node:test');
const assert = require('node:assert/strict');
const policy = import('../../src/domain/petHistory.mjs');

test('care history only uses saved dates and valid recorded weights', async () => {
  const { petHistory, latestWeight } = await policy;
  const pet = { vaccinations: [{ name: 'Saved vaccine', date: '2026-01-01' }, { name: 'Undated vaccine' }], weightHistory: { a: { weight: 14, date: '2026-02-01' }, b: { weight: 12, date: '2026-01-01' }, invalid: { weight: 'unknown', date: '2026-03-01' } } };
  const history = petHistory(pet, { entry: { title: 'Grooming entry', date: '2026-02-02' }, bad: { title: 'Undated entry' } });
  assert.equal(history[0].title, 'Grooming entry');
  assert.equal(history.length, 4);
  assert.equal(latestWeight(pet), 14);
  assert.equal(latestWeight({}), null);
  assert.equal(history.some(item => item.detail.includes('Healthy')), false);
});

test('health dates use explicit saved due fields and never manufacture a schedule', async () => {
  const { savedHealthDates } = await policy;
  const dates = savedHealthDates({ milo: { name: 'Milo', vaccinations: [{ name: 'A', date: '2026-01-01', nextDue: '2027-01-01' }, { name: 'No due date', date: '2026-01-01' }], medications: [{ name: 'B', nextDose: '2026-03-01' }] } });
  assert.equal(dates.length, 2);
  assert.equal(dates[0].title, 'B');
  assert.equal(dates.every(item => item.petId === 'milo'), true);
});
