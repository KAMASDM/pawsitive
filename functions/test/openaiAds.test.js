const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { sendRegistrationConversion, createRegistrationTrigger } = require('../openaiAds');

const createdAt = Date.UTC(2026, 10, 24, 10);
const user = { uid: 'test-user', metadata: { creationTime: new Date(createdAt).toISOString() } };

test('registration sends the requested payload and reuses its ID and original time on retry', async () => {
  const requests = [];
  const fetchImpl = async (url, options) => {
    requests.push({ url, ...options });
    return { ok: true };
  };
  for (const delay of [0, 60000]) {
    assert.deepEqual(await sendRegistrationConversion(user, {
      apiKey: 'test-secret', fetchImpl, now: createdAt + delay,
    }), { status: 'accepted' });
  }
  assert.equal(requests[0].url, 'https://bzr.openai.com/v1/events?pid=Xys7HbvNkEhB8txNwFYdqb');
  assert.equal(requests[0].method, 'POST');
  assert.deepEqual(requests[0].headers, { Authorization: 'Bearer test-secret', 'Content-Type': 'application/json' });
  assert.equal(requests[0].redirect, 'error');
  assert.ok(requests[0].signal instanceof AbortSignal);
  assert.equal(requests[0].body, requests[1].body);
  assert.deepEqual(JSON.parse(requests[0].body), {
    validate_only: false,
    events: [{
      id: 'registration_test-user', type: 'registration_completed', timestamp_ms: createdAt,
      source_url: 'https://pawppy.in/login', action_source: 'web', data: { type: 'customer_action' },
    }],
  });
  const login = fs.readFileSync(require.resolve('../../src/components/Login/Login.jsx'), 'utf8');
  assert.ok(login.includes('event_id: `registration_${user.uid}`'));
});

test('missing configuration and invalid account details never send requests', async () => {
  const fetchImpl = async () => assert.fail('must not send');
  await assert.rejects(sendRegistrationConversion(user, { apiKey: '', fetchImpl, now: createdAt }), /not configured/);
  await assert.rejects(sendRegistrationConversion({ uid: 'test-user' }, { apiKey: 'test', fetchImpl }), /creation time/);
  assert.deepEqual(await sendRegistrationConversion(user, {
    apiKey: 'test', fetchImpl, now: createdAt + 7 * 86400000 + 1,
  }), { status: 'expired' });
});

test('HTTP rejection and transport errors propagate to trigger retries without exposing response data', async () => {
  for (const status of [400, 401, 429, 500]) {
    await assert.rejects(sendRegistrationConversion(user, {
      apiKey: 'test', now: createdAt, fetchImpl: async () => ({ ok: false, status }),
    }), new RegExp(`HTTP ${status}`));
  }
  await assert.rejects(sendRegistrationConversion(user, {
    apiKey: 'test', now: createdAt, fetchImpl: async () => { throw new Error('network timeout'); },
  }), /network timeout/);
});

test('only account creation registers the trigger, with its secret and retries enabled', async () => {
  let options;
  const handler = createRegistrationTrigger({ runWith(value) {
    options = value;
    return { auth: { user: () => ({ onCreate: callback => callback }) } };
  } });
  assert.deepEqual(options.secrets, ['OPENAI_ADS_CONVERSIONS_API_KEY']);
  assert.equal(options.failurePolicy, true);
  const previous = process.env.FUNCTIONS_EMULATOR;
  process.env.FUNCTIONS_EMULATOR = 'true';
  try { assert.equal(await handler(user), null); }
  finally {
    if (previous === undefined) delete process.env.FUNCTIONS_EMULATOR;
    else process.env.FUNCTIONS_EMULATOR = previous;
  }
});
