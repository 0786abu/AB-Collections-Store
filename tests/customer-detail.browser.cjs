const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
async function run() {
  const origin = process.env.CUSTOMER_TEST_ORIGIN;
  const browser = await chromium.launch({
    executablePath:
      process.env.EDGE_BINARY || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    headless: true,
  });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1050 } });
    await context.addCookies([
      {
        name: 'ab-session',
        value: process.env.CUSTOMER_TEST_COOKIE.split('=')[1],
        url: origin,
        httpOnly: true,
        sameSite: 'Lax',
      },
    ]);
    for (const url of [
      '/api/auth/session',
      '/api/admin/products',
      '/api/admin/catalog',
      '/api/admin/coupons',
      '/api/admin/orders',
    ])
      assert.equal((await context.request.get(origin + url)).status(), 200);
    const page = await context.newPage();
    page.setDefaultTimeout(90000);
    page.setDefaultNavigationTimeout(120000);
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(origin + '/admin/customers', { waitUntil: 'domcontentloaded' });
    await page.getByRole('link', { name: /Disposable customer/ }).click();
    await page.waitForURL('**/admin/customers/' + process.env.CUSTOMER_TEST_ID);
    await page.getByRole('heading', { name: 'Disposable customer', exact: true }).waitFor();
    await page.getByText('No photo added', { exact: true }).waitFor();
    await page.getByText('Not added', { exact: true }).waitFor();
    await page.getByRole('heading', { name: 'Order history', exact: true }).waitFor();
    await page.getByText('Showing 1–10 of 12', { exact: true }).waitFor();
    assert.equal(
      await page.getByRole('table', { name: 'Customer order history' }).locator('tbody tr').count(),
      10,
    );
    await page.getByRole('button', { name: 'Next page', exact: true }).click();
    await page.getByText('Showing 11–12 of 12', { exact: true }).waitFor();
    await page.getByText('Loading orders…', { exact: true }).waitFor({ state: 'hidden' });
    assert.equal(
      await page.getByRole('table', { name: 'Customer order history' }).locator('tbody tr').count(),
      2,
    );
    if (process.env.CUSTOMER_SCREENSHOT_DIR)
      await page.screenshot({
        path: path.join(process.env.CUSTOMER_SCREENSHOT_DIR, 'customer-detail-desktop.png'),
        fullPage: true,
      });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.getByRole('heading', { name: 'Disposable customer', exact: true }).waitFor();
    await page.setViewportSize({ width: 390, height: 844 });
    await page
      .waitForFunction(() => document.documentElement.scrollWidth <= innerWidth + 2, null, {
        timeout: 3000,
      })
      .catch(() => {});
    if (process.env.CUSTOMER_SCREENSHOT_DIR)
      await page.screenshot({
        path: path.join(process.env.CUSTOMER_SCREENSHOT_DIR, 'customer-detail-mobile.png'),
        fullPage: true,
      });
    if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2))
      console.error(
        'Overflow diagnostics',
        await page.evaluate(() =>
          [...document.querySelectorAll('body *')]
            .map((element) => ({
              tag: element.tagName,
              className: element.className,
              right: element.getBoundingClientRect().right,
              width: element.getBoundingClientRect().width,
            }))
            .filter((entry) => entry.right > innerWidth + 2 && entry.width > 0)
            .slice(0, 16),
        ),
      );

    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2),
      false,
    );
    if (process.env.CUSTOMER_SCREENSHOT_DIR)
      await page.screenshot({
        path: path.join(process.env.CUSTOMER_SCREENSHOT_DIR, 'customer-detail-mobile.png'),
        fullPage: true,
      });
    await page.getByRole('link', { name: /Back to customers/ }).click();
    await page.waitForURL('**/admin/customers');
    assert.equal(await page.locator('#customer-profile').count(), 0);
    assert.deepEqual(errors, []);
    console.log(
      'PASS customer detail browser: list navigation, direct reload, profile fallbacks, complete paginated order history, mobile width and removed details sidebar.',
    );
  } finally {
    await browser.close();
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
