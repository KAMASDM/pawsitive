const { test, expect } = require('@playwright/test');
const fs = require('node:fs');

test.use({ reducedMotion: 'reduce', serviceWorkers: 'block' });
const password = 'local-emulator-password';
const authBase = 'http://127.0.0.1:9098/identitytoolkit.googleapis.com/v1';
const dbBase = 'http://127.0.0.1:9015';
const suffix = '.json?ns=demo-pawppy-default-rtdb&access_token=owner';

test.beforeEach(async ({ page, context }) => {
  await context.route('**/*', route => ['127.0.0.1', 'localhost'].includes(new URL(route.request().url()).hostname) ? route.continue() : route.abort());
  await page.addInitScript(() => {
    window.registrationMeasurements = [];
    window.oaiq = (...args) => window.registrationMeasurements.push(args);
  });
});

test('landing and signup work at all required widths without overflow', async ({ page }) => {
  test.setTimeout(90000);
  fs.mkdirSync('design/pawppy-redesign/previews', { recursive: true });
  for (const width of [320, 375, 390, 430, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: width < 768 ? 844 : 1000 });
    await page.goto('/');
    const hero = page.getByRole('img', { name: 'A golden retriever and a ginger cat sitting side by side' });
    await expect.poll(() => hero.evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
    await expect(page.locator('.lp-hero').getByRole('link', { name: 'Create free account' })).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `test-results/acquisition-landing-${width}.png`, fullPage: true });
    if ([390, 1440].includes(width)) await page.screenshot({ path: `design/pawppy-redesign/previews/landing-${width}.png`, fullPage: true });
    await page.goto('/login?signup=1');
    await expect(page.getByRole('heading', { name: 'Welcome to your pet’s happy place.' })).toBeVisible();
    await expect(page.getByLabel('Full Name')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Continue with Google', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: /Apple/ })).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `test-results/acquisition-signup-${width}.png`, fullPage: true });
    if ([390, 1440].includes(width)) await page.screenshot({ path: `design/pawppy-redesign/previews/signup-${width}.png`, fullPage: true });
  }
});

test('campaign links retain attribution and auth toggles retain the protected destination', async ({ page }) => {
  const query = 'utm_source=chatgpt&utm_campaign=pet-care&oppref=opaque%2Bclick%2Fref';
  await page.goto(`/?${query}`);
  await page.locator('.lp-hero').getByRole('link', { name: 'Create free account' }).click();
  await expect(page).toHaveURL(/signup=1/);
  expect(new URL(page.url()).searchParams.get('oppref')).toBe('opaque+click/ref');
  expect(new URL(page.url()).searchParams.get('utm_campaign')).toBe('pet-care');
  await page.goto(`/login?signup=1&next=${encodeURIComponent('/care?from=invite')}&${query}`);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  expect(new URL(page.url()).searchParams.get('next')).toBe('/care?from=invite');
  await page.getByRole('button', { name: 'Sign up', exact: true }).click();
  await expect(page.getByLabel('Full Name')).toBeVisible();
  expect(new URL(page.url()).searchParams.get('oppref')).toBe('opaque+click/ref');
});

