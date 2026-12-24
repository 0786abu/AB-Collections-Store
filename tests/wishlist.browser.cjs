const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
async function run() {
  const origin = process.env.WISHLIST_TEST_ORIGIN;
  const browser = await chromium.launch({
    executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    headless: true,
  });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1050 } });
    if (process.env.WISHLIST_USER_COOKIE.startsWith('__Host-')) {
      await context.setExtraHTTPHeaders({ cookie: process.env.WISHLIST_USER_COOKIE });
    } else {
      await context.addCookies([
        {
          name: 'ab-session',
          value: process.env.WISHLIST_USER_COOKIE.split('=')[1],
          url: origin,
          httpOnly: true,
          sameSite: 'Lax',
        },
      ]);
    }
    for (const route of [
      '/api/auth/session',
      '/api/addresses',
      '/api/orders',
      '/api/cart',
      '/api/wishlist?idsOnly=1',
      '/product/' + process.env.WISHLIST_TEST_SLUG,
    ]) {
      assert.equal((await context.request.get(origin + route)).status(), 200);
    }
    const page = await context.newPage();
    page.setDefaultTimeout(60000);
    page.setDefaultNavigationTimeout(120000);
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.route('**/api/wishlist', async (route) => {
      if (['POST', 'DELETE'].includes(route.request().method()))
        await new Promise((resolve) => setTimeout(resolve, 350));
      await route.continue();
    });
    await page.goto(origin + '/product/' + process.env.WISHLIST_TEST_SLUG, {
      waitUntil: 'domcontentloaded',
    });
    const saved = page.getByRole('button', { name: 'Saved to wishlist', exact: true });
    await saved.waitFor();
    await saved.click();
    const add = page.getByRole('button', { name: 'Add to wishlist', exact: true });
    await add.waitFor();
    await add.click();
    await page.waitForFunction(() =>
      [...document.querySelectorAll('button')].some(
        (button) =>
          button.textContent.includes('Add to wishlist') &&
          button.disabled &&
          button.getAttribute('aria-busy') === 'true',
      ),
    );
    await page.getByRole('button', { name: 'Saved to wishlist', exact: true }).waitFor();
    console.log('Wishlist browser: detail save/remove and pending state passed');
    await page.goto(origin + '/wishlist', { waitUntil: 'domcontentloaded' });
    await page.getByText('Showing 1–12 of 14', { exact: true }).waitFor();
    await page
      .getByRole('status', { name: 'Loading wishlist', exact: true })
      .waitFor({ state: 'hidden' });
    const cards = page.locator('.product-grid > article');
    assert.equal(await cards.count(), 12);
    await page.getByRole('button', { name: 'Next wishlist page', exact: true }).click();
    await page.getByText('Showing 13–14 of 14', { exact: true }).waitFor();
    await page
      .getByRole('status', { name: 'Loading wishlist', exact: true })
      .waitFor({ state: 'hidden' });
    assert.equal(await cards.count(), 2);
    await page.getByRole('button', { name: 'Previous wishlist page', exact: true }).click();
    await page.getByText('Showing 1–12 of 14', { exact: true }).waitFor();
    await page
      .getByRole('status', { name: 'Loading wishlist', exact: true })
      .waitFor({ state: 'hidden' });
    const hearts = page.getByRole('button', { name: /^Remove .* from wishlist$/ });
    await hearts.nth(0).click();
    assert.equal(await hearts.nth(0).isDisabled(), true);
    assert.equal(await hearts.nth(1).isDisabled(), false);
    await page.getByText('Showing 1–12 of 13', { exact: true }).waitFor();
    await page.getByText('13 saved products', { exact: true }).waitFor();
    await cards.nth(11).waitFor();
    assert.equal(await cards.count(), 12);
    console.log('Wishlist browser: 12-item pagination and per-card loading passed');
    await page.getByRole('button', { name: /^Protection$/ }).click();
    await page.getByText('Showing 1–4 of 4', { exact: true }).waitFor();
    await page
      .getByRole('status', { name: 'Loading wishlist', exact: true })
      .waitFor({ state: 'hidden' });
    assert.equal(await cards.count(), 4);
    await page.getByRole('button', { name: /^All saved/ }).click();
    await page.getByText('Showing 1–12 of 13', { exact: true }).waitFor();
    await page.getByLabel('Sort saved products').selectOption('price');
    await page
      .getByRole('status', { name: 'Loading wishlist', exact: true })
      .waitFor({ state: 'hidden' });
    if (process.env.WISHLIST_SCREENSHOT_DIR)
      await page.screenshot({
        path: path.join(process.env.WISHLIST_SCREENSHOT_DIR, 'wishlist-desktop.png'),
        fullPage: true,
      });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.getByText('13 saved products', { exact: true }).waitFor();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByText('Showing 1–12 of 13', { exact: true }).waitFor();
    await page.waitForFunction(() => document.documentElement.scrollWidth <= innerWidth + 2, null, {
      timeout: 5000,
    });
    if (process.env.WISHLIST_SCREENSHOT_DIR)
      await page.screenshot({
        path: path.join(process.env.WISHLIST_SCREENSHOT_DIR, 'wishlist-mobile.png'),
        fullPage: true,
      });
    assert.deepEqual(errors, []);
    console.log(
      'PASS wishlist browser: database persistence, detail actions, per-product loading, pagination, filters, sorting, reload and mobile width.',
    );
  } catch (error) {
    for (const context of browser.contexts())
      for (const page of context.pages())
        console.error(
          'Wishlist browser diagnostics',
          await page
            .evaluate(() => ({
              visibility: document.visibilityState,
              state: document.readyState,
              calls: performance
                .getEntriesByType('resource')
                .filter((entry) => entry.name.includes('/api/'))
                .map((entry) => entry.name.replace(location.origin, '')),
            }))
            .catch(() => ({})),
        );
    if (process.env.WISHLIST_SCREENSHOT_DIR)
      for (const context of browser.contexts())
        for (const page of context.pages())
          await page
            .screenshot({
              path: path.join(process.env.WISHLIST_SCREENSHOT_DIR, 'wishlist-browser-failure.png'),
              fullPage: true,
            })
            .catch(() => {});
    throw error;
  } finally {
    await browser.close();
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
