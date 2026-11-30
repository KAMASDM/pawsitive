const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
let uid;
const db = 'http://127.0.0.1:9015';
const suffix = '.json?ns=demo-pawppy-default-rtdb&access_token=owner';
const password = 'local-emulator-password';
const callable = (route, value) => route.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization,content-type', 'Access-Control-Allow-Methods': 'POST,OPTIONS' }, contentType: 'application/json', body: JSON.stringify({ result: value }) });
const sharedPet = { id: 'public-pet', userId: 'public-owner', name: 'Olive', type: 'Cat', breed: 'Indie', slug: 'olive-public', availableForAdoption: true, privacy: { isPrivate: false }, image: '/src/assets/landing/pawppy-companions-v2.webp', description: 'A sample shared listing from the local test fixture.' };
const post = { id: 'public-post', caption: 'A quiet little afternoon', mediaUrl: '/src/assets/landing/pawppy-companions-v2.webp', mediaType: 'image', timestamp: Date.now(), likes: [], comments: {} };
const patch = (request, data) => request.patch(`${db}/${suffix}`, { data });
const firestoreValue = value => typeof value === 'string' ? { stringValue: value } : typeof value === 'number' ? { doubleValue: value } : Array.isArray(value) ? { arrayValue: { values: value.map(firestoreValue) } } : { mapValue: { fields: Object.fromEntries(Object.entries(value).map(([key, item]) => [key, firestoreValue(item)])) } };
async function seedDocument(request, path, value) {
  const response = await request.patch(`http://127.0.0.1:8085/v1/projects/demo-pawppy/databases/(default)/documents/${path}`, { headers: { Authorization: 'Bearer owner' }, data: { fields: Object.fromEntries(Object.entries(value).map(([key, item]) => [key, firestoreValue(item)])) } });
  expect(response.ok(), await response.text()).toBe(true);
}

test.use({ reducedMotion: 'reduce', serviceWorkers: 'block' });
test.beforeEach(async ({ page, context, request }) => {
  await context.route('**/*', route => ['127.0.0.1', 'localhost'].includes(new URL(route.request().url()).hostname) ? route.continue() : route.abort());
  await page.route('**/listPublicPets', route => callable(route, { pets: { 'public-owner': { 'public-pet': sharedPet } }, nextCursor: null }));
  await page.route('**/getPublicPetProfile', route => callable(route, { pet: sharedPet, owner: { displayName: 'Local test parent' }, posts: { 'public-post': post }, events: {} }));
  const email = `stages-${Date.now()}-${Math.random().toString(36).slice(2)}@example.test`;
  const created = await request.post('http://127.0.0.1:9098/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key', { data: { email, password, returnSecureToken: true } });
  uid = (await created.json()).localId;
  await request.post('http://127.0.0.1:9098/identitytoolkit.googleapis.com/v1/accounts:update?key=demo-key', { headers: { Authorization: 'Bearer owner' }, data: { localId: uid, emailVerified: true } });
  await patch(request, {
    [`users/${uid}`]: { displayName: 'Local pet parent', email, timeZone: 'Asia/Kolkata' },
    [`petOwners/milo`]: uid, [`petOwners/luna`]: uid,
    ['petPosts/milo']: null, ['petPosts/luna']: null,
    [`userPets/${uid}/milo`]: { name: 'Milo', type: 'Dog', breed: 'Labrador', image: '/src/assets/landing/pawppy-companions-v2.webp', privacy: { isPrivate: true }, vaccinations: [{ name: 'Saved vaccine', date: '2026-01-10', nextDue: '2027-01-10' }], weightHistory: { weight1: { weight: 12, date: '2026-01-01' }, weight2: { weight: 12.4, date: '2026-02-01' } } },
    [`userPets/${uid}/luna`]: { name: 'Luna', type: 'Cat', privacy: { isPrivate: true } },
    [`careRoutines/${uid}/water`]: { petId: 'milo', title: 'Fresh water', kind: 'water', time: '08:00', active: true, startDate: '2020-01-01' },
    ['petEvents/milo/event1']: { title: 'A grooming note', type: 'grooming', date: '2026-02-02', timestamp: Date.now() },
  });
  await page.goto('/login'); await expect(page.locator('.app-frame')).toBeAttached(); await expect(page.locator('[data-launch-splash]')).toHaveCount(0);
  await page.getByLabel('Email Address').fill(email); await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();
  await expect(page).toHaveURL(/today/);
});

