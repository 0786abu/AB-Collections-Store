import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AxiosError } from 'axios';
import { api } from '../src/lib/api';
import { makeAdminStore } from '../src/redux/admin/store';
import {
  CreateProduct,
  UpdateProduct,
  DeleteProduct,
  GetProducts,
  SavePartner,
} from '../src/redux/admin/actions/productActions';

test('product actions commit server responses and always release loading on failure', async () => {
  const store = makeAdminStore();
  const originalAdapter = api.defaults.adapter;
  const sample = {
    ...store.getState().admin.products[0],
    id: '000000000000000000000001',
    version: 0,
  };
  try {
    api.defaults.adapter = async (config) => {
      if (config.method === 'post' || config.method === 'put') {
        assert.ok(config.data instanceof FormData);
        const payload = JSON.parse(String(config.data.get('data')));
        assert.equal(payload.id, undefined);
        assert.equal(payload.slug, undefined);
        assert.equal(payload.version, 0);
      }
      return {
        data: {
          success: true,
          message: 'Saved',
          product: { ...sample, stock: 4, version: 1 },
          products: [sample],
          pages: 1,
        },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    };
    assert.equal(await store.dispatch(GetProducts()), true);
    assert.equal(store.getState().admin.products.length, 1);
    assert.equal(await store.dispatch(CreateProduct(sample, new Map())), true);
    assert.equal(store.getState().admin.products[0].stock, 4);
    assert.equal(store.getState().admin.pending.product, false);
    api.defaults.adapter = async (config) => ({
      data: {
        message: 'Pairing saved.',
        product: {
          ...sample,
          partnerProduct: '000000000000000000000002',
          partnerEnabled: true,
          version: 2,
        },
      },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    });
    assert.equal(
      await store.dispatch(
        SavePartner({ productId: sample.id, partnerId: '000000000000000000000002', enabled: true }),
      ),
      true,
    );
    assert.deepEqual(store.getState().admin.partners, [
      { productId: sample.id, partnerId: '000000000000000000000002', enabled: true },
    ]);
    assert.equal(store.getState().admin.products[0].version, 2);
    assert.equal(store.getState().admin.pending.partner, false);
    api.defaults.adapter = async (config) => {
      throw new AxiosError('Conflict', 'ERR_BAD_REQUEST', config, undefined, {
        data: { message: 'Reload the product.' },
        status: 409,
        statusText: 'Conflict',
        headers: {},
        config,
      });
    };
    assert.equal(await store.dispatch(UpdateProduct(sample, new Map())), false);
    assert.equal(store.getState().admin.products[0].stock, sample.stock);
    assert.equal(
      await store.dispatch(SavePartner({ productId: sample.id, partnerId: '', enabled: false })),
      false,
    );
    assert.equal(store.getState().admin.pending.partner, false);
    assert.equal(store.getState().admin.partners[0].enabled, true);
    assert.equal(store.getState().admin.error, 'Reload the product.');
    assert.equal(store.getState().admin.pending.product, false);
    assert.equal(await store.dispatch(DeleteProduct(sample)), false);
    assert.equal(store.getState().admin.products.length, 1);
    assert.equal(store.getState().admin.pending.deleteProduct, false);
    api.defaults.adapter = async (config) => ({
      data: { message: 'Deleted', products: [], pages: 0 },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    });
    assert.equal(await store.dispatch(DeleteProduct(sample)), true);
    assert.equal(store.getState().admin.products.length, 0);
  } finally {
    api.defaults.adapter = originalAdapter;
  }
});
