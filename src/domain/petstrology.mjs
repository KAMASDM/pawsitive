// Petstrology: a pet's sun sign from their date of birth, and one light-hearted
// reading per sign for every calendar day. Entertainment only, never care advice.

// `stars` and `lines` draw a stylised constellation on a 100 x 100 grid.
export const SIGNS = [
  { id: 'aries', name: 'Aries', glyph: '♈', element: 'Fire', from: [3, 21], to: [4, 19], title: 'The Fearless Firecracker',
    blurb: 'First to the door, first into every room and headfirst into everything. An Aries pet lives at full speed with a huge heart.',
    traits: ['Bold', 'Zoomie-powered', 'Born leader'], loves: 'A race, a challenge and being first to greet you.', besties: ['leo', 'sagittarius', 'gemini'],
    stars: [[14, 66], [44, 42], [70, 34], [86, 46]], lines: [[0, 1], [1, 2], [2, 3]] },
  { id: 'taurus', name: 'Taurus', glyph: '♉', element: 'Earth', from: [4, 20], to: [5, 20], title: 'The Comfort Connoisseur',
    blurb: 'Soft blankets, sun puddles and unhurried routines. A Taurus pet knows exactly what they like and will not be rushed.',
    traits: ['Steady', 'Gloriously stubborn', 'Snuggle expert'], loves: 'The best seat in the house and a long ear scratch.', besties: ['virgo', 'capricorn', 'cancer'],
    stars: [[10, 18], [34, 40], [52, 54], [36, 66], [14, 82], [78, 60], [92, 72]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [5, 6]] },
  { id: 'gemini', name: 'Gemini', glyph: '♊', element: 'Air', from: [5, 21], to: [6, 20], title: 'The Curious Chatterbox',
    blurb: 'Two moods before breakfast and an opinion on everything. A Gemini pet investigates every bag, box and visitor.',
    traits: ['Inquisitive', 'Talkative', 'Quick learner'], loves: 'New toys, new tricks and new people to charm.', besties: ['libra', 'aquarius', 'aries'],
    stars: [[24, 14], [28, 44], [20, 84], [66, 12], [68, 44], [78, 82], [46, 48]], lines: [[0, 1], [1, 2], [3, 4], [4, 5], [1, 6], [6, 4]] },
  { id: 'cancer', name: 'Cancer', glyph: '♋', element: 'Water', from: [6, 21], to: [7, 22], title: 'The Homebody Sweetheart',
    blurb: 'A little shadow who follows you from room to room. A Cancer pet is happiest when the whole family is home and the lap is free.',
    traits: ['Devoted', 'Cuddle champion', 'Gentle guardian'], loves: 'A favourite blanket and everyone together on the sofa.', besties: ['scorpio', 'pisces', 'taurus'],
    stars: [[48, 12], [50, 42], [46, 60], [20, 86], [80, 82]], lines: [[0, 1], [1, 2], [2, 3], [2, 4]] },
  { id: 'leo', name: 'Leo', glyph: '♌', element: 'Fire', from: [7, 23], to: [8, 22], title: 'The Household Royalty',
    blurb: 'Born for the spotlight. A Leo pet expects applause for every entrance and repays it with enormous, generous affection.',
    traits: ['Radiant', 'Dramatic', 'Big-hearted'], loves: 'An audience, a camera and a sunny throne.', besties: ['aries', 'sagittarius', 'libra'],
    stars: [[70, 14], [84, 26], [78, 44], [60, 50], [56, 32], [30, 60], [12, 78], [34, 80]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [3, 5], [5, 6], [6, 7], [7, 3]] },
  { id: 'virgo', name: 'Virgo', glyph: '♍', element: 'Earth', from: [8, 23], to: [9, 22], title: 'The Tidy Perfectionist',
    blurb: 'Keeper of the household schedule. A Virgo pet knows mealtime to the minute and notices the moment anything is moved.',
    traits: ['Observant', 'Particular', 'Quietly devoted'], loves: 'A proper routine and supervising every chore.', besties: ['taurus', 'capricorn', 'scorpio'],
    stars: [[16, 20], [36, 34], [56, 28], [72, 44], [58, 62], [38, 56], [30, 84], [84, 78]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 1], [5, 6], [4, 7]] },
  { id: 'libra', name: 'Libra', glyph: '♎', element: 'Air', from: [9, 23], to: [10, 22], title: 'The Charming Diplomat',
    blurb: 'Effortlessly lovely and well aware of it. A Libra pet wants to be included in everything and shares affection fairly.',
    traits: ['Graceful', 'Sociable', 'Sweetly indecisive'], loves: 'Good company and looking fabulous.', besties: ['gemini', 'aquarius', 'leo'],
    stars: [[50, 12], [20, 44], [80, 40], [28, 82], [72, 84]], lines: [[0, 1], [0, 2], [1, 2], [1, 3], [2, 4]] },
  { id: 'scorpio', name: 'Scorpio', glyph: '♏', element: 'Water', from: [10, 23], to: [11, 21], title: 'The Mysterious Devotee',
    blurb: 'Master of the soulful stare and keeper of secret toy stashes. A Scorpio pet chooses their person and loves them completely.',
    traits: ['Magnetic', 'Determined', 'Fiercely loyal'], loves: 'A good hiding spot and your undivided attention.', besties: ['cancer', 'pisces', 'virgo'],
    stars: [[12, 14], [22, 30], [14, 46], [36, 40], [52, 56], [60, 76], [78, 86], [92, 72], [88, 54]], lines: [[0, 1], [1, 2], [1, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8]] },
  { id: 'sagittarius', name: 'Sagittarius', glyph: '♐', element: 'Fire', from: [11, 22], to: [12, 21], title: 'The Happy Adventurer',
    blurb: 'Ready to go the moment the keys jingle. A Sagittarius pet greets every outing, and every stranger, as a brilliant idea.',
    traits: ['Optimistic', 'Free-spirited', 'Explorer'], loves: 'New routes, new smells and the open window.', besties: ['aries', 'leo', 'aquarius'],
    stars: [[14, 80], [36, 60], [58, 40], [84, 14], [62, 14], [86, 36], [34, 34], [64, 66]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [3, 5], [6, 2], [2, 7]] },
  { id: 'capricorn', name: 'Capricorn', glyph: '♑', element: 'Earth', from: [12, 22], to: [1, 19], title: 'The Dignified Old Soul',
    blurb: 'A serious little face with important household duties. A Capricorn pet is patient, composed and secretly very soft.',
    traits: ['Dependable', 'Composed', 'Wise beyond years'], loves: 'A job to do and praise that has been earned.', besties: ['taurus', 'virgo', 'pisces'],
    stars: [[12, 22], [30, 30], [86, 30], [70, 62], [50, 84], [34, 60]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 1]] },
  { id: 'aquarius', name: 'Aquarius', glyph: '♒', element: 'Air', from: [1, 20], to: [2, 18], title: 'The Lovable Oddball',
    blurb: 'Impossible sleeping positions and games with rules nobody else knows. An Aquarius pet is wonderfully, proudly one of a kind.',
    traits: ['Inventive', 'Independent', 'Everyone’s friend'], loves: 'Odd objects, new ideas and doing it their way.', besties: ['gemini', 'libra', 'sagittarius'],
    stars: [[10, 30], [28, 18], [46, 32], [64, 20], [84, 34], [20, 70], [40, 58], [60, 72], [82, 60]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [5, 6], [6, 7], [7, 8]] },
  { id: 'pisces', name: 'Pisces', glyph: '♓', element: 'Water', from: [2, 19], to: [3, 20], title: 'The Gentle Dreamer',
    blurb: 'Soulful eyes and twitchy-paw dreams. A Pisces pet lives half in their own lovely world and always knows how you feel.',
    traits: ['Tender', 'Intuitive', 'Champion napper'], loves: 'Quiet corners, soft music and melting into a cuddle.', besties: ['cancer', 'scorpio', 'capricorn'],
    stars: [[12, 16], [26, 28], [14, 40], [40, 52], [58, 84], [76, 60], [90, 44], [92, 64]], lines: [[0, 1], [1, 2], [2, 0], [1, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 5]] },
];

