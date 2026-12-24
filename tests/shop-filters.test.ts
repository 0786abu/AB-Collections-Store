import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildShopUrl,
  readShopFilters as parseShopFilters,
} from '../src/components/shop/shopFilters';
import { DEFAULT_FILTERS, filterProducts } from '../src/lib/catalog';
import { products } from '../src/data/products';
const options = {
  categories: [...new Set(products.map((p) => p.category))],
  brands: [...new Set(products.map((p) => p.brand))],
};
function readShopFilters(
  segments: string[],
  search: import('../src/components/shop/shopFilters').ShopSearchParams,
) {
  return parseShopFilters(segments, search, options);
}

test('shop supports brand-only routes and puts category before brand regardless of selection order', () => {
  const brandOnly = readShopFilters(['anker'], {});
  assert.ok(brandOnly);
  assert.equal(brandOnly.filters.brand, 'Anker');
  assert.equal(brandOnly.filters.category, 'All');
  assert.equal(buildShopUrl(brandOnly), '/shop/anker');

  brandOnly.filters.category = 'Chargers';
  assert.equal(buildShopUrl(brandOnly), '/shop/chargers/anker');
  const categoryFirst = readShopFilters(['chargers', 'anker'], {});
  assert.deepEqual(categoryFirst, brandOnly);

  const categoryOnly = readShopFilters(['chargers'], {});
  assert.ok(categoryOnly);
  assert.equal(categoryOnly.filters.brand, 'All');
  assert.equal(buildShopUrl(categoryOnly), '/shop/chargers');
  categoryOnly.filters.brand = 'Anker';
  assert.equal(buildShopUrl(categoryOnly), buildShopUrl(brandOnly));
});

test('shared shop URLs preserve all filters and sorting for server parsing', () => {
  const selection = {
    filters: {
      ...DEFAULT_FILTERS,
      category: 'Chargers',
      brand: 'Anker',
      connector: 'USB-C',
      condition: 'New',
      deals: true,
      maxPrice: 5000,
      query: '30W & USB-C',
    },
    sort: 'price-asc' as const,
    collection: 'best',
  };
  const url = new URL(buildShopUrl(selection), 'https://example.com');
  const parsed = readShopFilters(
    url.pathname.split('/').slice(2),
    Object.fromEntries(url.searchParams),
  );
  assert.deepEqual(parsed, selection);
  const matching = filterProducts(products, { ...parsed!.filters, query: '' }, parsed!.sort);
  assert.ok(matching.length > 0);
  assert.ok(
    matching.every((product) => product.category === 'Chargers' && product.brand === 'Anker'),
  );
});

test('shop keeps existing query links working and reset returns to the main shop', () => {
  const selection = readShopFilters([], {
    category: 'Power banks',
    brand: 'Baseus',
    collection: 'new',
  });
  assert.ok(selection);
  assert.equal(buildShopUrl(selection), '/shop/power-banks/baseus?collection=new');
  const all = readShopFilters([], {});
  assert.ok(all);
  assert.deepEqual(all.filters, DEFAULT_FILTERS);
  assert.equal(buildShopUrl(all), '/shop');
});

test('shop rejects malformed paths and normalizes unsupported query values', () => {
  for (const path of [
    ['unknown', 'anker'],
    ['missing-category'],
    ['chargers', 'missing-brand'],
    ['anker', 'chargers'],
    ['chargers', 'anker', 'extra'],
    ['category', 'chargers', 'brand', 'anker'],
  ]) {
    assert.equal(readShopFilters(path, {}), null);
  }
  const selection = readShopFilters([], {
    maxPrice: '-1',
    sort: 'unknown',
    connector: 'unknown',
    condition: ['New', 'Pre-owned'],
  });
  assert.ok(selection);
  assert.deepEqual(selection.filters, DEFAULT_FILTERS);
  assert.equal(selection.sort, 'recommended');
});
