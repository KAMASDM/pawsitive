const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mergePublished } = require('../../scripts/retain-deploy-assets.cjs');

test('publishing a draft clone preserves two distinct previous release artifacts', () => {
  const published = { origin: 'published', assets: ['assets/index-current.js', 'assets/common.js'] };
  const draft = { origin: 'immutable-draft', assets: [...published.assets, 'assets/uncached-worker.mjs'] };
  const older = { origin: 'previous', assets: ['assets/index-previous.js', 'assets/common.js'] };
  const oldest = { origin: 'oldest', assets: ['assets/index-oldest.js'] };
  assert.deepEqual(mergePublished([draft, older, oldest], published), [published, older]);
});

test('the actual published artifact is retained when older metadata has no matching origin', () => {
  const published = { origin: 'current', assets: ['assets/index-current.js'] };
  const prior = { origin: 'prior', assets: ['assets/index-prior.js'] };
  assert.deepEqual(mergePublished([prior], published), [published, prior]);
  assert.deepEqual(mergePublished([published, prior], published), [published, prior]);
});
