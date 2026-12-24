import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AxiosError } from 'axios';
import { api } from '../src/lib/api';
import { makeAdminStore } from '../src/redux/admin/store';
import { setAdminProducts } from '../src/redux/admin/slices/adminSlice';
import { AdjustStock, GetStockAdjustments } from '../src/redux/admin/actions/inventoryActions';

test('stock adjustments use the server stock/history once, block duplicate submits and release loading on errors', async () => {
  const store = makeAdminStore();
  const product = {
    ...store.getState().admin.products[0],
    id: '000000000000000000000001',
    stock: 10,
    version: 0,
  };
  store.dispatch(setAdminProducts([product]));
  const adjustment = {
    id: 'record-1',
    productId: product.id,
    productName: product.name,
    beforeStock: 10,
    afterStock: 15,
    delta: 5,
    reason: 'Restock',
    note: 'New delivery',
    date: '2026-12-24T10:00:00.000Z',
    by: 'Server admin',
  };
  const adapter = api.defaults.adapter;
  let finish: () => void = () => {};
  let posts = 0;
  try {
    api.defaults.adapter = async (config) => {
      if (config.method === 'post') {
        posts++;
        assert.deepEqual(JSON.parse(config.data), {
          productId: product.id,
          version: 0,
          delta: 5,
          reason: 'Restock',
          note: 'New delivery',
        });
        await new Promise<void>((resolve) => {
          finish = resolve;
        });
      }
      return {
        data:
          config.method === 'post'
            ? { product: { ...product, stock: 15, version: 1 }, adjustment }
            : { adjustments: [adjustment], total: 1, page: 1, pages: 1, productId: '' },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    };
    const saving = store.dispatch(
      AdjustStock({ productId: product.id, delta: 5, reason: 'Restock', note: 'New delivery' }),
    );
    assert.equal(store.getState().admin.pending.stock, true);
    assert.equal(
      await store.dispatch(
        AdjustStock({ productId: product.id, delta: 5, reason: 'Restock', note: '' }),
      ),
      false,
    );
    finish();
    assert.equal(await saving, true);
    assert.equal(posts, 1);
    assert.equal(store.getState().admin.products[0].stock, 15);
    assert.equal(store.getState().admin.adjustments[0].beforeStock, 10);
    assert.equal(store.getState().admin.adjustments[0].by, 'Server admin');
    assert.equal(store.getState().admin.pending.stock, false);
    api.defaults.adapter = async (config) => {
      throw new AxiosError('Conflict', 'ERR_BAD_REQUEST', config, undefined, {
        data: { message: 'Product changed. Reload stock.' },
        status: 409,
        statusText: 'Conflict',
        headers: {},
        config,
      });
    };
    assert.equal(
      await store.dispatch(
        AdjustStock({ productId: product.id, delta: 5, reason: 'Restock', note: '' }),
      ),
      false,
    );
    assert.equal(store.getState().admin.pending.stock, false);
    assert.equal(store.getState().admin.products[0].stock, 15);
    assert.equal(store.getState().admin.adjustments.length, 1);
    await store.dispatch(GetStockAdjustments());
    assert.equal(store.getState().admin.stockHistory.loading, false);
    assert.equal(store.getState().admin.adjustments.length, 1);
    assert.match(store.getState().admin.stockHistory.error || '', /Product changed/);
  } finally {
    api.defaults.adapter = adapter;
  }
});
