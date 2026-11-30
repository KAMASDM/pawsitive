const { test, expect } = require('@playwright/test');
const db = 'http://127.0.0.1:9015';
const suffix = '.json?ns=demo-pawppy-default-rtdb&access_token=owner';
let uid;
const callable = (route, value) => route.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization,content-type', 'Access-Control-Allow-Methods': 'POST,OPTIONS' }, contentType: 'application/json', body: JSON.stringify({ result: value }) });

test.use({ reducedMotion: 'reduce', serviceWorkers: 'block' });
test.beforeEach(async ({ page, context, request }) => {
  await context.route('**/*', route => ['127.0.0.1', 'localhost'].includes(new URL(route.request().url()).hostname) ? route.continue() : route.abort());
  const email = `engagement-${Date.now()}-${Math.random()}@example.test`, password = 'local-emulator-password';
  const account = await (await request.post('http://127.0.0.1:9098/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key', { data: { email, password, returnSecureToken: true } })).json();
  uid = account.localId;
  await request.post('http://127.0.0.1:9098/identitytoolkit.googleapis.com/v1/accounts:update?key=demo-key', { headers: { Authorization: 'Bearer owner' }, data: { localId: uid, emailVerified: true } });
  await request.patch(`${db}/${suffix}`, { data: {
    [`users/${uid}`]: { displayName: 'Local parent', email, timeZone: 'UTC', productMeasurementEnabled: false },
    [`petOwners/engagement-dog`]: uid, [`petOwners/engagement-cat`]: uid,
    [`userPets/${uid}/engagement-dog`]: { name: 'Milo', type: 'Dog', privacy: { isPrivate: true } },
    [`userPets/${uid}/engagement-cat`]: { name: 'Luna', type: 'Cat', privacy: { isPrivate: true } },
  } });
  await page.goto('/login');
  await page.getByLabel('Email Address').fill(email); await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign In', exact: true }).click(); await expect(page).toHaveURL(/today/);
});