const DAYS_BEFORE = [0, 31, 60, 91, 121, 152, 182, 213, 244, 274, 305, 335];
const DAYS_IN = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const validDay = (month, day) => Number.isInteger(month) && Number.isInteger(day) && month >= 1 && month <= 12 && day >= 1 && day <= DAYS_IN[month - 1];

// Reads the calendar month and day without a time-zone shift. Saved birthdays are
// 'YYYY-MM-DD'; older profiles may hold a full ISO string or a timestamp.
export function birthMonthDay(dateOfBirth) {
  if (typeof dateOfBirth === 'string') {
    const match = dateOfBirth.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) {
      const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
      const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
      return validDay(month, day) && !(month === 2 && day === 29 && !leap) ? [month, day] : null;
    }
  }
  if (typeof dateOfBirth !== 'number' && (typeof dateOfBirth !== 'string' || !dateOfBirth.trim())) return null;
  const date = new Date(dateOfBirth);
  return Number.isFinite(date.getTime()) ? [date.getMonth() + 1, date.getDate()] : null;
}

export function petSign(dateOfBirth) {
  const birth = birthMonthDay(dateOfBirth);
  if (!birth) return null;
  const value = birth[0] * 100 + birth[1];
  return SIGNS.find(sign => {
    const from = sign.from[0] * 100 + sign.from[1];
    const to = sign.to[0] * 100 + sign.to[1];
    return from <= to ? value >= from && value <= to : value >= from || value <= to;
  }) || null;
}

export const signById = id => SIGNS.find(sign => sign.id === id) || null;

// Position of a calendar day in a 366-entry year, so a date keeps its reading every year.
export function readingIndex(day) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(day));
  if (!match) return -1;
  const [month, date] = [Number(match[2]), Number(match[3])];
  return validDay(month, date) ? DAYS_BEFORE[month - 1] + date - 1 : -1;
}

export function dailyReading(readings, day, petName) {
  const entry = Array.isArray(readings) ? readings[readingIndex(day)] : null;
  if (!entry) return null;
  const name = String(petName || '').trim() || 'Your pet';
  const [energy, cuddles, mischief] = entry.vibes;
  return { mood: entry.mood, text: entry.text.replaceAll('{name}', name), lucky: entry.lucky, vibes: [['Energy', energy], ['Cuddles', cuddles], ['Mischief', mischief]] };
}

// The sign's own season: the sun is in the pet's sign on this day.
export function inSeason(sign, day) {
  return !!sign && petSign(day)?.id === sign.id;
}

export const signDates = sign => {
  const format = ([month, date]) => `${date} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][month - 1]}`;
  return `${format(sign.from)} – ${format(sign.to)}`;
};
