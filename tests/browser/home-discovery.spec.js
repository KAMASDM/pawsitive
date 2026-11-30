const { test, expect } = require('@playwright/test');
let uid;
const password = 'local-emulator-password';
const callable = (route, result) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ result }) });
async function chooseArea(page, city) {
  const input = page.getByLabel('City or area', { exact: true });
  if (!await input.isVisible()) await page.getByRole('button', { name: 'Choose area', exact: true }).click();
  await input.fill(city);
}
test.use({ reducedMotion: 'reduce', serviceWorkers: 'block' });
test.beforeEach(async ({ page, context, request }) => {
  await context.route('**/*', route => ['127.0.0.1', 'localhost'].includes(new URL(route.request().url()).hostname) ? route.continue() : route.abort());
  await page.route('**/listPublicPets', route => callable(route, { pets: { neighbour: {
    olive: { name: 'Olive', type: 'Cat', breed: 'Indie', slug: 'olive', image: '/src/assets/landing/pawppy-companions-720.webp', location: { latitude: 18.52, longitude: 73.85 }, privacy: { isPrivate: false } },
    far: { name: 'Faraway', type: 'Dog', location: { latitude: 28.61, longitude: 77.21 }, privacy: { isPrivate: false } },
    unlocated: { name: 'No location', type: 'Cat', privacy: { isPrivate: false } },
    private: { name: 'Private pet', privacy: { isPrivate: true } },
  } }, nextCursor: null }));
  await page.addInitScript(() => {
    window.searchStatus = 'OK'; window.placeSearches = [];
    window.google = { maps: { version: 'test', Map: class {},
      Geocoder: class { geocode(query, done) { done(query.address === 'Unknown' ? [] : [{ geometry: { location: { lat: () => 18.52, lng: () => 73.85 } } }], 'OK'); } },
      places: { PlacesService: class { textSearch(query, done) {
        window.placeSearches.push(query);
        done(window.searchStatus === 'OK' ? [{ place_id: query.query, name: query.query, formatted_address: 'Local fixture address', rating: 4.8, user_ratings_total: 12, opening_hours: { open_now: true }, geometry: { location: { lat: () => 18.52, lng: () => 73.85 } } }] : [], window.searchStatus);
      } } },
    } };
  });
  const email = `discovery-${Date.now()}-${Math.random()}@example.test`;
  const account = await (await request.post('http://127.0.0.1:9098/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key', { data: { email, password, returnSecureToken: true } })).json();
  uid = account.localId;
  await request.post('http://127.0.0.1:9098/identitytoolkit.googleapis.com/v1/accounts:update?key=demo-key', { headers: { Authorization: 'Bearer owner' }, data: { localId: account.localId, emailVerified: true } });
  await request.put(`http://127.0.0.1:9015/users/${account.localId}.json?ns=demo-pawppy-default-rtdb&access_token=owner`, { data: { displayName: 'Sam', email, timeZone: 'Asia/Kolkata' } });
  await page.goto('/login');
  await expect(page.locator('[data-launch-splash]')).toHaveCount(0);
  await page.getByLabel('Email Address').fill(email); await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();
  await expect(page).toHaveURL(/today/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('A good day,');
  await expect(page.getByRole('link', { name: /Olive/ })).toBeVisible();
});

test('home explains Pawppy and exposes discovery before pet setup and care', async ({ page }) => {
  await expect(page.getByRole('heading', { level: 1 })).toContainText('A good day,');
  await expect(page.getByRole('heading', { name: 'What do they need today?' })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('.service-results')).toHaveCount(0);
  await expect(page.getByRole('link', { name: /Olive/ })).toHaveAttribute('href', '/pet/olive');
  await expect(page.getByRole('link', { name: /Private pet/ })).toHaveCount(0);
  const positions = await page.evaluate(() => ['.discovery-search-panel', '.today-onboarding', '.home-feature-sections'].map(selector => document.querySelector(selector).getBoundingClientRect().top));
  expect(positions[0]).toBeLessThan(positions[1]); expect(positions[1]).toBeLessThan(positions[2]);
  await expect(page.getByRole('navigation', { name: 'Your circle of care' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: /Your circle of care/ })).toHaveAttribute('href', '/family');
});

test('city search finds real provider results and only nearby location-sharing pets', async ({ page }) => {
  await chooseArea(page, 'Pune');
  await page.getByRole('dialog').getByRole('button', { name: 'Find nearby', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'dog walkers in Pune', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'veterinary hospitals in Pune', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: /Olive/ })).toContainText('About 0.0 km');
  await expect(page.getByRole('link', { name: /Faraway|No location|Private pet/ })).toHaveCount(0);
  await expect(page.locator('.discovery-peach').getByRole('link', { name: 'View all' })).toHaveAttribute('href', '/resource?service=walker&city=Pune');
  await page.locator('.discovery-peach').getByRole('link', { name: 'View all' }).click();
  await expect(page).toHaveURL(/resource\?service=walker/);
  await expect(page.getByRole('heading', { name: 'Places & services', exact: true })).toBeVisible();
  await expect(page.getByLabel('City or area')).toHaveValue('Pune');
  await expect(page.getByRole('button', { name: 'Pet walkers', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('service keywords select the matching section and failed requests recover', async ({ page }) => {
  await chooseArea(page, 'Pune');
  await page.getByLabel('Search services in results').fill('vets');
  await page.evaluate(() => { window.searchStatus = 'REQUEST_DENIED'; });
  await page.getByRole('dialog').getByRole('button', { name: 'Find nearby', exact: true }).click();
  await expect(page.getByRole('dialog').getByRole('button', { name: 'Pet hospitals', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('heading', { name: 'These listings couldn’t load' })).toBeVisible();
  await page.evaluate(() => { window.searchStatus = 'OK'; });
  await page.getByRole('dialog').getByRole('button', { name: 'Find nearby', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'veterinary hospitals in Pune', exact: true })).toBeVisible();
  expect(await page.evaluate(() => window.placeSearches.some(search => search.query.includes('vets veterinary')))).toBe(false);
});

test('location denial keeps city search usable; empty areas never invent listings', async ({ page }) => {
  await page.evaluate(() => { navigator.geolocation.getCurrentPosition = (_, fail) => fail({ code: 1 }); });
  await page.getByRole('button', { name: 'Use my location', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('search by city');
  await chooseArea(page, 'Unknown');
  await page.getByRole('dialog').getByRole('button', { name: 'Find nearby', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('couldn’t find that area');
  await chooseArea(page, 'Pune');
  await page.evaluate(() => { window.searchStatus = 'ZERO_RESULTS'; });
  await page.getByRole('dialog').getByRole('button', { name: 'Find nearby', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'No listings found in this search' })).toHaveCount(3);
});

test('home and discovery fit small phones and desktop with the same navigation', async ({ page }) => {
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.screenshot({ path: `test-results/discovery-home-${width}.png`, fullPage: width === 390 });
  }
  await page.goto('/discover');
  await expect(page.getByRole('heading', { name: 'Discover their world' })).toBeVisible();
  await page.getByLabel('Search Pawppy features').fill('resources');
  await expect(page.getByRole('link', { name: /Places & services/ })).toBeVisible();
});


test('saved city starts discovery and location searches can be repeated without a city', async ({ page, request }) => {
  await request.patch(`http://127.0.0.1:9015/users/${uid}.json?ns=demo-pawppy-default-rtdb&access_token=owner`, { data: { city: 'Pune' } });
  await expect(page.getByRole('heading', { name: 'dog walkers in Pune', exact: true })).toBeVisible();
  await page.evaluate(() => { navigator.geolocation.getCurrentPosition = done => done({ coords: { latitude: 18.52, longitude: 73.85 } }); });
  await page.getByRole('dialog').getByRole('button', { name: 'Use my location', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'dog walkers', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Change area', exact: true }).click();
  await expect(page.getByLabel('City or area', { exact: true })).toHaveValue('');
  await page.getByRole('dialog').getByRole('button', { name: 'Find nearby', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'dog walkers', exact: true })).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('opening a provider and returning preserves the home search', async ({ page }) => {
  await chooseArea(page, 'Pune');
  await page.getByRole('dialog').getByRole('button', { name: 'Find nearby', exact: true }).click();
  await page.getByRole('button', { name: /dog walkers in Pune/ }).click();
  await expect(page).toHaveURL(/resources\//);
  await page.goBack();
  await expect(page.getByLabel('City or area', { exact: true })).toHaveValue('Pune');
  await expect(page.getByRole('heading', { name: 'dog walkers in Pune', exact: true })).toBeVisible();
});


test('view all pet profiles keeps the selected neighbourhood', async ({ page }) => {
  await chooseArea(page, 'Pune');
  await page.getByRole('dialog').getByRole('button', { name: 'Find nearby', exact: true }).click();
  await expect(page.getByRole('link', { name: /Olive/ })).toContainText('About 0.0 km');
  await page.locator('#neighbourhood-pets').getByRole('link', { name: 'View all' }).click();
  await expect(page).toHaveURL(/discover\?view=pets/);
  await expect(page.getByRole('button', { name: 'Pet profiles', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('link', { name: /Olive/ })).toContainText('About 0.0 km');
  await expect(page.getByRole('link', { name: /Faraway|No location/ })).toHaveCount(0);
});

test('translucent bottom navigation compacts up-scroll and expands down-scroll without losing destinations', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const nav = page.locator('.app-tabbar');
  await page.evaluate(() => window.scrollTo(0,0));
  await expect(nav).not.toHaveClass(/is-compact/);
  const height = await nav.evaluate(element => element.getBoundingClientRect().height);
  const background = await nav.evaluate(element => getComputedStyle(element).backgroundColor);
  expect(background).toMatch(/^rgba\(/);
  await page.evaluate(() => window.scrollTo(0,650));
  await expect(nav).not.toHaveClass(/is-compact/);
  await page.evaluate(() => window.scrollTo(0,450));
  await expect(nav).toHaveClass(/is-compact/);
  await expect.poll(() => nav.evaluate(element => element.getBoundingClientRect().height)).toBeLessThan(height);
  for (const name of ['Home','Care','Community','Discover','Profile']) {
    await expect(nav.getByRole('link', { name, exact: true })).toBeVisible();
    expect(await nav.getByRole('link', { name, exact: true }).evaluate(element => element.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
  }
  await page.screenshot({ path: 'test-results/navigation-compact.png' });
  await page.evaluate(() => window.scrollTo(0,650));
  await expect(nav).not.toHaveClass(/is-compact/);
  await page.evaluate(() => window.scrollTo(0,0));
  await expect.poll(() => nav.evaluate(element => element.getBoundingClientRect().height)).toBe(height);
  await expect(nav.locator('.tab-label').first()).toHaveCSS('clip-path', 'inset(50%)');
  await expect(nav.locator('.tab-profile-avatar')).toBeVisible();
  await page.screenshot({ path: 'test-results/navigation-expanded.png' });
  await nav.getByRole('link', { name: 'Care', exact: true }).click();
  await expect(page).toHaveURL(/\/care$/);
  await expect(nav).not.toHaveClass(/is-compact/);
});


test('location permission automatically finds services in a dismissible bottom sheet', async ({ page, context }) => {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: 18.52, longitude: 73.85 });
  await page.reload();
  const sheet = page.getByRole('dialog', { name: 'Nearby services' });
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole('heading', { name: 'dog walkers', exact: true })).toBeVisible();
  const geometry = await sheet.boundingBox();
  expect(geometry.y).toBeGreaterThan(40);
  expect(Math.abs(geometry.y + geometry.height - 844)).toBeLessThan(3);
  await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
  const violations = await page.evaluate(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21aa'] } })).violations.map(item => ({ id: item.id, nodes: item.nodes.map(node => node.html) })));
  expect(violations).toEqual([]);
  await page.screenshot({ path: 'test-results/home-location-drawer.png' });
  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Ask Pawppy AI', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'See nearby results' }).click();
  await expect(sheet.getByRole('heading', { name: 'dog walkers', exact: true })).toBeVisible();
  await expect(sheet.locator('.service-results').first()).toHaveCSS('grid-template-columns', /^[0-9.]+px [0-9.]+px$/);
});

test('AI is available across pages and returns to the launching page', async ({ page }) => {
  await page.locator('.app-tabbar').getByRole('link', { name: 'Care', exact: true }).click();
  await page.getByRole('link', { name: 'Ask Pawppy AI', exact: true }).click();
  await expect(page).toHaveURL(/copilot/);
  await expect(page.getByRole('link', { name: 'Ask Pawppy AI', exact: true })).toHaveCount(0);
  await page.getByRole('link', { name: 'Back to where you were' }).click();
  await expect(page).toHaveURL(/care$/);
  await expect(page.getByRole('link', { name: 'Ask Pawppy AI', exact: true })).toBeVisible();
});

test('launch animates the brand and clears without replaying on navigation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.reload();
  const splash = page.locator('[data-launch-splash]');
  await expect(splash).toBeVisible();
  await expect(splash).toContainText('Care');
  await expect(splash).toContainText('Track');
  await expect(splash).toContainText('Communicate');
  await expect(splash.locator('.splash-logo')).toHaveCSS('animation-name', 'splash-logo-in');
  await expect(splash.locator('.splash-words > span').last()).toHaveCSS('opacity', '1');
  await page.screenshot({ path: 'test-results/pawppy-launch.png' });
  await expect(splash).toHaveCount(0);
  await expect(page.locator('.app-frame')).not.toHaveAttribute('inert', '');
  await page.locator('.app-tabbar').getByRole('link', { name: 'Care', exact: true }).click();
  await expect(splash).toHaveCount(0);
});

test('first location request happens automatically and denial is not repeated on Home return', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator.permissions, 'query', { value: async () => ({ state: 'prompt' }) });
    navigator.geolocation.getCurrentPosition = (_, fail) => {
      window.locationRequests = (window.locationRequests || 0) + 1;
      fail({ code: 1 });
    };
    for (const key of Object.keys(sessionStorage)) if (key.startsWith('pawppy:location-attempt:')) sessionStorage.removeItem(key);
  });
  await page.reload();
  await expect.poll(() => page.evaluate(() => window.locationRequests)).toBe(1);
  await expect(page.getByRole('button', { name: 'Search by city' })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.locator('.app-tabbar').getByRole('link', { name: 'Care', exact: true }).click();
  await expect(page).toHaveURL(/care$/);
  await expect(page.getByRole('heading', { name: 'Care', exact: true, level: 1 })).toBeVisible();
  await page.locator('.app-tabbar').getByRole('link', { name: 'Home', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('A good day,');
  expect(await page.evaluate(() => window.locationRequests)).toBe(1);
  await page.getByRole('button', { name: 'Choose area', exact: true }).click();
  await expect(page.getByRole('dialog').getByLabel('City or area', { exact: true })).toBeVisible();
});


test('browsers without the Permissions API reuse a successful location grant', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'permissions', { value: undefined });
    navigator.geolocation.getCurrentPosition = done => {
      window.locationRequests = (window.locationRequests || 0) + 1;
      done({ coords: { latitude: 18.52, longitude: 73.85 } });
    };
    for (const key of Object.keys(sessionStorage)) if (key.startsWith('pawppy:location-attempt:')) sessionStorage.removeItem(key);
  });
  await page.reload();
  await expect(page.getByRole('dialog').getByRole('heading', { name: 'dog walkers', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.locator('.app-tabbar').getByRole('link', { name: 'Care', exact: true }).click();
  await expect(page).toHaveURL(/care$/);
  await expect(page.getByRole('heading', { name: 'Care', exact: true, level: 1 })).toBeVisible();
  await page.locator('.app-tabbar').getByRole('link', { name: 'Home', exact: true }).click();
  await expect.poll(() => page.evaluate(() => window.locationRequests)).toBe(2);
  await expect(page.getByRole('dialog').getByRole('heading', { name: 'dog walkers', exact: true })).toBeVisible();
});
