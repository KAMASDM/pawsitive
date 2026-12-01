import { get, push, ref, runTransaction, serverTimestamp, set, update } from 'firebase/database';
import { auth, database } from '../firebase';
import { careDate, nextCareRecord, ROUTINE_KINDS } from '../domain/care.mjs';
import { trackProductEvent } from './productAnalytics';

export async function createRoutine({ petId, title, kind, time, startDate }) {
  if (!navigator.onLine) throw new Error('Reconnect to save a routine. Your draft is still here.');
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in to save a routine.');
  if (!title.trim() || title.trim().length > 80 || !ROUTINE_KINDS[kind] || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new Error('Choose a care activity and a valid time.');
  await set(push(ref(database, `careRoutines/${uid}`)), { petId, title: title.trim(), kind, time, startDate, active: true, createdAt: serverTimestamp() });
  trackProductEvent('routine_created', 'care');
}

export async function setRoutineActive(id, active) {
  if (!navigator.onLine) throw new Error('Reconnect to change this routine.');
  await update(ref(database, `careRoutines/${auth.currentUser.uid}/${id}`), { active });
}

export async function recordCare(day, task, status, ownerId = auth.currentUser.uid) {
  if (!navigator.onLine) throw new Error('Reconnect to record care.');
  const uid = auth.currentUser.uid;
  const occurrence = ref(database, `careDays/${ownerId}/${day}/${task.id}`);
  await get(occurrence);
  const result = await runTransaction(occurrence, current => nextCareRecord(current, {
    routine: task, uid, status, expectedRevision: task.record?.revision || 0, timestamp: serverTimestamp(),
  }), { applyLocally: false });
  if (result.committed) trackProductEvent(status === 'done' ? 'routine_completed' : 'routine_corrected', 'care');
  return result.committed;
}

// Adds a birthday to an existing pet, for example to reveal their Petstrology sign.
export async function savePetBirthday(petId, dateOfBirth) {
  if (!navigator.onLine) throw new Error('Reconnect to save their birthday.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth) || !Number.isFinite(Date.parse(dateOfBirth)) || new Date(dateOfBirth).toISOString().slice(0, 10) !== dateOfBirth || dateOfBirth > careDate(new Date(), Intl.DateTimeFormat().resolvedOptions().timeZone)) throw new Error('Choose a valid date of birth that is not in the future.');
  await update(ref(database, `userPets/${auth.currentUser.uid}/${petId}`), { dateOfBirth });
}

export async function createFirstPet(name, type, details = {}) {
  if (!navigator.onLine) throw new Error('Reconnect to save your pet. Your draft is still here.');
  const uid = auth.currentUser.uid;
  const id = crypto.randomUUID();
  if (!name.trim() || name.trim().length > 60 || !['Dog', 'Cat', 'Other'].includes(type)) throw new Error('Enter your pet’s name and type.');
  const optional = {};
  if (typeof details.breed === 'string' && details.breed.trim()) optional.breed = details.breed.trim().slice(0, 80);
  if (details.dateOfBirth) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(details.dateOfBirth) || !Number.isFinite(Date.parse(details.dateOfBirth)) || new Date(details.dateOfBirth).toISOString().slice(0, 10) !== details.dateOfBirth || details.dateOfBirth > careDate(new Date(), Intl.DateTimeFormat().resolvedOptions().timeZone)) throw new Error('Choose a valid date of birth that is not in the future.');
    optional.dateOfBirth = details.dateOfBirth;
  }
  await update(ref(database), { [`petOwners/${id}`]: uid, [`userPets/${uid}/${id}`]: { id, userId: uid, name: name.trim(), type, ...optional, privacy: { isPrivate: true, commentsDisabled: false }, createdAt: serverTimestamp() } });
  trackProductEvent('pet_created', 'pets');
  return id;
}
