const PIXEL_ID = 'Xys7HbvNkEhB8txNwFYdqb';
const SECRET_NAME = 'OPENAI_ADS_CONVERSIONS_API_KEY';
const MAX_EVENT_AGE_MS = 7 * 24 * 60 * 60 * 1000;

async function sendRegistrationConversion(user, {
  apiKey = process.env[SECRET_NAME],
  fetchImpl = globalThis.fetch,
  now = Date.now(),
} = {}) {
  const timestamp = Date.parse(user?.metadata?.creationTime);
  if (!user?.uid || !Number.isSafeInteger(timestamp)) {
    throw new Error('Registration conversion requires a user and account creation time');
  }
  // Preserve the real conversion time on retries; the API rejects older events.
  if (now - timestamp > MAX_EVENT_AGE_MS) return { status: 'expired' };
  if (!apiKey) throw new Error(`${SECRET_NAME} is not configured`);

  const response = await fetchImpl(`https://bzr.openai.com/v1/events?pid=${PIXEL_ID}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      validate_only: false,
      events: [{
        id: `registration_${user.uid}`,
        type: 'registration_completed',
        timestamp_ms: timestamp,
        source_url: 'https://pawppy.in/login',
        action_source: 'web',
        data: { type: 'customer_action' },
      }],
    }),
    signal: AbortSignal.timeout(10000),
    redirect: 'error',
  });
  if (!response.ok) {
    // Do not log the credential, user data, or provider response body.
    throw new Error(`OpenAI registration conversion rejected (HTTP ${response.status})`);
  }
  return { status: 'accepted' };
}

function createRegistrationTrigger(functions) {
  return functions.runWith({
    secrets: [SECRET_NAME],
    failurePolicy: true,
    timeoutSeconds: 30,
  }).auth.user().onCreate(async (user) => {
    // Local sign-ups must never become live advertising conversions.
    if (process.env.FUNCTIONS_EMULATOR === 'true') return null;
    const result = await sendRegistrationConversion(user);
    if (result.status === 'expired') console.warn('OpenAI registration conversion expired before delivery');
    return null;
  });
}

module.exports = { createRegistrationTrigger, sendRegistrationConversion };
