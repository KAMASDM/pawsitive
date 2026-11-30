const { test, expect } = require('@playwright/test');

test.use({ reducedMotion: 'reduce', serviceWorkers: 'block' });
test.beforeEach(async ({ page, context, request }) => {
  page.on('pageerror', error => console.error('Resource flow error:', error.message));
  await context.route('**/*', route => ['127.0.0.1', 'localhost'].includes(new URL(route.request().url()).hostname) ? route.continue() : route.abort());
  await page.addInitScript(() => {
    window.placeSearches = [];
    window.detailRequests = 0;
    window.mapCenters = [];
    window.searchGeometry = false;
    window.searchDelay = 0;
    window.searchStatus = 'OK';
    window.google = { maps: {
      version: 'test',
      places: {
        PlacesServiceStatus: { OK: 'OK' },
        PlacesService: class {
          textSearch(query, callback) {
            window.placeSearches.push(query);
            const status = window.searchStatus;
            if (status === 'HANG') return;
            setTimeout(() => callback(status === 'OK' ? [{ place_id: query.query, name: query.query, formatted_address: 'Local test address', geometry: window.searchGeometry ? { location: { lat: () => 18.52, lng: () => 73.85 } } : null, rating: 4.8, opening_hours: { open_now: true } }] : [], status), window.searchDelay);
          }
          getDetails(query, callback) {
            window.detailRequests++;
            setTimeout(() => callback({ name: query.placeId, formatted_address: 'Local test address', opening_hours: { isOpen: () => false, open_now: true } }, 'OK'), 10);
          }
        },
      },
      Map: class { constructor(div, options) { this.div = div; window.mapCenters.push(options.center); } setOptions() {} setCenter() {} setZoom() {} getDiv() { return this.div; } },
      LatLngBounds: class { extend() {} },
      Marker: class { addListener() {} setMap() {} setPosition() {} setIcon() {} },
      event: { addListener: () => ({}), removeListener() {}, clearInstanceListeners() {} },
    } };
  });
  const email = `resources-${Date.now()}-${Math.random()}@example.test`, password = 'local-emulator-password';
  const account = await (await request.post('http://127.0.0.1:9098/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key', { data: { email, password, returnSecureToken: true } })).json();
  await request.post('http://127.0.0.1:9098/identitytoolkit.googleapis.com/v1/accounts:update?key=demo-key', { headers: { Authorization: 'Bearer owner' }, data: { localId: account.localId, emailVerified: true } });
  await request.put(`http://127.0.0.1:9015/users/${account.localId}.json?ns=demo-pawppy-default-rtdb&access_token=owner`, { data: { displayName: 'Local parent', email, timeZone: 'Asia/Kolkata' } });
  await page.goto('/login'); await expect(page.locator('.app-frame')).toBeAttached(); await expect(page.locator('[data-launch-splash]')).toHaveCount(0);
  await page.getByLabel('Email Address').fill(email); await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();
  await expect(page).toHaveURL(/today/);
});

async function searchPune(page) {
  await page.goto('/resource'); await expect(page.locator('.app-frame')).toBeAttached(); await expect(page.locator('[data-launch-splash]')).toHaveCount(0);
  await page.getByLabel('City or area').fill('Pune');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'veterinary clinics in Pune' })).toBeVisible();
}

test('changing category searches again and ignores older in-flight results', async ({ page }) => {
  await searchPune(page);
  await page.evaluate(() => { window.searchDelay = 1200; });
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect.poll(() => page.evaluate(() => window.placeSearches.length)).toBe(2);
  await page.evaluate(() => { window.searchDelay = 0; });
  await page.getByRole('button', { name: 'Grooming', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'pet grooming in Pune' })).toBeVisible();
  await page.waitForTimeout(1300); // The older provider callback must not replace this result.
  await expect(page.getByRole('heading', { name: 'veterinary clinics in Pune' })).toHaveCount(0);
});

