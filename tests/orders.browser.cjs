const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
async function run() {
  const origin = process.env.ORDER_TEST_ORIGIN;
  const browser = await chromium.launch({
    executablePath:
      process.env.EDGE_BINARY || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    headless: true,
  });
  const errors = [];
  let page;
  let admin;
  try {
    const context = await browser.newContext({ viewport: { width: 1365, height: 1000 } });
    await context.addCookies([
      {
        name: 'ab-session',
        value: process.env.ORDER_TEST_COOKIE.split('=')[1],
        url: origin,
        httpOnly: true,
        sameSite: 'Lax',
      },
    ]);
    page = await context.newPage();
    page.setDefaultTimeout(90000);
    page.setDefaultNavigationTimeout(120000);
    page.on('pageerror', (error) => errors.push(error.message));
    console.log('Browser: opening checkout.');
    await page.goto(origin + '/checkout', { waitUntil: 'domcontentloaded' });
    await page
      .getByRole('button', { name: 'Home · Lahore', exact: true })
      .first()
      .click({ timeout: 90000 });
    await page.getByLabel('Street address', { exact: true }).fill('House 22 Browser Road');
    assert.equal(
      await page.getByLabel('Full name', { exact: true }).inputValue(),
      'Checkout buyer',
    );
    await page.getByRole('radio', { name: /Express/ }).check();
    await page.getByRole('checkbox', { name: /I have checked my order/ }).check();
    await page.getByRole('button', { name: /Place order/ }).click();
    await page.waitForURL('**/checkout/success?order=*', { timeout: 90000 });
    const id = new URL(page.url()).searchParams.get('order');
    console.log('Browser: COD order created.');
    await page.getByText('Order saved.', { exact: true }).waitFor();
    await page.goto(origin + '/account/orders/' + id, { waitUntil: 'domcontentloaded' });
    await page.getByText('House 22 Browser Road', { exact: false }).waitFor({ timeout: 90000 });
    assert.ok((await page.locator('body').innerText()).includes('Cash on delivery'));
    await page.setViewportSize({ width: 390, height: 844 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth + 2,
    );
    assert.equal(overflow, false, 'Order detail should fit a mobile viewport.');
    if (process.env.ORDER_SCREENSHOT_DIR)
      await page.screenshot({
        path: path.join(process.env.ORDER_SCREENSHOT_DIR, 'order-detail-mobile.png'),
        fullPage: true,
      });
    console.log('Browser: user receipt and mobile layout passed.');
    const adminContext = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    await adminContext.addCookies([
      {
        name: 'ab-session',
        value: process.env.ORDER_TEST_ADMIN_COOKIE.split('=')[1],
        url: origin,
        httpOnly: true,
        sameSite: 'Lax',
      },
    ]);
    admin = await adminContext.newPage();
    admin.setDefaultTimeout(90000);
    admin.setDefaultNavigationTimeout(120000);
    admin.on('pageerror', (error) => errors.push(error.message));
    await admin.goto(origin + '/admin/orders/' + id, { waitUntil: 'domcontentloaded' });
    await admin
      .getByRole('button', { name: 'Edit tracking', exact: true })
      .click({ timeout: 90000 });
    await admin.getByLabel('Courier', { exact: true }).fill('Browser courier');
    await admin.getByLabel('Tracking reference', { exact: true }).fill('BROWSER-42');
    await admin.getByRole('button', { name: 'Save tracking', exact: true }).click();
    await admin.getByText('BROWSER-42', { exact: true }).waitFor();
    await admin.getByRole('button', { name: 'Update status', exact: true }).click();
    await admin.getByLabel('Next status', { exact: true }).selectOption('Confirmed');
    await admin.getByRole('button', { name: 'Save status', exact: true }).click();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.getByText('Confirmed', { exact: true }).first().waitFor({ timeout: 90000 });

    assert.deepEqual(errors, [], 'No browser runtime errors during checkout/order management.');
    console.log(
      'PASS browser: saved address population/edit, Express/COD checkout, real user receipt, mobile layout, admin tracking/status and fresh user status.',
    );
  } catch (error) {
    console.error('Browser diagnostics', { userUrl: page?.url(), adminUrl: admin?.url(), errors });
    if (admin)
      console.error(
        (
          await admin
            .locator('body')
            .innerText()
            .catch(() => '')
        ).slice(0, 1800),
      );
    throw error;
  } finally {
    await browser.close();
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