test('first-run preferences, optional pet and welcome persist without duplicate pets', async ({ page, request }) => {
  await patch(request, { [`userPets/${uid}`]: null });
  await page.goto('/onboarding'); await expect(page.locator('.app-frame')).toBeAttached(); await expect(page.locator('[data-launch-splash]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Skip introduction' }).click();
  await page.getByLabel('Health records', { exact: true }).check();
  await page.getByLabel('City (optional)').fill('Pune');
  await page.getByRole('button', { name: 'Save and continue' }).click();
  await expect(page.getByRole('heading', { name: 'Who makes your world better?' })).toBeVisible();
  await page.getByLabel('Pet’s name').fill('Pippa');
  await page.getByLabel('Breed (optional)').fill('Indie');
  await page.getByLabel('Date of birth (optional)').fill('2025-06-01');
  await page.getByRole('button', { name: 'Save my pet', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Pippa’s next chapter starts here.' })).toBeVisible();
  await page.getByRole('button', { name: 'Go to my day', exact: true }).click();
  await expect(page).toHaveURL(/today/);
  const profile = await (await request.get(`${db}/users/${uid}${suffix}`)).json();
  expect(profile.onboarding.status).toBe('complete'); expect(profile.onboarding.city).toBe('Pune');
  const pets = await (await request.get(`${db}/userPets/${uid}${suffix}`)).json();
  expect(Object.values(pets)).toHaveLength(1); expect(Object.values(pets)[0].privacy.isPrivate).toBe(true);
  await page.reload(); await expect(page.locator('.app-frame')).toBeAttached(); await expect(page.locator('[data-launch-splash]')).toHaveCount(0); await expect(page).toHaveURL(/today/);
});

test('setup skips are real and a prospective adopter can explore without a pet', async ({ page, request }) => {
  await patch(request, { [`userPets/${uid}`]: null });
  await page.goto('/onboarding'); await expect(page.locator('.app-frame')).toBeAttached(); await expect(page.locator('[data-launch-splash]')).toHaveCount(0); await page.getByRole('button', { name: 'Skip introduction' }).click();
  await page.getByRole('button', { name: 'Skip for now', exact: true }).click();
  await page.getByRole('button', { name: 'I don’t have a pet yet / do this later' }).click();
  await expect(page.getByText('Your preferences saved', { exact: true })).toHaveCount(0);
  await expect(page.getByText(/profile saved/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Explore Pawppy', exact: true }).click();
  await expect(page).toHaveURL(/discover/);
  expect(await (await request.get(`${db}/userPets/${uid}${suffix}`)).json()).toBe(null);
});

test('quick actions open the existing pet editor and keep a dismissed draft', async ({ page }) => {
  await page.getByRole('button', { name: 'Add to Pawppy' }).click();
  await page.getByRole('link', { name: 'Add a pet', exact: false }).click();
  await expect(page.getByRole('button', { name: 'Save Pet', exact: true })).toBeVisible();
  await page.getByPlaceholder('Enter pet name', { exact: true }).fill('Draft companion');
  await page.getByRole('button', { name: 'Close pet editor', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Add a pet', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Add pet', exact: true }).click();
  await expect(page.getByPlaceholder('Enter pet name', { exact: true })).toHaveValue('Draft companion');
});

test('care overview and timeline use only saved values, and pet switching remains private', async ({ page }) => {
  await page.goto('/care/milo'); await expect(page.locator('.app-frame')).toBeAttached(); await expect(page.locator('[data-launch-splash]')).toHaveCount(0);
  await expect(page.getByText('12.4 kg', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Timeline', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'A grooming note' })).toBeVisible();
  await page.getByRole('button', { name: 'Weight', exact: true }).last().click();
  await expect(page.getByRole('heading', { name: 'Saved vaccine' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Weight entry' })).toHaveCount(2);
  await page.getByRole('button', { name: 'Choose Luna', exact: true }).click();
  await expect(page).toHaveURL(/care\/luna/);
  await expect(page.getByText('No entry', { exact: true })).toBeVisible();
  await expect(page.getByText('Healthy', { exact: true })).toHaveCount(0);
  await page.goto('/care/unknown-pet'); await expect(page.locator('.app-frame')).toBeAttached(); await expect(page.locator('[data-launch-splash]')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'This pet record is unavailable' })).toBeVisible();
});

test('reminder completion persists and can be corrected from its completed tab', async ({ page }) => {
  await page.goto('/reminders'); await expect(page.locator('.app-frame')).toBeAttached(); await expect(page.locator('[data-launch-splash]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Complete Fresh water for Milo', exact: true }).click();
  await page.getByRole('button', { name: 'Completed', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Undo Fresh water for Milo', exact: true })).toBeVisible();
  await page.reload(); await expect(page.locator('.app-frame')).toBeAttached(); await expect(page.locator('[data-launch-splash]')).toHaveCount(0); await page.getByRole('button', { name: 'Completed', exact: true }).click();
  await page.getByRole('button', { name: 'Undo Fresh water for Milo', exact: true }).click();
  await page.getByRole('button', { name: 'Upcoming', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Complete Fresh water for Milo', exact: true })).toBeVisible();
});

test('discovery filters working destinations and empty searches recover', async ({ page }) => {
  await page.goto('/discover'); await expect(page.locator('.app-frame')).toBeAttached(); await expect(page.locator('[data-launch-splash]')).toHaveCount(0);
  await page.getByLabel('Search Pawppy features').fill('unmatched imaginary tool');
  await expect(page.getByRole('heading', { name: 'No matches just yet' })).toBeVisible();
  await page.getByRole('button', { name: 'Clear filters', exact: true }).click();
  await page.getByRole('button', { name: 'Learn', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Adoption', exact: false })).toHaveCount(0);
  await page.getByRole('link', { name: 'Learn together', exact: false }).click();
  await expect(page.getByRole('heading', { name: 'Learn together' })).toBeVisible();
});

test('shared stories and private memories use separate data paths and publish a real saved post', async ({ page, request }) => {
  await page.goto('/community'); await expect(page.locator('.app-frame')).toBeAttached(); await expect(page.locator('[data-launch-splash]')).toHaveCount(0);
  await expect(page.getByText('A quiet little afternoon', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'My pets’ memories', exact: true }).click();
  await page.getByRole('button', { name: 'Choose Milo', exact: true }).click();
  await expect(page.getByText('Private profile · these memories are visible to you.', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Create their first memory', exact: true }).click();
  await page.getByLabel('Photo or video').setInputFiles({ name: 'local-pet.png', mimeType: 'image/png', buffer: fs.readFileSync('public/paw-icon-v2-192.png') });
  await page.getByLabel('Write a caption', { exact: false }).fill('A private saved moment');
  await page.getByRole('button', { name: 'Publish memory', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Create a memory' })).toHaveCount(0);
  await expect(page.getByText('A private saved moment', { exact: false })).toBeVisible();
  const saved = await (await request.get(`${db}/petPosts/milo${suffix}`)).json();
  expect(Object.values(saved).some(post => post.caption === 'A private saved moment')).toBe(true);
});

test('adoption favourites persist and listing details do not invent medical claims', async ({ page, request }) => {
  await page.goto('/adopt-pets'); await expect(page.locator('.app-frame')).toBeAttached(); await expect(page.locator('[data-launch-splash]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Save Olive', exact: true }).click();
  await page.getByRole('button', { name: 'Saved pets', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Meet Olive', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Meet Olive', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Meet Olive', exact: true })).toBeVisible();
  await expect(page.getByText('Vaccinated', { exact: true })).toHaveCount(0);
  expect(await (await request.get(`${db}/users/${uid}/savedAdoptions/public-pet${suffix}`)).json()).toHaveProperty('ownerId', 'public-owner');
  await page.goto('/saved'); await expect(page.locator('.app-frame')).toBeAttached(); await expect(page.locator('[data-launch-splash]')).toHaveCount(0); await expect(page.getByRole('heading', { name: 'Olive', exact: true })).toBeVisible();
});

test('service search never asks for location on load and offers a manual fallback', async ({ page }) => {
  await page.addInitScript(() => { window.locationRequests = 0; navigator.geolocation.getCurrentPosition = (_success, failure) => { window.locationRequests++; failure({ code: 1 }); }; });
  await page.goto('/resource'); await expect(page.locator('.app-frame')).toBeAttached(); await expect(page.locator('[data-launch-splash]')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Where would you like to look?' })).toBeVisible();
  expect(await page.evaluate(() => window.locationRequests)).toBe(0);
  await page.getByRole('button', { name: 'Use my location', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('search by city');
  await page.getByLabel('City or area').fill('Pune');
  await expect(page.getByRole('link', { name: 'Search in Google Maps' })).toHaveAttribute('href', /Pune/);
});

test('all new screens fit the required widths and expose usable headings', async ({ page }) => {
  test.setTimeout(120000);
  fs.mkdirSync('design/pawppy-redesign/previews', { recursive: true });
  for (const width of [320, 375, 390, 430, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const route of ['/today', '/care', '/care/milo', '/care/milo/visit', '/reminders', '/discover', '/community', '/adopt-pets', '/resource', '/learn', '/learn/activities', '/profile', '/settings', '/notifications', '/saved', '/copilot', '/faq', '/cart', '/orders', '/vendor/register']) {
      await page.goto(route); await expect(page.locator('.app-frame')).toBeAttached(); await expect(page.locator('[data-launch-splash]')).toHaveCount(0);
      await expect(page.locator('#app-content h1').first()).toBeVisible();
      if (['/today', '/reminders'].includes(route)) await expect(page.getByRole('button', { name: 'Complete Fresh water for Milo', exact: true })).toBeVisible();
      if (route === '/care/milo') await expect(page.getByText('12.4 kg', { exact: true })).toBeVisible();
      if (route === '/community') await expect(page.getByText('A quiet little afternoon', { exact: false })).toBeVisible();
      if (route === '/adopt-pets') await expect(page.getByRole('link', { name: 'Meet Olive', exact: true })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${route} overflowed at ${width}px`).toBe(true);
      const overview = page.locator('.page-overview').first();
      const headerLayout = await overview.count() ? await overview.evaluate(header => {
        const title = header.querySelector('h1').getBoundingClientRect();
        const description = header.querySelector('.page-overview-description')?.getBoundingClientRect();
        const action = header.querySelector('.page-overview-action')?.getBoundingClientRect();
        const style = getComputedStyle(header);
        const contentWidth = header.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
        return { titleLeft: title.left, descriptionLeft: description?.left, descriptionWidth: description?.width, descriptionTop: description?.top, actionBottom: action?.bottom, contentWidth };
      }) : null;
      if (headerLayout?.descriptionLeft !== undefined) {
        expect(Math.abs(headerLayout.titleLeft - headerLayout.descriptionLeft), `${route} text alignment at ${width}px`).toBeLessThan(1);
        expect(headerLayout.descriptionWidth, `${route} description is squeezed at ${width}px`).toBeGreaterThanOrEqual(Math.min(340, headerLayout.contentWidth) - 1);
        if (headerLayout.actionBottom !== undefined) expect(headerLayout.actionBottom, `${route} action overlaps description at ${width}px`).toBeLessThanOrEqual(headerLayout.descriptionTop);
      }

      if ([390, 1440].includes(width) && ['/today', '/care', '/care/milo', '/discover', '/community', '/adopt-pets', '/profile', '/reminders', '/learn'].includes(route)) await page.screenshot({ path: `design/pawppy-redesign/previews/${route.replaceAll('/', '-').slice(1)}-${width}.png`, fullPage: true });
    }
  }
});

test('shop lists actual products and its cart keeps quantity changes', async ({ page, request }) => {
  await seedDocument(request, 'products/stage-product', { title: 'Local test toy', slug: 'local-test-toy', description: 'Emulator test product', status: 'active', price: 250, vendorId: 'local-vendor', vendorName: 'Local test seller', category: 'Toys', petType: ['all'], sku: 'LOCAL-TOY', images: [] });
  await seedDocument(request, `carts/${uid}`, { userId: uid, status: 'active', subtotal: 250, items: [{ productId: 'stage-product', vendorId: 'local-vendor', sku: 'LOCAL-TOY', title: 'Local test toy', unitPrice: 250, quantity: 1, image: '' }] });
  await page.goto('/shop'); await expect(page.locator('.app-frame')).toBeAttached(); await expect(page.locator('[data-launch-splash]')).toHaveCount(0); await expect(page.getByRole('link', { name: 'Local test toy', exact: true })).toBeVisible();
  await page.getByLabel('Search pet products').fill('not a matching product'); await expect(page.getByRole('heading', { name: 'No products in this selection' })).toBeVisible();
  await page.goto('/cart'); await expect(page.locator('.app-frame')).toBeAttached(); await expect(page.locator('[data-launch-splash]')).toHaveCount(0); await expect(page.getByRole('heading', { name: 'Local test toy', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Increase quantity for Local test toy', exact: true }).click();
  await expect(page.getByText('2', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Increase quantity for Local test toy', exact: true })).toBeEnabled();
  await expect(page.getByRole('alert')).toHaveCount(0);
  await page.reload(); await expect(page.locator('.app-frame')).toBeAttached(); await expect(page.locator('[data-launch-splash]')).toHaveCount(0); await expect(page.getByText('2', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Continue to checkout' })).toHaveAttribute('href', '/checkout');
});

test('new screens pass automated WCAG A and AA accessibility checks', async ({ page, browserName }) => {
  test.setTimeout(120000);
  const engine = require.resolve('axe-core/axe.min.js');
  const report = [];
  for (const route of ['/today', '/care/milo', '/reminders', '/discover', '/community', '/adopt-pets', '/resource', '/learn', '/saved', '/shop', '/cart', '/settings', '/notifications', '/onboarding']) {
    await page.goto(route); await expect(page.locator('.app-frame')).toBeAttached(); await expect(page.locator('[data-launch-splash]')).toHaveCount(0);
    await expect(page.locator('#app-content h1').first()).toBeVisible();
    if (route === '/community') await expect(page.getByText('A quiet little afternoon', { exact: false })).toBeVisible();
    await page.addScriptTag({ path: engine });
    const result = await page.evaluate(async () => {
      const results = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] } });
      return results.violations.map(item => ({ id: item.id, impact: item.impact, description: item.description, nodes: item.nodes.map(node => ({ html: node.html, failure: node.failureSummary })) }));
    });
    report.push({ route, violations: result });
  }
  const reportPath = 'design/pawppy-redesign/ACCESSIBILITY.json';
  const previous = fs.existsSync(reportPath) ? JSON.parse(fs.readFileSync(reportPath, 'utf8')) : {};
  fs.writeFileSync(reportPath, JSON.stringify({ engine: 'axe-core 4.10.3', viewport: '390 × 844', source: 'local development app with emulator fixtures', scans: { ...(previous.scans || {}), [browserName]: report } }, null, 2));
  expect(report.filter(item => item.violations.length), JSON.stringify(report.filter(item => item.violations.length), null, 2)).toEqual([]);
});

test('adoption enquiry stays open, sends a saved message and preserves an offline draft', async ({ page, context, request }) => {
  await page.goto('/adopt-pets'); await expect(page.locator('.app-frame')).toBeAttached(); await expect(page.locator('[data-launch-splash]')).toHaveCount(0);
  await page.getByRole('link', { name: 'Meet Olive', exact: true }).click();
  await page.getByRole('button', { name: 'Message owner', exact: true }).click();
  const enquiry = page.getByRole('dialog', { name: 'Adoption enquiry', exact: true });
  await expect(enquiry).toBeVisible();
  await enquiry.getByLabel('Message to owner').fill('Could you tell me more about Olive?');
  await enquiry.getByRole('button', { name: 'Send message', exact: true }).click();
  await expect(enquiry.getByText('Could you tell me more about Olive?', { exact: true })).toBeVisible();
  const id = `adopt_${[uid, 'public-owner'].sort().join('_')}`;
  const conversation = await (await request.get(`${db}/conversations/${id}${suffix}`)).json();
  expect(Object.values(conversation.messages)).toHaveLength(1);
  expect(conversation.lastMessageText).toBe('Could you tell me more about Olive?');
  await enquiry.getByLabel('Message to owner').fill('A draft to send after reconnecting');
  await context.setOffline(true);
  await enquiry.getByRole('button', { name: 'Send message', exact: true }).click();
  await expect(enquiry.getByRole('alert')).toContainText('Reconnect');
  await expect(enquiry.getByLabel('Message to owner')).toHaveValue('A draft to send after reconnecting');
  await context.setOffline(false);
  await enquiry.getByRole('button', { name: 'Close adoption enquiry', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Meet Olive', exact: true })).toBeVisible();
});
