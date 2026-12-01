// Checks Petstrology reading files: node scripts/validate-petstrology.cjs [sign ...]
const fs = require('fs');
const path = require('path');

const SIGNS = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces'];
// Readings stay light, species-neutral and free of health, food or weather claims.
const BANNED = ['sick', 'ill', 'illness', 'vet', 'vets', 'die', 'dies', 'dead', 'death', 'pain', 'hurt', 'hurts', 'injury', 'injured', 'lost', 'lose', 'loses', 'fight', 'fights', 'bite', 'bites', 'attack', 'fear', 'fears', 'scared', 'scary', 'afraid', 'anxious', 'anxiety', 'sad', 'cry', 'cries', 'lonely', 'alone', 'danger', 'dangerous', 'poison', 'chocolate', 'grapes', 'blood', 'disease', 'medicine', 'medication', 'surgery', 'vomit', 'angry', 'anger', 'hate', 'hates', 'kill', 'curse', 'cursed', 'doom', 'unlucky', 'bark', 'barks', 'barking', 'meow', 'meows', 'purr', 'purrs', 'purring', 'leash', 'litter', 'snow', 'snowy', 'rain', 'rainy', 'monsoon', 'winter', 'summer', 'autumn', 'spring', 'christmas', 'diwali', 'halloween', 'woof', 'kitty', 'puppy', 'kitten', 'doggo', 'dog', 'cat', 'retrograde', 'worry', 'worried', 'stress', 'stressed', 'grumpy', 'jealous', 'destroy', 'destroys', 'escape', 'escapes', 'run away', 'bad luck', 'bad mood', 'human food', 'off-lead'];
const banned = new RegExp(`\\b(${BANNED.join('|')})\\b`, 'i');

function validate(sign, entries) {
  const errors = [];
  if (!Array.isArray(entries)) return ['File must be a JSON array.'];
  if (entries.length !== 366) errors.push(`Expected 366 entries, found ${entries.length}.`);
  const texts = new Map(); const moods = new Map(); const luckies = new Map(); const openings = new Map();
  entries.forEach((entry, index) => {
    const at = `#${index + 1}`;
    if (!entry || typeof entry !== 'object') { errors.push(`${at}: not an object`); return; }
    const { mood, text, lucky, vibes } = entry;
    if (Object.keys(entry).sort().join() !== 'lucky,mood,text,vibes') errors.push(`${at}: keys must be exactly mood, text, lucky, vibes`);
    if (typeof mood !== 'string' || !mood.trim() || mood.length > 22 || mood.trim().split(/\s+/).length > 3) errors.push(`${at}: mood must be 1-3 words, at most 22 characters ("${mood}")`);
    if (typeof text !== 'string' || text.length < 60 || text.length > 150) errors.push(`${at}: text must be 60-150 characters (is ${String(text).length})`);
    if (typeof text === 'string' && (text.match(/\{name\}/g) || []).length !== 1) errors.push(`${at}: text must contain {name} exactly once`);
    if (typeof text === 'string' && /[{}]/.test(text.replace('{name}', ''))) errors.push(`${at}: stray braces in text`);
    if (typeof lucky !== 'string' || !lucky.trim() || lucky.length > 28) errors.push(`${at}: lucky must be at most 28 characters ("${lucky}")`);
    if (!Array.isArray(vibes) || vibes.length !== 3 || vibes.some(value => !Number.isInteger(value) || value < 1 || value > 5)) errors.push(`${at}: vibes must be three integers from 1 to 5`);
    for (const [field, value] of [['mood', mood], ['text', text], ['lucky', lucky]]) {
      const hit = typeof value === 'string' && value.match(banned);
      if (hit) errors.push(`${at}: ${field} uses the banned word "${hit[0]}"`);
      if (typeof value === 'string' && /[—–]|\s{2,}|^\s|\s$/.test(value)) errors.push(`${at}: ${field} has a dash character or stray whitespace`);
    }
    if (typeof text === 'string') {
      const key = text.toLowerCase();
      if (texts.has(key)) errors.push(`${at}: text duplicates #${texts.get(key)}`); else texts.set(key, index + 1);
      const opening = key.split(/\s+/).slice(0, 3).join(' ');
      openings.set(opening, (openings.get(opening) || 0) + 1);
    }
    if (typeof mood === 'string') moods.set(mood.toLowerCase(), (moods.get(mood.toLowerCase()) || 0) + 1);
    if (typeof lucky === 'string') luckies.set(lucky.toLowerCase(), (luckies.get(lucky.toLowerCase()) || 0) + 1);
  });
  for (const [mood, count] of moods) if (count > 2) errors.push(`mood "${mood}" is used ${count} times (limit 2)`);
  for (const [lucky, count] of luckies) if (count > 3) errors.push(`lucky "${lucky}" is used ${count} times (limit 3)`);
  for (const [opening, count] of openings) if (count > 60) errors.push(`${count} texts open with "${opening}" (limit 60)`);
  return errors;
}

if (require.main === module) {
  const signs = process.argv.slice(2).length ? process.argv.slice(2) : SIGNS;
  let failed = false;
  for (const sign of signs) {
    const file = path.join(__dirname, '..', 'src', 'features', 'petstrology', 'data', `${sign}.json`);
    let errors;
    try { errors = validate(sign, JSON.parse(fs.readFileSync(file, 'utf8'))); } catch (error) { errors = [error.message]; }
    if (errors.length) { failed = true; console.log(`✗ ${sign}: ${errors.length} problem(s)`); errors.slice(0, 60).forEach(error => console.log(`  ${error}`)); }
    else console.log(`✓ ${sign}: 366 readings pass`);
  }
  process.exit(failed ? 1 : 0);
}
module.exports = { SIGNS, validate };
