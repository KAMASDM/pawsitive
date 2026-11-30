const test = require('node:test');
const assert = require('node:assert/strict');
const { publicDirectoryPage, readPublicPet, PAGE_SIZE } = require('../domain/publicDirectory');
function fakeDb(records, owners) {
  const reads = [], queries = [];
  const db = { ref(path) {
    if (path === 'petOwners') {
      const state = { cursor: null, size: null };
      const query = { orderByValue() { return query; }, startAfter(ownerId, petId) { state.cursor = `${ownerId}:${petId}`; return query; }, limitToFirst(size) { state.size = size; return query; }, async once() {
        queries.push({ ...state });
        const rows = Object.entries(owners).map(([key,value]) => ({ key,value })).sort((a,b) => `${a.value}:${a.key}` < `${b.value}:${b.key}` ? -1 : 1).filter(row => !state.cursor || `${row.value}:${row.key}` > state.cursor).slice(0,state.size);
        return { forEach(fn) { rows.forEach(row => fn({ key: row.key, val: () => row.value })); } };
      } }; return query;
    }
    return { async once() { reads.push(path); const value = path.split('/').reduce((value,key) => value?.[key], records); return { val: () => value ?? null }; } };
  } };
  return { db, reads, queries };
}
test('directory projects bounded pages from the ownership index without reading owner trees or clinical fields', async () => {
  const pets = {}, owners = {};
  for (let index = 0; index < 31; index++) { const id = `pet-${String(index).padStart(2,'0')}`; pets[id] = { name: id, type: 'Cat', medical: { private: 'never read' }, privacy: { isPrivate: index % 2 === 0 } }; owners[id] = 'alice'; }
  const { db, reads, queries } = fakeDb({ userPets: { alice: pets } }, owners);
  const first = await publicDirectoryPage(db);
  assert.equal(queries[0].size, PAGE_SIZE + 1);
  assert.equal(first.nextCursor, 'alice:pet-24');
  assert.equal(Object.values(first.pets.alice).length, 12);
  const second = await publicDirectoryPage(db, first.nextCursor);
  assert.equal(second.nextCursor, null);
  assert.equal(Object.values(second.pets.alice).length, 3);
  assert.ok(reads.every(path => path.split('/').length === 4));
  assert.ok(!reads.some(path => path.includes('medical')));
  assert.ok(!reads.some(path => path.includes('pet-00/image')));
  assert.ok(!Object.values(first.pets.alice).some(pet => 'medical' in pet));
});
test('missing profiles are skipped, public coordinates require consent and privacy is checked again before responding', async () => {
  const { db, reads } = fakeDb({ userPets: { alice: { one: { name: 'Olive', privacy: { shareLocation: true }, location: { latitude: 18.52123, longitude: 73.85123 } } } } }, { one: 'alice', orphan: 'alice' });
  const result = await publicDirectoryPage(db);
  assert.deepEqual(result.pets.alice.one.location, { latitude: 18.52, longitude: 73.85 });
  assert.equal(result.pets.alice.orphan, undefined);
  assert.equal(reads.filter(path => path.endsWith('/one/privacy')).length, 2);
  let checks = 0;
  const changed = { ref(path) { return { async once() { return { val: () => path.endsWith('/name') ? 'Olive' : path.endsWith('/privacy') ? { isPrivate: ++checks > 1 } : null }; } }; } };
  assert.equal(await readPublicPet(changed, 'alice', 'one'), null);
});

test('oversized legacy inline images are omitted from public directory payloads', async () => {
  const { db } = fakeDb({ userPets: { alice: { one: { name: 'Olive', image: 'data:image/png;base64,' + 'a'.repeat(300000) } } } }, { one: 'alice' });
  const result = await publicDirectoryPage(db);
  assert.equal(result.pets.alice.one.image, undefined);
  assert.equal(result.pets.alice.one.name, 'Olive');
});
