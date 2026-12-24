import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AxiosError } from 'axios';
import Category from '../src/backend/models/Category';
import { api } from '../src/lib/api';
import { makeAdminStore } from '../src/redux/admin/store';
import {
  GetCategories,
  CreateCategory,
  UpdateCategory,
  DeleteCategory,
} from '../src/redux/admin/actions/categoryActions';

test('category derives its URL and rejects names that cannot form a filter route', async () => {
  const category = new Category({
    name: 'USB-C Chargers',
    image: { url: 'https://example.com/category.webp', publicId: '' },
  });
  await category.validate();
  assert.equal(category.slug, 'usb-c-chargers');
  for (const name of ['All', '!!!', '']) {
    await assert.rejects(
      new Category({ name, image: { url: 'https://example.com/category.webp' } }).validate(),
    );
  }
});

test('category actions retain saved data and release loading when writes fail', async () => {
  const store = makeAdminStore();
  const adapter = api.defaults.adapter;
  const category = {
    id: '000000000000000000000001',
    name: 'Chargers',
    slug: 'chargers',
    image: '/image.webp',
    active: true,
    version: 0,
  };
  try {
    api.defaults.adapter = async (config) => ({
      data: { categories: [category] },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    });
    assert.equal(await store.dispatch(GetCategories()), true);
    const saved = store.getState().admin.categories;
    api.defaults.adapter = async (config) => {
      throw new AxiosError('Conflict', 'ERR_BAD_REQUEST', config, undefined, {
        data: { message: 'Category changed.' },
        status: 409,
        statusText: 'Conflict',
        headers: {},
        config,
      });
    };
    assert.equal(await store.dispatch(CreateCategory(category, null)), false);
    assert.equal(await store.dispatch(UpdateCategory(category, null)), false);
    assert.equal(await store.dispatch(DeleteCategory(category)), false);
    assert.deepEqual(store.getState().admin.categories, saved);
    assert.equal(store.getState().admin.pending.category, false);
    assert.equal(store.getState().admin.error, 'Category changed.');
    assert.equal(await store.dispatch(GetCategories()), false);
    assert.equal(store.getState().admin.pending.categories, false);
  } finally {
    api.defaults.adapter = adapter;
  }
});
