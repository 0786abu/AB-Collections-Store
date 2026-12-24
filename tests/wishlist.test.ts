import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AxiosError } from 'axios';
import { api } from '../src/lib/api';
import { makeStore } from '../src/redux/store';
import { setSession } from '../src/redux/slices/authSlice';
import { resetAccount } from '../src/redux/slices/accountSlice';
import {
  AddToWishlist,
  DeleteWishlistItem,
  GetWishlist,
  GetWishlistIds,
} from '../src/redux/actions/wishlistActions';
import { wishlistStarted, wishlistReceived } from '../src/redux/slices/wishlistSlice';
import type { WishlistProduct } from '../src/types';
const product: WishlistProduct = {
  id: 'p1',
  name: 'Charger',
  shortName: 'Charger',
  slug: 'charger',
  brand: 'Test',
  category: 'Chargers',
  price: 1000,
  images: ['', '', '', '', ''],
  tags: [],
  specs: {},
  stock: 2,
  condition: 'New',
  bundleEligible: true,
  newArrival: false,
  bestSeller: false,
  premium: false,
};

test('wishlist saves only a product reference, blocks duplicate clicks, scopes loading and preserves data on failure', async () => {
  const store = makeStore();
  store.dispatch(
    setSession({
      user: { name: 'Buyer', email: 'buyer@example.invalid' },
      expiresAt: Date.now() + 60000,
    }),
  );
  const adapter = api.defaults.adapter;
  let release: () => void = () => {};
  let requests = 0;
  try {
    api.defaults.adapter = async (config) => {
      if (config.method === 'post') {
        requests++;
        assert.deepEqual(JSON.parse(config.data), { productId: 'p1' });
        await new Promise<void>((resolve) => {
          release = resolve;
        });
      }
      return {
        data: config.method === 'post' ? { product } : { ids: ['p1'] },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    };
    const pending = store.dispatch(AddToWishlist('p1'));
    assert.equal(store.getState().wishlist.pending.p1, true);
    assert.equal(store.getState().wishlist.pending.p2, undefined);
    assert.equal(await store.dispatch(AddToWishlist('p1')), false);
    release();
    await pending;
    assert.equal(requests, 1);
    assert.deepEqual(store.getState().wishlist.ids, ['p1']);
    assert.equal(store.getState().wishlist.products[0].price, 1000);
    assert.equal(store.getState().wishlist.pending.p1, false);
    api.defaults.adapter = async (config) => {
      throw new AxiosError('Rate limited', 'ERR_BAD_REQUEST', config, undefined, {
        status: 429,
        statusText: 'Too Many Requests',
        data: {},
        headers: { 'retry-after': '60' },
        config,
      });
    };
    assert.equal(await store.dispatch(DeleteWishlistItem('p1')), false);
    assert.equal(store.getState().wishlist.pending.p1, false);
    assert.deepEqual(store.getState().wishlist.ids, ['p1']);
    assert.match(store.getState().wishlist.error || '', /1 minute/);
    await store.dispatch(GetWishlist());
    assert.equal(store.getState().wishlist.loading, false);
  } finally {
    api.defaults.adapter = adapter;
  }
});

test('wishlist responses cannot restore another session after logout', async () => {
  const store = makeStore();
  store.dispatch(
    setSession({
      user: { name: 'Buyer', email: 'buyer@example.invalid' },
      expiresAt: Date.now() + 60000,
    }),
  );
  const adapter = api.defaults.adapter;
  let release: () => void = () => {};
  try {
    api.defaults.adapter = async (config) => {
      await new Promise<void>((resolve) => {
        release = resolve;
      });
      return {
        data: { ids: ['private-product'] },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    };
    const pending = store.dispatch(GetWishlistIds());
    store.dispatch(resetAccount());
    release();
    await pending;
    assert.deepEqual(store.getState().wishlist.ids, []);
    assert.equal(store.getState().wishlist.idsLoading, false);
  } finally {
    api.defaults.adapter = adapter;
  }
});

test('deleting the last item on a wishlist page moves back to the previous populated page', async () => {
  const store = makeStore();
  store.dispatch(
    setSession({
      user: { name: 'Buyer', email: 'buyer@example.invalid' },
      expiresAt: Date.now() + 60000,
    }),
  );
  store.dispatch(
    wishlistStarted({
      requestId: 'initial',
      page: 2,
      category: 'all',
      sort: 'recent',
      silent: false,
    }),
  );
  store.dispatch(
    wishlistReceived({
      requestId: 'initial',
      data: {
        products: [product],
        ids: [product.id, 'other'],
        total: 13,
        totalSaved: 13,
        page: 2,
        pages: 2,
      },
    }),
  );
  const adapter = api.defaults.adapter;
  try {
    api.defaults.adapter = async (config) => ({
      data:
        config.method === 'delete'
          ? { productId: product.id }
          : {
              products: config.params.page === 1 ? [{ ...product, id: 'other' }] : [],
              ids: ['other'],
              total: 12,
              totalSaved: 12,
              page: config.params.page,
              pages: 1,
            },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    });
    assert.equal(await store.dispatch(DeleteWishlistItem(product.id)), true);
    assert.equal(store.getState().wishlist.page, 1);
    assert.equal(store.getState().wishlist.products[0].id, 'other');
    assert.equal(store.getState().wishlist.pending.p1, false);
  } finally {
    api.defaults.adapter = adapter;
  }
});