test('place details preserve closed status and back restores search and filters', async ({ page }) => {
  await searchPune(page);
  await page.getByRole('combobox').selectOption('rating');
  await page.getByLabel('Open now', { exact: true }).check();
  await page.getByRole('button', { name: 'View place', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'veterinary clinics in Pune' })).toBeVisible();
  await expect(page.getByText('🔴 Closed', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => window.detailRequests)).toBe(1);
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(page.getByLabel('City or area')).toHaveValue('Pune');
  await expect(page.getByRole('heading', { name: 'veterinary clinics in Pune' })).toBeVisible();
  await expect(page.getByRole('combobox')).toHaveValue('rating');
  await expect(page.getByLabel('Open now', { exact: true })).toBeChecked();
});

test('search failures can retry and offline search recovers without losing input', async ({ page, context }) => {
  await page.goto('/resource'); await expect(page.locator('.app-frame')).toBeAttached(); await expect(page.locator('[data-launch-splash]')).toHaveCount(0);
  await page.getByLabel('City or area').fill('Pune');
  await page.evaluate(() => { window.searchStatus = 'REQUEST_DENIED'; });
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('unavailable');
  await page.evaluate(() => { window.searchStatus = 'OK'; });
  await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'veterinary clinics in Pune' })).toBeVisible();
  await context.setOffline(true);
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page.locator('.feature-retry')).toContainText('Reconnect');
  await expect(page.getByLabel('City or area')).toHaveValue('Pune');
  await context.setOffline(false);
  await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'veterinary clinics in Pune' })).toBeVisible();
});

test('both feature search entry points find resources and grooming', async ({ page }) => {
  await page.getByRole('button', { name: 'Search Pawppy', exact: true }).click();
  await page.getByLabel('Search pets and features').fill('resources');
  await page.getByRole('button', { name: /Places & services/ }).click();
  await expect(page).toHaveURL(/\/resource$/);
  await page.goto('/discover'); await expect(page.locator('.app-frame')).toBeAttached(); await expect(page.locator('[data-launch-splash]')).toHaveCount(0);
  await page.getByLabel('Search Pawppy features').fill('resources');
  await expect(page.getByRole('link', { name: /Places & services/ })).toBeVisible();
  await page.getByLabel('Search Pawppy features').fill('grooming');
  await expect(page.getByRole('link', { name: /Places & services/ })).toBeVisible();
});