test('registration creates the existing profile and measures once, then verification allows login', async ({ page, request }) => {
  const email = `redesign-signup-${Date.now()}@example.test`;
  await page.goto('/login?signup=1');
  await page.getByLabel('Full Name').fill('Local pet parent');
  await page.getByLabel('Email Address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Show password', exact: true }).click();
  await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute('type', 'text');
  await page.getByRole('button', { name: 'Hide password', exact: true }).click();
  const signupResponse = page.waitForResponse(response => response.url().includes('/accounts:signUp?'));
  await page.getByRole('button', { name: 'Create Account', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'One little inbox check.' })).toBeVisible();
  await expect(page.getByText(email, { exact: true })).toBeVisible();
  const account = await (await signupResponse).json();
  expect(account.localId).toBeTruthy();
  const profile = await (await request.get(`${dbBase}/users/${account.localId}${suffix}`)).json();
  expect(profile.displayName).toBe('Local pet parent');
  expect(profile.isNewUser).toBe(true);
  expect(await page.evaluate(() => window.registrationMeasurements.filter(args => args[0] === 'measure'))).toEqual([
    ['measure', 'registration_completed', { type: 'customer_action' }, { event_id: `registration_${account.localId}` }],
  ]);
  await page.getByRole('button', { name: 'Resend Verification Email', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Verification email sent');
  const verified = await request.post(`${authBase}/accounts:update?key=demo-key`, { headers: { Authorization: 'Bearer owner' }, data: { localId: account.localId, emailVerified: true } });
  expect(verified.ok()).toBe(true);
  await page.getByRole('button', { name: 'Back to Login', exact: true }).click();
  await page.getByLabel('Email Address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();
  await expect(page).toHaveURL(/\/onboarding$/);
  await page.getByRole('button', { name: 'Skip setup', exact: true }).click();
  await expect(page).toHaveURL(/\/today$/);
  await expect(page.getByRole('heading', { name: 'Who are we caring for?' })).toBeVisible();
  expect(await page.evaluate(() => window.registrationMeasurements.filter(args => args[0] === 'measure').length)).toBe(1);
});

test('existing users return to the protected deep link without a signup conversion', async ({ page, request }) => {
  const email = `redesign-login-${Date.now()}@example.test`;
  const created = await request.post(`${authBase}/accounts:signUp?key=demo-key`, { data: { email, password, returnSecureToken: true } });
  const account = await created.json();
  await request.post(`${authBase}/accounts:update?key=demo-key`, { headers: { Authorization: 'Bearer owner' }, data: { localId: account.localId, emailVerified: true } });
  await request.put(`${dbBase}/users/${account.localId}${suffix}`, { data: { displayName: 'Existing parent', timeZone: 'Asia/Kolkata' } });
  await page.goto('/care');
  await expect(page).toHaveURL(/login\?next=/);
  await page.getByLabel('Email Address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();
  await expect(page).toHaveURL(/\/care$/);
  expect(await page.evaluate(() => window.registrationMeasurements.filter(args => args[0] === 'measure').length)).toBe(0);
  await page.reload();
  await expect(page).toHaveURL(/\/care$/);
});

test('failed sign-in is readable, preserves input and allows recovery', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email Address').fill('missing-parent@example.test');
  await page.getByLabel('Password', { exact: true }).fill('incorrect-password');
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText(/Invalid email or password|don’t match/);
  await expect(page.getByLabel('Email Address')).toHaveValue('missing-parent@example.test');
  await expect(page.getByRole('button', { name: 'Sign In', exact: true })).toBeEnabled();
  expect(await page.evaluate(() => window.registrationMeasurements.filter(args => args[0] === 'measure').length)).toBe(0);
  await page.getByRole('button', { name: 'Forgot password?', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Let’s get you back in.' })).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('password reset success remains visible and auth forms preserve input while offline', async ({ page, request }) => {
  const email = `redesign-reset-${Date.now()}@example.test`;
  await request.post(`${authBase}/accounts:signUp?key=demo-key`, { data: { email, password, returnSecureToken: true } });
  await page.goto('/login');
  await page.getByRole('button', { name: 'Forgot password?', exact: true }).click();
  await page.getByLabel('Email Address').fill(email);
  await page.getByRole('button', { name: 'Send Reset Link', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Password reset email sent');
  await expect(page.getByRole('heading', { name: 'Let’s get you back in.' })).toBeVisible();
  await page.getByRole('button', { name: 'Back to login', exact: true }).click();
  await page.getByRole('button', { name: 'Sign up', exact: true }).click();
  await page.getByLabel('Full Name').fill('Offline parent');
  await page.evaluate(() => dispatchEvent(new Event('offline')));
  // Browser context controls the actual navigator.onLine value.
  await page.context().setOffline(true);
  await expect(page.getByRole('alert')).toContainText('You’re offline');
  await expect(page.getByRole('button', { name: 'Create Account', exact: true })).toBeDisabled();
  await expect(page.getByLabel('Full Name')).toHaveValue('Offline parent');
  await page.context().setOffline(false);
  await expect(page.getByRole('button', { name: 'Create Account', exact: true })).toBeEnabled();
});

test('terms and privacy can be read before signup without losing the form', async ({ page, context }) => {
  await page.goto('/login?signup=1');
  await page.getByLabel('Full Name').fill('Reading the terms');
  for (const [label, heading] of [['Terms', 'Terms and Conditions'], ['Privacy Policy', 'Privacy Policy']]) {
    const popupPromise = context.waitForEvent('page');
    await page.locator('.auth-legal').getByRole('link', { name: label, exact: true }).click();
    const legal = await popupPromise;
    await legal.route('**/*', route => ['127.0.0.1', 'localhost'].includes(new URL(route.request().url()).hostname) ? route.continue() : route.abort());
    await expect(legal.getByRole('heading', { name: heading, exact: true })).toBeVisible();
    await expect(legal.getByRole('link', { name: 'Pawppy home' })).toBeVisible();
    await legal.close();
  }
  await expect(page.getByLabel('Full Name')).toHaveValue('Reading the terms');
});

test('Google registration finishes profile creation before navigation and measures once', async ({ page, context }) => {
  // The Firebase popup resolver uses Google's static iframe SDK even when
  // authentication itself runs in the emulator. Permit scripts only; account
  // and database requests must still stay on localhost.
  await page.unroute('**/*');
  await context.route('**/*', route => {
    const hostname = new URL(route.request().url()).hostname;
    return ['127.0.0.1', 'localhost'].includes(hostname) || (hostname === 'apis.google.com' && route.request().resourceType() === 'script') ? route.continue() : route.abort();
  });
  await page.goto('/login?signup=1');
  const popupPromise = page.waitForEvent('popup');
  await page.getByRole('button', { name: 'Continue with Google', exact: true }).click();
  const popup = await popupPromise;
  await popup.getByRole('button', { name: 'Add new account', exact: false }).click();
  await popup.locator('#email-input').fill(`google-parent-${Date.now()}@example.test`);
  await popup.locator('#display-name-input').fill('Google pet parent');
  await popup.locator('#sign-in').click();
  await expect(page).toHaveURL(/\/onboarding$/);
  await page.getByRole('button', { name: 'Skip setup', exact: true }).click();
  await expect(page).toHaveURL(/\/today$/);
  await expect(page.getByRole('heading', { name: 'Who are we caring for?' })).toBeVisible();
  const events = await page.evaluate(() => window.registrationMeasurements.filter(args => args[0] === 'measure'));
  expect(events).toHaveLength(1);
  expect(events[0][1]).toBe('registration_completed');
});
