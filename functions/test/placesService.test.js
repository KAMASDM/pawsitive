const { test } = require('node:test');
const assert = require('node:assert/strict');
const service = import('../../src/services/placesService.mjs');

test('Places timeouts and cancellation settle even when the provider never responds', async () => {
  const { placesRequest } = await service;
  await assert.rejects(placesRequest(() => {}, { timeout: 10 }), /timed out/);
  const controller = new AbortController();
  let callback;
  const pending = placesRequest(done => { callback = done; }, { signal: controller.signal });
  controller.abort();
  callback([{ name: 'Stale place' }], 'OK');
  await assert.rejects(pending, { name: 'AbortError' });
});

test('Places handles empty results, rejected requests and unavailable photos', async () => {
  const { placesRequest, searchPlace } = await service;
  assert.deepEqual(await placesRequest(done => done([], 'ZERO_RESULTS')), []);
  await assert.rejects(placesRequest(done => done(null, 'REQUEST_DENIED')), /unavailable/);
  const place = searchPlace({ place_id: 'test', opening_hours: { open_now: false }, geometry: { location: { lat: () => 18, lng: () => 73 } }, photos: [{ getUrl() { throw new Error('Photo unavailable'); } }] });
  assert.deepEqual(structuredClone(place).geometry.location, { lat: 18, lng: 73 });
  assert.equal(place.opening_hours.open_now, false);
  assert.equal(place.photoUrl, '');
});

test('Maps loading clears its deadline after a delayed successful load', async () => {
  const { waitForMaps } = await service;
  global.window = { google: { maps: { importLibrary() {} } } };
  try {
    const ready = waitForMaps({ timeout: 160 });
    setTimeout(() => { window.google = { maps: { Map: class {}, places: { PlacesService: class {} } } }; }, 10);
    assert.equal(await ready, window.google);
    await new Promise(resolve => setTimeout(resolve, 180));
    const controller = new AbortController();
    delete window.google;
    const cancelled = waitForMaps({ signal: controller.signal });
    controller.abort();
    await assert.rejects(cancelled, { name: 'AbortError' });
  } finally { delete global.window; }
});
