export function records(value) { return Array.isArray(value) ? value.filter(Boolean) : value && typeof value === 'object' ? Object.values(value).filter(Boolean) : []; }
export function dateValue(value) {
  if (typeof value === 'number') return Number.isFinite(value) && value > 0 ? value : null;
  if (typeof value !== 'string' || !value.trim()) return null;
  const time = Date.parse(value);
  return Number.isFinite(time) ? time : null;
}
export function petHistory(pet = {}, events = {}) {
  const items = [
    ...records(pet.vaccinations).map((item, index) => ({ id: `vaccination-${item.id || index}`, kind: 'vaccinations', title: item.name || 'Vaccination record', detail: 'Saved vaccination record', date: item.date })),
    ...records(pet.medications).map((item, index) => ({ id: `medication-${item.id || index}`, kind: 'medications', title: item.name || 'Medication record', detail: 'Saved medication record', date: item.startDate || item.date })),
    ...Object.entries(pet.weightHistory || {}).map(([id, item]) => ({ id: `weight-${id}`, kind: 'weight', title: 'Weight entry', detail: `${item.weight} kg`, date: item.date || item.timestamp, weight: Number(item.weight) })),
    ...Object.entries(events || {}).map(([id, item]) => ({ id: `event-${id}`, kind: 'events', title: item.title || 'Care entry', detail: item.type || 'Saved care entry', date: item.date || item.timestamp })),
  ];
  return items.map(item => ({ ...item, time: dateValue(item.date) })).filter(item => item.time !== null && (item.kind !== 'weight' || Number.isFinite(item.weight) && item.weight > 0)).sort((a, b) => b.time - a.time);
}
export function latestWeight(pet = {}) {
  const weights = petHistory(pet).filter(item => item.kind === 'weight');
  if (weights.length) return weights[0].weight;
  const weight = Number(pet.weight);
  return Number.isFinite(weight) && weight > 0 ? weight : null;
}
export function savedHealthDates(pets = {}) {
  return Object.entries(pets).flatMap(([petId, pet]) => [
    ...records(pet.vaccinations).map((item, index) => ({ id: `${petId}-vaccination-${index}`, petId, petName: pet.name, title: item.name || 'Vaccination', kind: 'Vaccination date', date: item.nextDue })),
    ...records(pet.medications).map((item, index) => ({ id: `${petId}-medication-${index}`, petId, petName: pet.name, title: item.name || 'Medication', kind: 'Saved medication date', date: item.nextDose })),
  ]).map(item => ({ ...item, time: dateValue(item.date) })).filter(item => item.time !== null).sort((a, b) => a.time - b.time);
}
