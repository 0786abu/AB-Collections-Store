const fs = require('node:fs');
const path = require('node:path');
const Stripe = require('stripe');
const directory = process.env.ORDER_TEST_STRIPE_DIR;
if (!directory || !process.env.APP_ENV?.startsWith('orders_test_'))
  throw new Error('Isolated order tests only');
function install(StripeClient) {
  const prototype = Object.getPrototypeOf(new StripeClient('sk_test_isolated').checkout.sessions);
  prototype.create = async function (data, options) {
    const id = 'cs_test_' + data.metadata.orderId;
    const file = path.join(directory, id + '.json');
    if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file));
    const session = {
      id,
      client_secret: id + '_secret_test',
      metadata: data.metadata,
      amount_total: data.line_items[0].price_data.unit_amount,
      currency: data.line_items[0].price_data.currency,
      livemode: false,
      status: 'open',
      payment_status: 'unpaid',
      idempotencyKey: options.idempotencyKey,
    };
    fs.writeFileSync(file, JSON.stringify(session));
    return session;
  };
  prototype.retrieve = async function (id) {
    return JSON.parse(fs.readFileSync(path.join(directory, id + '.json')));
  };
  prototype.expire = async function (id) {
    const file = path.join(directory, id + '.json');
    const session = JSON.parse(fs.readFileSync(file));
    session.status = 'expired';
    fs.writeFileSync(file, JSON.stringify(session));
    return session;
  };
}
install(Stripe);
import('stripe').then((module) => install(module.default));