test('saved places survive reload and open their current details', async ({ page }) => {
  await searchPune(page);
  await page.getByRole('button', { name: 'View place', exact: true }).click();
  await page.getByRole('button', { name: 'Save place', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Remove saved place', exact: true })).toBeVisible();
  await page.goto('/saved'); await expect(page.locator('.app-frame')).toBeAttached(); await expect(page.locator('[data-launch-splash]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Places & services', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'veterinary clinics in Pune' })).toBeVisible();
  await page.reload(); await expect(page.locator('.app-frame')).toBeAttached(); await expect(page.locator('[data-launch-splash]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Places & services', exact: true }).click();
  await page.getByRole('link', { name: 'View current details', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Remove saved place', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Remove saved place', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Save place', exact: true })).toBeVisible();
});

test('PWA service shortcuts select the requested category and keep later changes on reload', async ({ page }) => {
  await page.goto('/resource?service=grooming'); await expect(page.locator('.app-frame')).toBeAttached(); await expect(page.locator('[data-launch-splash]')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Grooming', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Boarding', exact: true }).click();
  await page.reload(); await expect(page.locator('.app-frame')).toBeAttached(); await expect(page.locator('[data-launch-splash]')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Boarding', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('a delayed map remains usable after its former loading deadline', async ({ page }) => {
  await page.goto('/discover'); await expect(page.locator('.app-frame')).toBeAttached(); await expect(page.locator('[data-launch-splash]')).toHaveCount(0);
  await page.evaluate(() => {
    const google = window.google;
    delete window.google;
    setTimeout(() => { window.google = google; }, 750);
    navigator.geolocation.getCurrentPosition = (_success, failure) => failure({ code: 1 });
  });
  await page.getByRole('link', { name: /Pet-friendly places/ }).click();
  await expect(page.getByRole('button', { name: 'All Places (0)', exact: true })).toBeVisible();
  await page.waitForTimeout(10500); // Reproduces the old timer turning a ready map into an error.
  await expect(page.getByRole('button', { name: 'All Places (0)', exact: true })).toBeVisible();
});


test('restored map view waits for Maps before creating markers', async ({ page }) => {
  await page.goto('/resource'); await expect(page.locator('.app-frame')).toBeAttached(); await expect(page.locator('[data-launch-splash]')).toHaveCount(0);
  await page.evaluate(() => { window.searchGeometry = true; });
  await page.getByLabel('City or area').fill('Pune');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'veterinary clinics in Pune' })).toBeVisible();
  await page.getByRole('button', { name: 'Map', exact: true }).click();
  await expect.poll(() => page.evaluate(() => window.mapCenters.length)).toBeGreaterThanOrEqual(1);
  await page.getByRole('button', { name: 'View place', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Back', exact: true })).toBeVisible();
  const previousMaps = await page.evaluate(() => {
    const google = window.google;
    const count = window.mapCenters.length;
    delete window.google;
    setTimeout(() => { window.google = google; }, 750);
    return count;
  });
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Map of service search results' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.mapCenters.length)).toBeGreaterThan(previousMaps);
  expect(await page.evaluate(() => window.mapCenters.at(-1))).toEqual({ lat: 18.52, lng: 73.85 });
});

test('location-based services render two balanced square cards per row on phone and desktop', async ({ page }) => {
  await page.goto('/resource?service=walker'); await expect(page.locator('.app-frame')).toBeAttached(); await expect(page.locator('[data-launch-splash]')).toHaveCount(0);
  await page.evaluate(() => {
    navigator.geolocation.getCurrentPosition = done => done({ coords: { latitude: 18.52, longitude: 73.85 } });
    window.google.maps.places.PlacesService.prototype.textSearch = function (query, done) {
      window.placeSearches.push(query);
      done([1,2,3].map(index => ({ place_id: `walker-${index}`, name: `Neighbourhood pet walking and care service ${index}`, formatted_address: 'A complete local address, with room for the neighbourhood and city', rating: 4.7, user_ratings_total: 23, opening_hours: { open_now: true }, photos: [{ getUrl: () => '/src/assets/landing/pawppy-companions-720.webp' }] })), 'OK');
    };
  });
  await page.getByRole('button', { name: 'Use my location', exact: true }).click();
  await expect(page.locator('.service-result-card')).toHaveCount(3);
  for (const width of [320,390,768,1280]) {
    await page.setViewportSize({ width, height: 900 });
    // WebKit applies responsive grid row sizing on the following rendering frame.
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const cards = await page.locator('.service-result-card').evaluateAll(cards => cards.map(card => { const rect = card.getBoundingClientRect(); return { x: rect.x, y: rect.y, width: rect.width, height: rect.height, bottom: rect.bottom }; }));
    const listWidth = await page.locator('.service-results').evaluate(element => element.getBoundingClientRect().width);
    expect(cards[0].width).toBeGreaterThanOrEqual(125);
    for (const card of cards) expect(Math.abs(card.width - card.height), JSON.stringify({ viewport: width, card, listWidth })).toBeLessThanOrEqual(1);
    expect(cards[0].width).toBeLessThan(listWidth / 2);
    expect(cards[1].width).toBeCloseTo(cards[0].width, 0);
    expect(cards[1].y).toBe(cards[0].y);
    expect(cards[1].x).toBeGreaterThan(cards[0].x + cards[0].width);
    expect(cards[2].x).toBe(cards[0].x);
    expect(cards[2].y, JSON.stringify({width,cards})).toBeGreaterThanOrEqual(cards[0].bottom);
    for (const element of await page.locator('.service-result-card').all()) {
      expect(await element.evaluate(card => card.scrollWidth <= card.clientWidth)).toBe(true);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if ([390,1280].includes(width)) await page.locator('.service-results').screenshot({ path: `test-results/service-results-${width}.png` });
  }
});
