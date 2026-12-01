const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { SIGNS: SIGN_IDS, validate } = require('../../scripts/validate-petstrology.cjs');

const load = () => import('../../src/domain/petstrology.mjs');
const readings = sign => JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'features', 'petstrology', 'data', `${sign}.json`), 'utf8'));

test('a birthday maps to its sun sign, including boundaries and the year wrap', async () => {
  const { petSign, SIGNS } = await load();
  assert.deepEqual(SIGNS.map(sign => sign.id).sort(), [...SIGN_IDS].sort());
  const cases = { '2020-03-21': 'aries', '2020-04-19': 'aries', '2020-04-20': 'taurus', '2021-08-22': 'leo', '2021-08-23': 'virgo', '2019-12-21': 'sagittarius', '2019-12-22': 'capricorn', '2022-01-01': 'capricorn', '2022-01-19': 'capricorn', '2022-01-20': 'aquarius', '2024-02-29': 'pisces', '2023-03-20': 'pisces' };
  for (const [date, sign] of Object.entries(cases)) assert.equal(petSign(date)?.id, sign, date);
  // Every day of a leap year belongs to exactly one sign.
  for (let time = Date.UTC(2024, 0, 1); time <= Date.UTC(2024, 11, 31); time += 86400000) assert.ok(petSign(new Date(time).toISOString().slice(0, 10)));
  assert.equal(petSign('2021-08-23T00:00:00.000Z').id, 'virgo');
  for (const invalid of ['', null, undefined, 'soon', '2023-02-29', '2023-13-01', {}, '2 years']) assert.equal(petSign(invalid), null, String(invalid));
});

test('each calendar day has its own stable reading position', async () => {
  const { readingIndex } = await load();
  assert.equal(readingIndex('2026-01-01'), 0);
  assert.equal(readingIndex('2024-02-29'), 59);
  assert.equal(readingIndex('2026-03-01'), 60);
  assert.equal(readingIndex('2026-12-31'), 365);
  assert.equal(readingIndex('2027-12-02'), readingIndex('2026-12-02'));
  assert.equal(readingIndex('nope'), -1);
  assert.equal(readingIndex('2026-02-30'), -1);
});

test('every sign has 366 light, unique readings that fit the card', () => {
  for (const sign of SIGN_IDS) assert.deepEqual(validate(sign, readings(sign)), [], sign);
});

test('a reading is personalised with the pet name and differs by day and sign', async () => {
  const { dailyReading, inSeason, signById } = await load();
  const virgo = readings('virgo');
  const today = dailyReading(virgo, '2026-12-02', 'Milo');
  assert.ok(today.text.includes('Milo') && !today.text.includes('{name}'));
  assert.deepEqual(today.vibes.map(([label]) => label), ['Energy', 'Cuddles', 'Mischief']);
  assert.notEqual(dailyReading(virgo, '2026-12-03', 'Milo').text, today.text);
  assert.notEqual(dailyReading(readings('leo'), '2026-12-02', 'Milo').text, today.text);
  assert.ok(dailyReading(virgo, '2026-12-02', '').text.includes('Your pet'));
  assert.equal(dailyReading(virgo, 'bad', 'Milo'), null);
  assert.equal(dailyReading(null, '2026-12-02', 'Milo'), null);
  assert.equal(inSeason(signById('sagittarius'), '2026-12-02'), true);
  assert.equal(inSeason(signById('virgo'), '2026-12-02'), false);
});
