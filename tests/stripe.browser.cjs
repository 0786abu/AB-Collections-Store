const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const Stripe = require('stripe');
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
    const beforeOrders = (await (await page.request.get(origin + '/api/orders')).json()).total;
    await page.route('https://js.stripe.com/**', (route) =>
      route.fulfill({
        contentType: 'application/javascript',
        body: `
      window.Stripe = function () { return { createEmbeddedCheckoutPage: async function (options) {
        if (!sessionStorage.getItem('stripe-test-retried')) { sessionStorage.setItem('stripe-test-retried', 'yes'); throw new Error('Simulated Stripe initialization failure'); }
        return { mount: function (container) { const button = document.createElement('button'); button.type = 'button'; button.textContent = 'Complete isolated test payment'; button.onclick = options.onComplete; container.appendChild(button); }, destroy: function () {} };
      } }; };
    `,
      }),
    );
    await page.goto(origin + '/checkout', { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'Home · Lahore', exact: true }).first().click();
    await page.getByRole('radio', { name: 'Stripe', exact: true }).check();
    await page.getByRole('checkbox', { name: /I have checked my order/ }).check();
    await page.getByRole('button', { name: 'Continue to secure payment', exact: true }).click();
    await page.getByRole('button', { name: 'Retry card form', exact: true }).waitFor();
    const pendingOrders = await (await page.request.get(origin + '/api/orders')).json();
    assert.equal(pendingOrders.total, beforeOrders + 1);
    const pending = pendingOrders.orders.find((o) => o.phase === 'pending');
    assert.ok(pending);
    await page.getByRole('button', { name: 'Retry card form', exact: true }).click();
    await page
      .getByRole('button', { name: 'Complete isolated test payment', exact: true })
      .waitFor();
    assert.equal(
      (await (await page.request.get(origin + '/api/orders')).json()).total,
      beforeOrders + 1,
    );
    const sessionId = pending.paymentDetails.sessionId;
    const sessionFile = path.join(process.env.ORDER_TEST_STRIPE_DIR, sessionId + '.json');
    const stripeSession = JSON.parse(fs.readFileSync(sessionFile, 'utf8'));
    fs.writeFileSync(
      sessionFile,
      JSON.stringify({ ...stripeSession, payment_status: 'paid', status: 'complete' }),
    );
    const payload = JSON.stringify({
      id: 'evt_browser_checkout',
      type: 'checkout.session.completed',
      livemode: false,
      data: { object: { id: sessionId, metadata: stripeSession.metadata } },
    });
    const signature = new Stripe('sk_test_isolated').webhooks.generateTestHeaderString({
      payload,
      secret: process.env.ORDER_TEST_WEBHOOK_SECRET,
    });
    for (let n = 0; n < 2; n++)
      assert.equal(
        (
          await page.request.post(origin + '/api/stripe/webhook', {
            headers: { 'stripe-signature': signature },
            data: payload,
          })
        ).status(),
        200,
      );
    await page.getByRole('button', { name: 'Complete isolated test payment', exact: true }).click();
    await page.waitForURL('**/checkout/success?order=*');
    await page.getByText('Order saved.', { exact: true }).waitFor();
    assert.equal(
      (await (await page.request.get(origin + '/api/orders/' + pending.id)).json()).order
        .paymentDetails.status,
      'paid',
    );
    assert.equal((await (await page.request.get(origin + '/api/cart')).json()).lines.length, 0);
    console.log(
      'PASS browser Stripe mock: Continue opens SDK, SDK failure/retry reuses same order, signed duplicate webhooks confirm once and clear cart.',
    );
    assert.deepEqual(errors, []);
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
