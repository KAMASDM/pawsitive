// A predictable daily idea varies by species and pet without an engagement lottery.
export function dailyActivity(catalog, day, pet, offset = 0) {
  if (!pet || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const species = ['dog', 'cat'].includes(String(pet.type).toLowerCase()) ? String(pet.type).toLowerCase() : 'other';
  const matches = catalog.filter(item => item.species === species);
  if (!matches.length) return null;
  const date = Date.parse(`${day}T12:00:00Z`);
  if (!Number.isFinite(date)) return null;
  const seed = [...String(pet.id || '')].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return matches[((Math.floor(date / 86400000) + seed + offset) % matches.length + matches.length) % matches.length];
}

export function dailyProgress(tasks) {
  const completed = tasks.filter(task => task.completed).length;
  return { total: tasks.length, completed, remaining: tasks.length - completed, percent: tasks.length ? Math.round(completed / tasks.length * 100) : 0 };
}
