import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AxiosError } from 'axios';
import Catalog from '../src/backend/models/Catalog';
import { api } from '../src/lib/api';
import { makeAdminStore } from '../src/redux/admin/store';
import {
  GetCatalog,
  CreateCatalogItem,
  UpdateCatalogItem,
  DeleteCatalogItem,
} from '../src/redux/admin/actions/catalogActions';

test('one catalog model requires category images and rejects images on labels', async () => {
  const brand = new Catalog({ type: 'brand', name: 'USB-C' });
  await brand.validate();
  assert.equal(brand.slug, 'usb-c');
  await new Catalog({ type: 'attribute', name: 'USB-C' }).validate();
  await assert.rejects(new Catalog({ type: 'category', name: 'Chargers' }).validate());
  await assert.rejects(
    new Catalog({
      type: 'brand',
      name: 'Anker',
      image: { url: 'https://example.com/image.webp' },
    }).validate(),
  );
});

test('catalog actions keep response groups separate and preserve saved state after a failed write', async () => {
  const store = makeAdminStore();
  const adapter = api.defaults.adapter;
  const category = {
    id: 'category',
    name: 'Chargers',
    slug: 'chargers',
    image: '/image.webp',
    active: true,
    version: 0,
  };
  const brand = {
    id: 'brand',
    name: 'Anker',
    slug: 'anker',
    type: 'brand' as const,
    active: true,
    version: 0,
  };
  const attribute = {
    id: 'attribute',
    name: 'USB-C',
    slug: 'usb-c',
    type: 'attribute' as const,
    active: true,
    version: 0,
  };
  try {
    api.defaults.adapter = async (config) => ({
      data: { categories: [category], brands: [], attributes: [attribute] },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    });
    assert.equal(await store.dispatch(GetCatalog()), true);
    api.defaults.adapter = async (config) => ({
      data: { item: brand, message: 'Created' },
      status: 201,
      statusText: 'Created',
      headers: {},
      config,
    });
    assert.equal(await store.dispatch(CreateCatalogItem(brand)), true);
    assert.deepEqual(store.getState().admin.brands, [brand]);
    assert.deepEqual(store.getState().admin.categories, [category]);
    assert.deepEqual(store.getState().admin.attributes, [attribute]);
    api.defaults.adapter = async (config) => {
      throw new AxiosError('Conflict', 'ERR_BAD_REQUEST', config, undefined, {
        data: { message: 'Reload catalog.' },
        status: 409,
        statusText: 'Conflict',
        headers: {},
        config,
      });
    };
    assert.equal(await store.dispatch(UpdateCatalogItem({ ...brand, name: 'Changed' })), false);
    assert.equal(await store.dispatch(DeleteCatalogItem(brand)), false);
    assert.deepEqual(store.getState().admin.brands, [brand]);
    assert.equal(store.getState().admin.pending.catalogWrite, false);
    assert.equal(await store.dispatch(GetCatalog()), false);
    assert.equal(store.getState().admin.pending.catalog, false);
    assert.equal(store.getState().admin.error, 'Reload catalog.');
  } finally {
    api.defaults.adapter = adapter;
  }
});
