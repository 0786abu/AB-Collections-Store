const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
async function run() {
  const origin = process.env.REVIEW_TEST_ORIGIN;
  const browser = await chromium.launch({
    executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    headless: true,
  });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    await context.addCookies([
      {
        name: 'ab-session',
        value: process.env.REVIEW_USER_COOKIE.split('=')[1],
        url: origin,
        httpOnly: true,
        sameSite: 'Lax',
      },
    ]);
    const page = await context.newPage();
    page.setDefaultTimeout(90000);
    page.setDefaultNavigationTimeout(120000);
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    let requests = 0;
    page.on('request', (request) => {
      if (request.url().includes('/api/reviews?')) requests++;
    });
    await page.goto(origin + '/product/' + process.env.REVIEW_TEST_SLUG, {
      waitUntil: 'domcontentloaded',
    });
    await page
      .locator('#reviews button')
      .filter({ hasText: 'Write a review' })
      .waitFor({ state: 'attached' });
    console.log('Review browser: session hydrated');
    await page.getByRole('tab', { name: 'Reviews', exact: true }).click();
    const reviews = page.locator('#reviews');
    await reviews.scrollIntoViewIfNeeded();
    await reviews.getByText('Showing 1–6 of 8', { exact: true }).waitFor();
    console.log('Review browser: public list loaded');
    assert.ok(requests > 0);
    await reviews.getByRole('button', { name: 'Write a review', exact: true }).click();
    await page.getByLabel('Review title', { exact: true }).fill('Browser purchase review');
    await page
      .getByLabel('Your review', { exact: true })
      .fill('The product works well and the purchase experience was smooth.');
    await page.getByRole('button', { name: 'Share your review', exact: true }).click();
    await reviews.getByRole('heading', { name: 'Browser purchase review', exact: true }).waitFor();
    await reviews.getByText('Showing 1–6 of 9', { exact: true }).waitFor();
    console.log('Review browser: new review visible');
    assert.equal(await reviews.locator('article').count(), 6);
    await reviews.getByRole('button', { name: 'Next reviews', exact: true }).click();
    await reviews.getByText('Showing 7–9 of 9', { exact: true }).waitFor();
    assert.equal(await reviews.locator('article').count(), 3);
    if (process.env.REVIEW_SCREENSHOT_DIR)
      await reviews.screenshot({
        path: path.join(process.env.REVIEW_SCREENSHOT_DIR, 'public-product-reviews.png'),
      });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForFunction(() => document.documentElement.scrollWidth <= innerWidth + 2);
    assert.equal(await reviews.locator('article').count(), 3);
    const adminContext = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    await adminContext.addCookies([
      {
        name: 'ab-session',
        value: process.env.REVIEW_ADMIN_COOKIE.split('=')[1],
        url: origin,
        httpOnly: true,
        sameSite: 'Lax',
      },
    ]);
    const admin = await adminContext.newPage();
    admin.setDefaultTimeout(90000);
    admin.setDefaultNavigationTimeout(120000);
    admin.on('pageerror', (error) => errors.push(error.message));
    await admin.goto(origin + '/admin/products/' + process.env.REVIEW_TEST_ID, {
      waitUntil: 'domcontentloaded',
    });
    await admin
      .getByRole('heading', { name: 'Customer reviews', exact: true })
      .scrollIntoViewIfNeeded();
    await admin.getByText('Showing 1–6 of 9', { exact: true }).waitFor();
    await admin.getByRole('heading', { name: 'Browser purchase review', exact: true }).waitFor();
    assert.equal(await admin.getByRole('link', { name: 'Reviews', exact: true }).count(), 0);
    await admin.getByRole('button', { name: 'Next reviews', exact: true }).click();
    await admin.getByText('Showing 7–9 of 9', { exact: true }).waitFor();
    if (process.env.REVIEW_SCREENSHOT_DIR)
      await admin.screenshot({
        path: path.join(process.env.REVIEW_SCREENSHOT_DIR, 'admin-product-reviews.png'),
        fullPage: true,
      });
    assert.deepEqual(errors, []);
    console.log(
      'PASS reviews browser: separate loading, public review submission with immediate update, public/admin pagination, mobile width and removed Reviews navigation.',
    );
  } catch (error) {
    for (const context of browser.contexts())
      for (const page of context.pages()) {
        if (process.env.REVIEW_SCREENSHOT_DIR)
          await page
            .screenshot({
              path: path.join(process.env.REVIEW_SCREENSHOT_DIR, 'review-browser-failure.png'),
              fullPage: true,
            })
            .catch(() => {});
      }
    throw error;
  } finally {
    await browser.close();
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
