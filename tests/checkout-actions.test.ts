import assert from 'node:assert/strict';
import { test } from 'node:test';
import { api } from '../src/lib/api';
import { makeStore } from '../src/redux/store';
import { SubmitCheckout, type CheckoutValues } from '../src/redux/actions/orderActions';

test('checkout blocks overlapping submissions, preserves server error and releases its own loading flag', async () => {
  const adapter = api.defaults.adapter;
  const store = makeStore();
  const values: CheckoutValues = {
    checkoutKey: crypto.randomUUID(),
    cartVersion: 1,
    expectedTotal: 125000,
    address: {
      id: '',
      label: 'Home',
      name: 'Test Buyer',
      phone: '03001234567',
      street: 'Main Road',
      city: 'Lahore',
      province: 'Punjab',
      postcode: '',
      isDefault: false,
    },
    saveAddress: false,
    shipping: 'standard',
    payment: 'Stripe',
    agreed: true,
  };
  let calls = 0;
  let rejectRequest: ((error: Error) => void) | undefined;
  try {
    api.defaults.adapter = async (config) => {
      if (config.url === '/orders') {
        calls++;
        assert.equal(config.timeout, 60000);
        await new Promise((_resolve, reject) => {
          rejectRequest = reject;
        });
      }
      return { data: {}, status: 200, statusText: 'OK', headers: {}, config };
    };
    const first = store.dispatch(SubmitCheckout(values));
    assert.equal(store.getState().account.checkoutLoading, true);
    assert.equal(await store.dispatch(SubmitCheckout(values)), null);
    assert.equal(calls, 1);
    rejectRequest!(new Error('Checkout requires MongoDB replica-set transactions.'));
    assert.equal(await first, null);
    assert.equal(store.getState().account.checkoutLoading, false);
    assert.match(store.getState().account.error!, /replica-set/);
    assert.equal(store.getState().account.orders.length, 0);
  } finally {
    api.defaults.adapter = adapter;
  }
});
