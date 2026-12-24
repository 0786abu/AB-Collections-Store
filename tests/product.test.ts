import assert from 'node:assert/strict';
import { test } from 'node:test';
import Product from '../src/backend/models/Product';

function draft() {
  return new Product({
    name: 'Anker 30W Dual-Port Charger',
    shortName: '30W Charger',
    sku: 'ab-001',
    brand: 'Anker',
    category: 'Chargers',
    price: 2200,
    specs: { 'Total output': '30W', Ports: 'USB-C + USB-A' },
  });
}

test('partner references default off and cannot reference the product itself', async () => {
  const product = draft();
  await product.validate();
  assert.equal(product.partnerProduct, null);
  assert.equal(product.partnerEnabled, false);
  product.partnerEnabled = true;
  await assert.rejects(product.validate(), /Choose a partner/);
  product.partnerProduct = product._id;
  await assert.rejects(product.validate(), /cannot be paired with itself/);
});

test('product generates its slug from the name and permits dynamic catalog names', async () => {
  const product = draft();
  product.slug = 'client-supplied-slug';
  product.brand = 'A new brand';
  product.category = 'A new category';
  await product.validate();
  assert.equal(product.slug, 'anker-30w-dual-port-charger');
  assert.equal(product.sku, 'AB-001');
  assert.equal(product.specs.get('Total output'), '30W');
  assert.equal(product.stock, 0);
  assert.equal(product.publication, 'Draft');
  for (const flag of ['bundleEligible', 'newArrival', 'bestSeller', 'premium'] as const) {
    assert.equal(product[flag], false);
    product[flag] = true;
  }
  product.name = 'USB-C Cable · 1m';
  await product.validate();
  assert.equal(product.slug, 'usb-c-cable-1m');
  assert.equal(product.premium, true);
});

test('product rejects invalid stock, prices, and empty generated slugs', async () => {
  for (const stock of [-1, 1.5, Infinity]) {
    const product = draft();
    product.stock = stock;
    await assert.rejects(product.validate(), /stock/);
  }
  for (const price of [-1, Infinity]) {
    const product = draft();
    product.price = price;
    await assert.rejects(product.validate(), /price/);
  }
  const product = draft();
  product.originalPrice = 100;
  await assert.rejects(product.validate(), /Original price/);
  product.originalPrice = 2500;
  product.name = '!!!';
  await assert.rejects(product.validate(), /slug/);
});

test('published products require a description and five Cloudinary images', async () => {
  const product = draft();
  product.publication = 'Published';
  await assert.rejects(product.validate(), /description/);
  product.description = 'A compact dual-port charger.';
  await assert.rejects(product.validate(), /exactly 5/);
  product.images = Array.from({ length: 5 }, (_, i) => ({
    url: `https://res.cloudinary.com/demo/image/upload/v1/products/charger-${i}.webp`,
    publicId: `products/charger-${i}`,
  })) as typeof product.images;
  await product.validate();
  product.images[0].url = 'https://example.com/photo.webp';
  await assert.rejects(product.validate(), /images.0.url/);
});