test('daily ideas require opt-in, persist categories and time, and can be disabled', async ({ page, request }) => {
  await page.getByRole('link', { name: 'Choose daily ideas', exact: true }).click();
  await expect(page.getByRole('checkbox', { name: /^Send me daily ideas/ })).not.toBeChecked();
  await expect(page.getByRole('checkbox', { name: /^Activity ideas/ })).toBeDisabled();
  await page.getByRole('checkbox', { name: /^Send me daily ideas/ }).check();
  await page.getByRole('checkbox', { name: /^Pet memories/ }).uncheck();
  await page.getByLabel('Daily ideas time', { exact: true }).fill('19:30');
  await page.getByRole('button', { name: 'Save preferences', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Your preferences have been saved.');
  await page.reload();
  await expect(page.getByRole('checkbox', { name: /^Send me daily ideas/ })).toBeChecked();
  await expect(page.getByRole('checkbox', { name: /^Pet memories/ })).not.toBeChecked();
  await expect(page.getByLabel('Daily ideas time', { exact: true })).toHaveValue('19:30');
  const saved = await (await request.get(`${db}/users/${uid}/notificationPreferences${suffix}`)).json();
  expect(saved.push.engagement).toBe(true); expect(saved.engagement.categories.memories).toBe(false);
  await page.getByRole('checkbox', { name: /^Send me daily ideas/ }).uncheck();
  await page.getByRole('button', { name: 'Save preferences', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Your preferences have been saved.');
  expect((await (await request.get(`${db}/users/${uid}/notificationPreferences/push/engagement${suffix}`)).json())).toBe(false);
});

test('activity destination saves a completion once and preserves it across reload', async ({ page, request }) => {
  let calls = 0;
  const date = new Date().toISOString().slice(0, 10);
  await page.route('**/completePetActivity', async route => {
    if (route.request().method() === 'POST') {
      calls++;
      expect(route.request().postDataJSON().data).toEqual({ petId: 'engagement-dog', activityId: 'dog-sniff' });
      await request.put(`${db}/activityCompletions/${uid}/${date}/engagement-dog/dog-sniff${suffix}`, { data: { completedAt: Date.now() } });
    }
    return callable(route, { saved: true, date, completedAt: Date.now() });
  });
  await page.goto('/learn/activities/dog-sniff?pet=engagement-dog');
  await expect(page.getByRole('heading', { name: 'A little sniffing adventure', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Mark this activity done', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Saved for today', exact: true })).toBeDisabled();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Saved for today', exact: true })).toBeDisabled();
  expect(calls).toBe(1);
});

test('activity completion handles offline recovery and rejects the wrong pet type', async ({ page, context }) => {
  await page.goto('/learn/activities/dog-sniff?pet=engagement-dog');
  await expect(page.getByRole('button', { name: 'Mark this activity done', exact: true })).toBeVisible();
  await context.setOffline(true);
  await page.getByRole('button', { name: 'Mark this activity done', exact: true }).click();
  await expect(page.locator('.feature-retry')).toContainText('Reconnect to save this activity');
  await expect(page.getByRole('button', { name: 'Mark this activity done', exact: true })).toBeEnabled();
  await context.setOffline(false);
  await page.getByRole('button', { name: 'Choose Luna', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Choose an activity for this pet', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'See their activities', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'A little play, their way', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'A little sniffing adventure', exact: true })).toHaveCount(0);
  await page.goto('/learn/activities/dog-sniff?pet=someone-elses-pet');
  await expect(page.getByRole('heading', { name: 'Choose a pet you own', exact: true })).toBeVisible();
});

test('notification clicks record their campaign and keep the activity destination', async ({ page }) => {
  const id = 'a'.repeat(40);
  let opens = 0;
  await page.route('**/recordEngagementOpen', route => {
    if (route.request().method() === 'POST') { opens++; expect(route.request().postDataJSON().data).toEqual({ notificationId: id }); }
    return callable(route, { recorded: true });
  });
  await page.goto(`/learn/activities/dog-sniff?pet=engagement-dog&notificationSource=push&notificationId=${id}`);
  await expect(page.getByRole('heading', { name: 'A little sniffing adventure', exact: true })).toBeVisible();
  await expect.poll(() => opens).toBeGreaterThan(0);
  expect(new URL(page.url()).searchParams.get('pet')).toBe('engagement-dog');
  expect(new URL(page.url()).searchParams.has('notificationSource')).toBe(false);
  expect(new URL(page.url()).searchParams.has('notificationId')).toBe(false);
});

test('saved-place notifications open the places tab and new screens fit a small phone', async ({ page, request }) => {
  await request.put(`${db}/users/${uid}/savedPlaces/local-place${suffix}`, { data: { name: 'Local test provider', address: 'Sample address', savedAt: Date.now() } });
  await page.goto('/saved?tab=places');
  await expect(page.getByRole('heading', { name: 'Local test provider', exact: true })).toBeVisible();
  await page.setViewportSize({ width: 320, height: 740 });
  for (const path of ['/settings', '/learn/activities?pet=engagement-cat', '/learn/activities/cat-play?pet=engagement-cat']) {
    await page.goto(path);
    await expect(page.locator('#app-content h1').first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path).toBe(true);
  }
});

test('home daily moment saves once, survives reload and stays separate for each pet', async ({ page, request }) => {
  let calls = 0;
  const date = new Date().toISOString().slice(0, 10);
  await page.route('**/completePetActivity', async route => {
    const { petId, activityId } = route.request().postDataJSON().data;
    calls++;
    expect(petId).toBe('engagement-dog'); expect(activityId).toMatch(/^dog-/);
    await request.put(`${db}/activityCompletions/${uid}/${date}/${petId}/${activityId}${suffix}`, { data: { completedAt: Date.now() } });
    return callable(route, { saved: true, date, completedAt: Date.now() });
  });
  await page.getByRole('button', { name: 'Show Milo’s routines' }).click();
  const widget = page.getByRole('region', { name: 'Your daily pet activity' });
  await widget.getByRole('button', { name: 'Try today’s idea' }).click();
  await page.getByRole('button', { name: 'We did this together' }).click();
  await expect(widget.getByRole('heading', { name: 'A little closer to Milo.' })).toBeVisible();
  await expect(widget.getByRole('link', { name: 'Keep the memory' })).toHaveAttribute('href', '/community?compose=1&pet=engagement-dog');
  await page.reload();
  await expect(widget.getByRole('heading', { name: 'A little closer to Milo.' })).toBeVisible();
  await page.getByRole('button', { name: 'Show Luna’s routines' }).click();
  await expect(widget.getByRole('button', { name: 'Try today’s idea' })).toBeEnabled();
  await widget.getByRole('button', { name: 'Try today’s idea' }).click();
  await expect(page.getByRole('dialog')).toContainText('A little time with Luna');
  await expect(page.getByRole('dialog')).not.toContainText('on lead');
  expect(calls).toBe(1);
});

test('home daily activity failures preserve the idea and never fake a completion', async ({ page, context }) => {
  let calls = 0;
  const date = new Date().toISOString().slice(0, 10);
  await page.route('**/completePetActivity', route => {
    calls++;
    return calls === 1 ? route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ error: { status: 'INTERNAL', message: 'Please try again.' } }) }) : callable(route, { saved: true, date, completedAt: Date.now() });
  });
  await page.getByRole('button', { name: 'Show Milo’s routines' }).click();
  const widget = page.getByRole('region', { name: 'Your daily pet activity' });
  await widget.getByRole('button', { name: 'Try today’s idea' }).click();
  const dialog = page.getByRole('dialog');
  const heading = await dialog.getByRole('heading').textContent();
  await context.setOffline(true);
  await dialog.getByRole('button', { name: 'We did this together' }).click();
  await expect(dialog.getByRole('alert')).toContainText('Reconnect');
  expect(calls).toBe(0);
  await context.setOffline(false);
  await dialog.getByRole('button', { name: 'We did this together' }).click();
  await expect(dialog.getByRole('alert')).toContainText('try again');
  await expect(dialog.getByRole('heading')).toHaveText(heading);
  await dialog.getByRole('button', { name: 'We did this together' }).click();
  await expect(widget.getByRole('heading', { name: 'A little closer to Milo.' })).toBeVisible();
  expect(calls).toBe(2);
});

test('community is a stable main tab and dog and cat activity paths remain distinct', async ({ page }) => {
  const nav = page.getByRole('navigation', { name: 'Main navigation' }).last();
  await expect(nav.getByRole('link', { name: 'Community', exact: true })).toHaveAttribute('href', '/community');
  await page.goto('/learn/activities?species=cat');
  await expect(page.getByRole('heading', { name: 'A little play, their way', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'A little sniffing adventure', exact: true })).toHaveCount(0);
  await page.goto('/care');
  await page.getByRole('link', { name: 'Family & sitters', exact: false }).click();
  await expect(page).toHaveURL(/family/);
  await expect(nav.getByRole('link', { name: 'Care', exact: true })).toHaveAttribute('aria-current', 'page');
});

test('Home Screen installation help is available on request and handles dismissal', async ({ page }) => {
  await page.goto('/settings');
  await page.getByRole('button', { name: 'Add to Home Screen', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Keep Pawppy close' });
  await expect(dialog).toContainText('Open as Web App');
  await expect(dialog).toContainText('On Android');
  await dialog.getByRole('button', { name: 'Close Keep Pawppy close' }).click();
  await expect(dialog).toHaveCount(0);
  await page.evaluate(() => window.dispatchEvent(new Event('appinstalled')));
  await expect(page.getByRole('region', { name: 'Add Pawppy to your Home Screen' })).toHaveCount(0);
});
