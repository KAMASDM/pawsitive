const { publicPet, PUBLIC_PET_FIELDS } = require('./publicProfiles');
const PAGE_SIZE = 25;
const validId = value => typeof value === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(value);

// Never download a whole owner/pet tree: old records may contain large health
// histories or inline images. Read only public fields, and skip private pets early.
async function readPublicPet(db, ownerId, petId) {
  const root = `userPets/${ownerId}/${petId}`;
  const read = field => db.ref(`${root}/${field}`).once('value').then(snapshot => snapshot.val());
  const [name, privacy] = await Promise.all([read('name'), read('privacy')]);
  if (typeof name !== 'string' || !name.trim() || privacy?.isPrivate === true) return null;
  const fields = PUBLIC_PET_FIELDS.filter(field => field !== 'name');
  const values = await Promise.all(fields.map(read));
  const record = { name, privacy, ...Object.fromEntries(fields.map((field, index) => [field, values[index]])) };
  if (typeof record.image === 'string' && record.image.startsWith('data:') && record.image.length > 256 * 1024) delete record.image;
  if (privacy?.shareLocation === true) record.location = await read('location');
  record.privacy = await read('privacy');
  return publicPet(record, ownerId, petId);
}

async function publicDirectoryPage(db, cursor = '') {
  let listing = db.ref('petOwners').orderByValue();
  if (cursor) { const [ownerId, petId] = cursor.split(':'); listing = listing.startAfter(ownerId, petId); }
  const snapshot = await listing.limitToFirst(PAGE_SIZE + 1).once('value');
  const rows = [];
  snapshot.forEach(child => { rows.push({ ownerId: child.val(), petId: child.key }); });
  const page = rows.slice(0, PAGE_SIZE);
  const pets = {};
  // Bound both response size and concurrent projections. The directory never
  // reads userPets at its root or includes private medical data in its payload.
  for (let index = 0; index < page.length; index += 4) {
    const projected = await Promise.all(page.slice(index, index + 4).map(async ({ ownerId, petId }) => {
      if (!validId(ownerId) || !validId(petId)) return null;
      const pet = await readPublicPet(db, ownerId, petId);
      return pet ? { ownerId, petId, pet } : null;
    }));
    for (const row of projected) if (row) (pets[row.ownerId] ||= {})[row.petId] = row.pet;
  }
  const last = page[page.length - 1];
  return { pets, nextCursor: rows.length > PAGE_SIZE && validId(last?.ownerId) && validId(last?.petId) ? `${last.ownerId}:${last.petId}` : null };
}
module.exports = { publicDirectoryPage, readPublicPet, PAGE_SIZE };
