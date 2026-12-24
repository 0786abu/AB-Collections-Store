import Stripe from 'stripe';
export function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key || !key.startsWith('sk_test_') || key.includes('replace'))
    throw new Error('Configure a Stripe test secret key.');
  return new Stripe(key, { maxNetworkRetries: 2, timeout: 15000 });
}
