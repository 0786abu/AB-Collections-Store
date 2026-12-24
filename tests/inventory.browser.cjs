const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
async function run() {
  const origin = process.env.STOCK_TEST_ORIGIN;
  const browser = await chromium.launch({
    executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    headless: true,
  });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1050 } });
    await context.setExtraHTTPHeaders({ cookie: process.env.STOCK_ADMIN_COOKIE });
    for (const route of [
      '/api/auth/session',
      '/api/admin/products',
      '/api/admin/catalog',
      '/api/admin/coupons',
      '/api/admin/orders',
      '/api/admin/customers',
      '/api/admin/inventory',
    ])
      assert.equal((await context.request.get(origin + route)).status(), 200);
    const page = await context.newPage();
    page.setDefaultTimeout(60000);
    page.setDefaultNavigationTimeout(120000);
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.route('**/api/admin/inventory', async (route) => {
      if (route.request().method() === 'POST')
        await new Promise((resolve) => setTimeout(resolve, 350));
      await route.continue();
    });
    await page.goto(origin + '/admin/inventory', { waitUntil: 'domcontentloaded' });
    const history = page
      .getByRole('heading', { name: 'Stock adjustment history', exact: true })
      .locator('..')
      .locator('..');
    await history.getByText('Showing 1–10 of 15', { exact: true }).waitFor();
    await page
      .locator('tbody tr')
      .filter({ hasText: process.env.STOCK_PRODUCT_NAME })
      .getByRole('button', { name: 'Adjust', exact: true })
      .click();
    const form = page.locator('#stock-adjustment');
    await form.getByLabel('Adjustment type').selectOption('Restock');
    await form.getByLabel('Quantity').fill('4');
    await form.getByLabel('Note (optional)').fill('Browser delivery note');
    const save = form.getByRole('button', { name: 'Save adjustment', exact: true });
    await save.click();
    await page.waitForFunction(() =>
      document.querySelector('#stock-adjustment button:disabled .animate-spin'),
    );
    await history.getByText('Browser delivery note', { exact: true }).waitFor();
    await history.getByText('Showing 1–10 of 16', { exact: true }).waitFor();
    await page.waitForFunction(() =>
      document.querySelector('#stock-adjustment button[type="submit"]:not(:disabled)'),
    );
    assert.equal(await save.isEnabled(), true);
    const before = Number(process.env.STOCK_BEFORE);
    assert.match(
      await history.locator('article').first().innerText(),
      new RegExp(`${before} → ${before + 4} units`),
    );
    assert.equal(
      await form.getByText('Before', { exact: true }).locator('..').locator('b').innerText(),
      String(before + 4),
    );
    await history.getByRole('button', { name: 'Next page', exact: true }).click();
    await history.getByText('Showing 11–16 of 16', { exact: true }).waitFor();
    await history
      .getByRole('status', { name: 'Loading stock history' })
      .waitFor({ state: 'hidden' });
    assert.equal(await history.locator('article').count(), 6);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await history.getByText('Browser delivery note', { exact: true }).waitFor();
    await history.getByText('Showing 1–10 of 16', { exact: true }).waitFor();
    const output = process.env.STOCK_SCREENSHOT_DIR;
    if (output)
      await page.screenshot({ path: path.join(output, 'inventory-desktop.png'), fullPage: true });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForFunction(() => document.documentElement.scrollWidth <= innerWidth + 2);
    if (output)
      await page.screenshot({ path: path.join(output, 'inventory-mobile.png'), fullPage: true });
    assert.deepEqual(errors, []);
    console.log(
      'PASS inventory browser: save/loading, exact stock, persisted history, pagination, mobile layout and no runtime errors.',
    );
  } finally {
    await browser.close();
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
