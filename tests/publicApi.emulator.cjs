const { test, beforeEach, after } = require('node:test');
const assert = require('node:assert/strict');
process.env.FIREBASE_DATABASE_EMULATOR_HOST = '127.0.0.1:9015';
process.env.GCLOUD_PROJECT = 'demo-pawppy';
process.env.FIREBASE_CONFIG = JSON.stringify({ projectId: 'demo-pawppy', databaseURL: 'https://demo-pawppy-default-rtdb.firebaseio.com' });
const handlers = require('../functions');
const admin = require('../functions/node_modules/firebase-admin');
const db = admin.database();
const context = uid => ({ auth: { uid, token: { email_verified: true } } });
beforeEach(async () => { await db.ref().set(null); });
after(async () => { await Promise.all(admin.apps.map(app => app.delete())); });

test('public directory pages by ownership index and reads only shareable pets', async () => {
  const seed = {};
  for (let index = 0; index < 28; index++) {
    const id = `pet-${String(index).padStart(2,'0')}`;
    seed[`petOwners/${id}`] = 'alice';
    seed[`userPets/alice/${id}`] = { name: id, type: 'Cat', privacy: { isPrivate: index === 0 }, medical: { notes: 'private' } };
  }
  await db.ref().update(seed);
  const first = await handlers.listPublicPets.run({}, context('bob'));
  assert.equal(first.nextCursor, 'alice:pet-24');
  assert.equal(Object.keys(first.pets.alice).length, 24);
  assert.equal(first.pets.alice['pet-00'], undefined);
  assert.equal(first.pets.alice['pet-01'].medical, undefined);
  const second = await handlers.listPublicPets.run({ cursor: first.nextCursor }, context('bob'));
  assert.deepEqual(Object.keys(second.pets.alice), ['pet-25', 'pet-26', 'pet-27']);
  assert.equal(second.nextCursor, null);
  await assert.rejects(() => handlers.listPublicPets.run({}, {}), error => error.code === 'unauthenticated');
  await assert.rejects(() => handlers.listPublicPets.run({ cursor: 'invalid' }, context('bob')), error => error.code === 'invalid-argument');
});

test('public stories sanitise legacy records; private profiles stay private and keyed likes survive interaction', async () => {
  await db.ref().update({ 'petOwners/olive': 'alice', 'userPets/alice/olive': { name: 'Olive', type: 'Cat', privacy: { isPrivate: false } }, 'petPosts/olive/post': { caption: 'Hello', likes: { charlie: true }, comments: { broken: false, one: { userName: 'Friend', text: 'Hello', userEmail: 'private' } } } });
  const profile = await handlers.getPublicPetProfile.run({ ownerId: 'alice', petId: 'olive' });
  assert.equal(profile.pet.name, 'Olive');
  assert.deepEqual(profile.posts.post.likes, ['charlie']);
  assert.equal(profile.posts.post.comments.one.userEmail, undefined);
  assert.equal(profile.posts.post.comments.broken, undefined);
  const liked = await handlers.interactWithPetPost.run({ ownerId: 'alice', petId: 'olive', postId: 'post', action: 'like', liked: true }, context('bob'));
  assert.deepEqual(liked.likes.sort(), ['bob', 'charlie']);
  await db.ref('userPets/alice/olive/privacy/isPrivate').set(true);
  assert.equal((await handlers.getPublicPetProfile.run({ ownerId: 'alice', petId: 'olive' })).pet, null);
  await assert.rejects(() => handlers.interactWithPetPost.run({ ownerId: 'alice', petId: 'olive', postId: 'post', action: 'like', liked: true }, context('bob')), error => error.code === 'permission-denied');
  const own = await handlers.interactWithPetPost.run({ ownerId: 'alice', petId: 'olive', postId: 'post', action: 'comment', text: 'My own memory' }, context('alice'));
  assert.ok(Object.values(own.comments).some(comment => comment.text === 'My own memory'));
});
