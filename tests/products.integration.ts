import CouponModel from '../src/backend/models/Coupon';
import Cart from '../src/backend/models/Cart';
import Category from '../src/backend/models/Category';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { spawn, type ChildProcess } from 'node:child_process';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import net from 'node:net';
import mongoose from 'mongoose';
import sharp from 'sharp';
import User from '../src/backend/models/User';
import Product from '../src/backend/models/Product';
import Redis from 'ioredis';
import { createToken } from '../src/backend/utils/token';

async function run() {
  const development = process.env.PRODUCT_TEST_TURBOPACK === 'true';
  if (!process.env.MONGODB_URI || !process.env.REDIS_AUTH_URL)
    throw new Error('Configure MongoDB and Redis before running product integration tests.');
  const uri = new URL(process.env.MONGODB_URI);
  const databaseName = `products_test_${randomUUID().replaceAll('-', '')}`;
  uri.pathname = `/${databaseName}`;
  const server = net.createServer();
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const port = address.port;
  await new Promise<void>((resolve) => server.close(() => resolve()));
  const origin = `http://127.0.0.1:${port}`;
  const directory = await mkdtemp(path.join(tmpdir(), 'ab-products-test-'));
  process.env.JWT_SECRET = randomBytes(48).toString('hex');
  let web: ChildProcess | undefined;
  let cacheRedis: Redis | undefined;
  try {
    await mongoose.connect(uri.toString(), { serverSelectionTimeoutMS: 10000 });
    cacheRedis = new Redis(process.env.REDIS_AUTH_URL!, { maxRetriesPerRequest: 1 });
    cacheRedis.on('error', () => {});
    await Promise.all([User.init(), Product.init()]);
    const admin = await User.create({
      name: 'Products test admin',
      email: 'admin@example.invalid',
      password: 'unused-test-hash',
      role: 'admin',
      active: true,
      emailVerified: true,
    });
    const user = await User.create({
      name: 'Products test user',
      email: 'user@example.invalid',
      password: 'unused-test-hash',
      active: true,
      emailVerified: true,
    });
    const cookieName = development ? 'ab-session' : '__Host-ab-session';
    const adminCookie = `${cookieName}=${(await createToken(admin.id, 0, 'admin')).token}`;
    const userCookie = `${cookieName}=${(await createToken(user.id, 0, 'user')).token}`;
    web = spawn(
      process.execPath,
      [
        '--require',
        path.resolve('tests/cloudinary-mock.cjs'),
        'node_modules/next/dist/bin/next',
        ...(development ? ['dev', '--turbopack'] : ['start']),
        '--hostname',
        '127.0.0.1',
        '--port',
        String(port),
      ],
      {
        windowsHide: true,
        stdio: 'ignore',
        env: {
          ...process.env,
          NODE_ENV: development ? 'development' : 'production',
          APP_ORIGIN: origin,
          APP_ENV: databaseName,
          MONGODB_URI: uri.toString(),
          CLOUDINARY_CLOUD_NAME: 'auth-test',
          CLOUDINARY_API_KEY: 'test',
          CLOUDINARY_API_SECRET: 'test',
          AUTH_TEST_CLOUDINARY_DIR: directory,
        },
      },
    );
    let ready = false;
    for (let attempt = 0; attempt < 100; attempt++) {
      try {
        if ((await fetch(`${origin}/login`)).ok) {
          ready = true;
          break;
        }
      } catch {}
      await new Promise((resolve) => setTimeout(resolve, 300));
    }
    assert.ok(ready, 'Isolated production server did not start. Build the application first.');
    async function request(
      endpoint: string,
      method = 'GET',
      body?: FormData | object,
      cookie = adminCookie,
      requestOrigin = origin,
    ) {
      const response = await fetch(origin + endpoint, {
        method,
        redirect: 'manual',
        headers: {
          cookie,
          origin: requestOrigin,
          ...(body && !(body instanceof FormData) ? { 'content-type': 'application/json' } : {}),
        },
        body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
      });
      return { status: response.status, data: await response.json() };
    }
    const image = await sharp({
      create: { width: 30, height: 30, channels: 3, background: '#b38b4d' },
    })
      .png()
      .toBuffer();
    const fields = {
      name: 'Integration 30W Charger',
      shortName: '30W Charger',
      sku: 'TEST-001',
      brand: 'Test Sony',
      category: 'Test Chargers',
      description: 'A product for isolated testing.',
      price: 2500,
      originalPrice: 3000,
      stock: 8,
      lowStock: 2,
      condition: 'New',
      publication: 'Published',
      tags: ['USB-C', '30W'],
      specs: { Output: '30W' },
      images: ['', '', '', '', ''],
      bundleEligible: true,
      newArrival: true,
      bestSeller: true,
      premium: false,
    };
    function form(data: object, slots = [0, 1, 2, 3, 4]) {
      const body = new FormData();
      body.set('data', JSON.stringify(data));
      for (const slot of slots)
        body.set(`image${slot}`, new File([image], 'charger.png', { type: 'image/png' }));
      return body;
    }
    const relatedFixtures = await Product.create(
      [
        { name: 'Related main', brand: 'Related A', category: 'Related C' },
        { name: 'Related both first', brand: 'Related A', category: 'Related C' },
        { name: 'Related both second', brand: 'Related A', category: 'Related C' },
        { name: 'Related category', brand: 'Related B', category: 'Related C' },
        { name: 'Related brand early', brand: 'Related A', category: 'Related Other' },
        { name: 'Related brand late', brand: 'Related A', category: 'Related Another' },
        { name: 'Related unrelated', brand: 'Related Z', category: 'Related Z' },
        { name: 'Related no stock', brand: 'Related A', category: 'Related C', stock: 0 },
        { name: 'Related draft', brand: 'Related A', category: 'Related C', publication: 'Draft' },
        { name: 'Related unique', brand: 'Unique Brand', category: 'Unique Category' },
      ].map((item, index) => ({
        ...fields,
        ...item,
        condition: 'New' as const,
        publication: item.publication === 'Draft' ? ('Draft' as const) : ('Published' as const),
        sku: `RELATED-${index}`,
        createdAt: new Date('2026-01-01'),
        images: Array.from({ length: 5 }, (_, index) => ({
          url: `/images/products/p001/${index + 1}.webp`,
          publicId: '',
        })),
      })),
    );
    await Category.init();
    for (const name of [
      ...new Set(['Test Chargers', ...relatedFixtures.map((product) => product.category)]),
    ]) {
      await Category.create({ name, image: { url: '/images/products/p001/1.webp', publicId: '' } });
    }
    for (const name of [
      ...new Set(['Test Sony', ...relatedFixtures.map((product) => product.brand)]),
    ])
      await Category.create({ name, type: 'brand' });
    for (const name of ['USB-C', 'USB-A', 'Lightning'])
      await Category.create({ name, type: 'attribute' });
    if (process.env.PRODUCT_TEST_CART_ONLY === 'true') {
      await CouponModel.create({
        code: 'TEST10',
        percent: 10,
        minimumEligible: 0,
        active: true,
        usageLimit: 1000,
        perCustomer: 1,
      });
      const productId = relatedFixtures[0].id;
      const otherId = relatedFixtures[1].id;
      await Product.updateOne({ _id: productId }, { $set: { originalPrice: 2500 } });
      assert.equal((await request('/api/cart', 'GET', undefined, '')).status, 401);
      assert.equal(
        (
          await request('/api/cart', 'POST', {
            operation: 'add',
            kind: 'product',
            productIds: [productId],
            quantity: 0,
          })
        ).status,
        400,
      );
      const add = await request('/api/cart', 'POST', {
        operation: 'add',
        kind: 'product',
        productIds: [productId],
        quantity: 2,
      });
      assert.equal(add.status, 200, JSON.stringify(add.data));
      assert.equal(add.data.lines[0].quantity, 2);
      const bundle = await request('/api/cart', 'POST', {
        operation: 'add',
        kind: 'bundle',
        productIds: [productId, otherId],
        quantity: 1,
      });
      assert.equal(bundle.status, 200, JSON.stringify(bundle.data));
      assert.equal(bundle.data.lines.length, 2);
      assert.equal(
        (
          await request('/api/cart', 'POST', {
            operation: 'quantity',
            itemId: add.data.lines[0].id,
            quantity: 8,
            version: bundle.data.version,
          })
        ).status,
        409,
      );
      const current = await request('/api/cart');
      const coupon = await request('/api/cart', 'POST', {
        operation: 'coupon',
        code: 'TEST10',
        version: current.data.version,
      });
      assert.equal(coupon.status, 200, JSON.stringify(coupon.data));
      assert.equal(coupon.data.summary.couponSavings, 500);
      assert.equal(coupon.data.summary.bundleSavings, 250);
      assert.equal((await request('/api/admin/coupons', 'GET', undefined, '')).status, 401);
      assert.equal((await request('/api/admin/coupons', 'GET', undefined, userCookie)).status, 403);
      const couponBody = {
        code: 'CUSTOM_TEST',
        percent: 12,
        minimumEligible: 0,
        expiresAt: '2099-12-31',
        active: true,
        usageLimit: 100,
        perCustomer: 1,
      };
      assert.equal(
        (await request('/api/admin/coupons', 'POST', couponBody, userCookie)).status,
        403,
      );
      assert.equal(
        (
          await request(
            '/api/admin/coupons',
            'POST',
            couponBody,
            adminCookie,
            'https://wrong.example',
          )
        ).status,
        403,
      );
      assert.equal(
        (await request('/api/admin/coupons', 'POST', { ...couponBody, used: 100 })).status,
        400,
      );
      assert.equal(
        (await request('/api/admin/coupons', 'POST', { ...couponBody, percent: 101 })).status,
        400,
      );
      const custom = await request('/api/admin/coupons', 'POST', couponBody);
      assert.equal(custom.status, 201, JSON.stringify(custom.data));
      assert.equal(
        (await request('/api/admin/coupons', 'POST', { ...couponBody, code: 'custom_test' }))
          .status,
        409,
      );
      const cartBefore = await request('/api/cart');
      assert.equal(
        (
          await request('/api/cart', 'POST', {
            operation: 'coupon',
            code: 'CUSTOM_TEST',
            percent: 99,
            version: cartBefore.data.version,
          })
        ).status,
        400,
      );
      const applied = await request('/api/cart', 'POST', {
        operation: 'coupon',
        code: 'CUSTOM_TEST',
        version: cartBefore.data.version,
      });
      assert.equal(applied.status, 200);
      assert.equal(applied.data.coupon.percent, 12);
      await CouponModel.updateOne({ _id: custom.data.coupon.id }, { $set: { used: 100 } });
      assert.equal((await request('/api/cart')).data.coupon, null);
      await CouponModel.updateOne(
        { _id: custom.data.coupon.id },
        { $set: { used: 0, redemptions: [{ user: admin._id, count: 1 }] } },
      );
      assert.equal((await request('/api/cart')).data.coupon, null);
      await CouponModel.updateOne({ _id: custom.data.coupon.id }, { $set: { redemptions: [] } });

      assert.equal(applied.data.summary.couponSavings, 600);
      assert.equal(
        applied.data.summary.details.filter(
          (line: { couponSavings: number }) => line.couponSavings > 0,
        ).length,
        1,
      );
      assert.equal(
        applied.data.summary.details.find(
          (line: { id: string }) =>
            line.id ===
            applied.data.lines.find((line: { kind: string }) => line.kind === 'bundle').id,
        ).couponSavings,
        0,
      );
      assert.equal(
        (
          await request('/api/admin/coupons/' + custom.data.coupon.id, 'PUT', {
            ...couponBody,
            percent: 15,
            version: 0,
          })
        ).status,
        200,
      );
      assert.equal((await request('/api/cart')).data.summary.couponSavings, 750);
      assert.equal(
        (
          await request('/api/admin/coupons/' + custom.data.coupon.id, 'PUT', {
            ...couponBody,
            percent: 15,
            version: 0,
          })
        ).status,
        409,
      );
      assert.equal(
        (
          await request('/api/admin/coupons/' + custom.data.coupon.id, 'PUT', {
            ...couponBody,
            percent: 15,
            expiresAt: '2000-01-01',
            version: 1,
          })
        ).status,
        200,
      );
      assert.equal((await request('/api/cart')).data.summary.couponSavings, 0);
      assert.equal(
        (
          await request('/api/admin/coupons/' + custom.data.coupon.id, 'PUT', {
            ...couponBody,
            active: false,
            version: 2,
          })
        ).status,
        200,
      );
      assert.equal((await request('/api/cart')).data.coupon, null);
      assert.equal(
        (await request('/api/admin/coupons/' + custom.data.coupon.id + '?version=3', 'DELETE'))
          .status,
        200,
      );
      assert.equal((await request('/api/cart')).data.summary.couponSavings, 0);
      if (process.env.PRODUCT_TEST_COUPON_BROWSER_RUNNER) {
        const browser = await import(
          pathToFileURL(process.env.PRODUCT_TEST_COUPON_BROWSER_RUNNER).href
        );
        await browser.default(origin, adminCookie);
      }
      console.log(
        'Dynamic coupons: admin CRUD/auth/origin, duplicate/stale input, percentage tampering, row savings, database edits, pause/expiry/delete invalidation without cache passed.',
      );
      const stranger = await request('/api/cart', 'GET', undefined, userCookie);
      assert.equal(stranger.data.lines.length, 0);
      await Product.updateOne({ _id: productId }, { $set: { price: 2600, originalPrice: 3000 } });
      const snapshot = await request('/api/cart');
      assert.equal(
        snapshot.data.products.find((p: { id: string }) => p.id === productId).price,
        2500,
      );
      const owner = await User.findOne({ role: 'admin' });
      await Cart.updateOne(
        { user: owner!._id },
        { $set: { 'items.0.expiresAt': new Date(Date.now() - 1000) } },
      );
      const expired = await request('/api/cart');
      assert.equal(expired.data.lines.length, 1);
      assert.equal(expired.data.lines[0].kind, 'bundle');
      assert.equal(
        (await request('/api/cart?version=' + expired.data.version, 'DELETE')).status,
        200,
      );
      assert.equal((await request('/api/cart')).data.lines.length, 0);
      if (process.env.PRODUCT_TEST_CART_BROWSER_RUNNER) {
        const browser = await import(
          pathToFileURL(process.env.PRODUCT_TEST_CART_BROWSER_RUNNER).href
        );
        await browser.default(origin, adminCookie, productId);
      }
      console.log(
        'Cart integration passed: authentication, strict input, single/bundle grouping, aggregate stock, coupon exclusions, ownership, snapshots, expiry and deletion.',
      );
      return;
    }
    function categoryForm(name: string, version?: number, includeImage = true) {
      const body = new FormData();
      body.set('data', JSON.stringify({ name, ...(version === undefined ? {} : { version }) }));
      if (includeImage)
        body.set('image0', new File([image], 'category.png', { type: 'image/png' }));
      return body;
    }
    assert.equal((await request('/api/admin/categories', 'GET', undefined, '')).status, 401);
    assert.equal(
      (await request('/api/admin/categories', 'POST', categoryForm('Test Accessories'), userCookie))
        .status,
      403,
    );
    assert.equal(
      (
        await request(
          '/api/admin/categories',
          'POST',
          categoryForm('Test Accessories'),
          adminCookie,
          'https://wrong.example',
        )
      ).status,
      403,
    );
    assert.equal((await request('/api/admin/categories', 'POST', categoryForm('All'))).status, 400);
    assert.equal(
      (
        await request(
          '/api/admin/categories',
          'POST',
          categoryForm('Missing image', undefined, false),
        )
      ).status,
      400,
    );
    const badImage = categoryForm('Bad image');
    badImage.set('image0', new File(['not an image'], 'fake.png', { type: 'image/png' }));
    assert.equal((await request('/api/admin/categories', 'POST', badImage)).status, 400);
    const extraFields = categoryForm('Extra fields');
    extraFields.set('data', JSON.stringify({ name: 'Extra fields', role: 'admin' }));
    assert.equal((await request('/api/admin/categories', 'POST', extraFields)).status, 400);
    const categoryCreated = await request(
      '/api/admin/categories',
      'POST',
      categoryForm('Test Accessories'),
    );
    assert.equal(categoryCreated.status, 201, JSON.stringify(categoryCreated.data));
    const categoryId = categoryCreated.data.category.id;
    assert.equal(categoryCreated.data.category.slug, 'test-accessories');
    assert.ok(categoryCreated.data.category.image.includes('/ab-collections/categories/'));
    assert.equal(
      (await request('/api/admin/categories', 'POST', categoryForm('test accessories'))).status,
      409,
    );
    const categoriesResponse = await request('/api/categories');
    assert.ok(
      categoriesResponse.data.categories.some(
        (category: { name: string }) => category.name === 'Test Accessories',
      ),
    );
    assert.equal(categoriesResponse.data.categories[0].publicId, undefined);
    assert.ok((await (await fetch(origin)).text()).includes('/shop/test-accessories'));
    const initialShop = await request('/api/products?category=Test+Accessories');
    assert.equal(initialShop.status, 200);
    assert.equal(initialShop.data.total, 0);
    const categoryGeneration = await cacheRedis.hget(
      'ab:' + databaseName + ':products:cache:v1:control',
      'generation',
    );
    const categoryProduct = await Product.create({
      ...fields,
      condition: 'New' as const,
      name: 'Category rename fixture',
      sku: 'CATEGORY-RENAME',
      category: 'Test Accessories',
      publication: 'Draft',
      images: [],
    });
    const blocked = await request('/api/admin/categories/' + categoryId + '?version=0', 'DELETE');
    assert.equal(blocked.status, 409);
    const categoryUpdated = await request(
      '/api/admin/categories/' + categoryId,
      'PUT',
      categoryForm('Test Essentials', 0),
    );
    assert.equal(categoryUpdated.status, 200, JSON.stringify(categoryUpdated.data));
    assert.equal(categoryUpdated.data.category.version, 1);
    assert.equal((await Product.findById(categoryProduct._id))?.category, 'Test Essentials');
    assert.equal((await Product.findById(categoryProduct._id))?.__v, 1);
    await Product.deleteOne({ _id: categoryProduct._id });
    assert.notEqual(
      await cacheRedis.hget('ab:' + databaseName + ':products:cache:v1:control', 'generation'),
      categoryGeneration,
    );
    assert.equal(
      (
        await request(
          '/api/admin/categories/' + categoryId,
          'PUT',
          categoryForm('Stale name', 0, false),
        )
      ).status,
      409,
    );
    assert.equal((await request('/api/products?category=Test+Essentials')).status, 200);
    const categoryPublic = await request('/api/categories');
    assert.ok(
      !categoryPublic.data.categories.some(
        (category: { name: string }) => category.name === 'Test Accessories',
      ),
    );
    await Product.deleteOne({ _id: categoryProduct._id });
    if (process.env.PRODUCT_TEST_CATEGORY_BROWSER_RUNNER) {
      const browser = await import(
        pathToFileURL(process.env.PRODUCT_TEST_CATEGORY_BROWSER_RUNNER).href
      );
      await browser.default(origin, adminCookie);
    }
    assert.equal(
      (await request('/api/admin/categories/' + categoryId + '?version=0', 'DELETE')).status,
      409,
    );
    assert.equal(
      (await request('/api/admin/categories/' + categoryId + '?version=1', 'DELETE')).status,
      200,
    );
    assert.ok(
      !(await request('/api/categories')).data.categories.some(
        (category: { name: string }) => category.name === 'Test Essentials',
      ),
    );
    console.log(
      'Categories: authenticated CRUD, Cloudinary uploads, validation, conflicts, in-use delete protection, linked product rename updates, SSR and cache invalidation passed.',
    );
    function catalogForm(
      type: string,
      name: string,
      version?: number,
      includeImage = false,
      active = true,
    ) {
      const body = new FormData();
      body.set(
        'data',
        JSON.stringify({ type, name, active, ...(version === undefined ? {} : { version }) }),
      );
      if (includeImage) body.set('image0', new File([image], 'catalog.png', { type: 'image/png' }));
      return body;
    }
    assert.equal((await request('/api/admin/catalog', 'GET', undefined, '')).status, 401);
    assert.equal((await request('/api/admin/catalog', 'GET', undefined, userCookie)).status, 403);
    assert.equal(
      (
        await request(
          '/api/admin/catalog',
          'POST',
          catalogForm('brand', 'Unified Test'),
          userCookie,
        )
      ).status,
      403,
    );
    assert.equal(
      (
        await request(
          '/api/admin/catalog',
          'POST',
          catalogForm('brand', 'Unified Test'),
          adminCookie,
          'https://wrong.example',
        )
      ).status,
      403,
    );
    assert.equal(
      (await request('/api/admin/catalog', 'POST', catalogForm('invalid', 'Unified Test'))).status,
      400,
    );
    assert.equal(
      (await request('/api/admin/catalog', 'POST', catalogForm('category', 'Unified Test'))).status,
      400,
    );
    assert.equal(
      (
        await request(
          '/api/admin/catalog',
          'POST',
          catalogForm('brand', 'Unified Test', undefined, true),
        )
      ).status,
      400,
    );
    const catalogCategory = await request(
      '/api/admin/catalog',
      'POST',
      catalogForm('category', 'Unified Test', undefined, true),
    );
    assert.equal(catalogCategory.status, 201, JSON.stringify(catalogCategory.data));
    const catalogBrand = await request(
      '/api/admin/catalog',
      'POST',
      catalogForm('brand', 'Unified Test'),
    );
    assert.equal(catalogBrand.status, 201, JSON.stringify(catalogBrand.data));
    const catalogAttribute = await request(
      '/api/admin/catalog',
      'POST',
      catalogForm('attribute', 'Unified Test'),
    );
    assert.equal(catalogAttribute.status, 201, JSON.stringify(catalogAttribute.data));
    assert.equal(
      (await request('/api/admin/catalog', 'POST', catalogForm('brand', 'unified test'))).status,
      409,
    );
    const grouped = await request('/api/admin/catalog');
    for (const [key, type] of [
      ['categories', 'category'],
      ['brands', 'brand'],
      ['attributes', 'attribute'],
    ]) {
      assert.ok(Array.isArray(grouped.data[key]));
      assert.ok(grouped.data[key].every((item: { type: string }) => item.type === type));
    }
    const publicCatalog = await request('/api/catalog');
    assert.ok(
      publicCatalog.data.categories.some((item: { name: string }) => item.name === 'Unified Test'),
    );
    assert.ok(
      publicCatalog.data.brands.some((item: { name: string }) => item.name === 'Unified Test'),
    );
    assert.ok(
      publicCatalog.data.attributes.some((item: { name: string }) => item.name === 'Unified Test'),
    );
    assert.equal(publicCatalog.data.brands[0].image, undefined);
    assert.equal(publicCatalog.data.categories[0].version, undefined);
    const catalogPrefix = 'ab:' + databaseName + ':products:cache:v1';
    const catalogGeneration = await cacheRedis.hget(catalogPrefix + ':control', 'generation');
    for (const scope of ['admin', 'public'])
      assert.ok(
        (await cacheRedis.ttl(catalogPrefix + ':' + catalogGeneration + ':catalog:' + scope)) >
          3500,
      );
    assert.deepEqual((await request('/api/admin/catalog')).data, grouped.data);
    assert.equal(
      (
        await request(
          '/api/admin/categories/' + catalogBrand.data.item.id,
          'PUT',
          categoryForm('Type escape', 0, false),
        )
      ).status,
      404,
    );
    const hiddenBrand = await request(
      '/api/admin/catalog/' + catalogBrand.data.item.id,
      'PUT',
      catalogForm('brand', 'Unified Brand', 0, false, false),
    );
    assert.equal(hiddenBrand.status, 200, JSON.stringify(hiddenBrand.data));
    assert.notEqual(
      await cacheRedis.hget(catalogPrefix + ':control', 'generation'),
      catalogGeneration,
    );
    assert.ok(
      !(await request('/api/catalog')).data.brands.some(
        (item: { name: string }) => item.name === 'Unified Brand',
      ),
    );
    assert.equal(
      (
        await request(
          '/api/admin/catalog/' + catalogBrand.data.item.id,
          'PUT',
          catalogForm('brand', 'Stale Brand', 0),
        )
      ).status,
      409,
    );
    assert.equal(
      (
        await request(
          '/api/admin/catalog/' + catalogBrand.data.item.id,
          'PUT',
          catalogForm('attribute', 'Type change', 1),
        )
      ).status,
      400,
    );
    const usedBrand = grouped.data.brands.find(
      (item: { name: string }) => item.name === 'Related A',
    );
    assert.equal(
      (
        await request(
          '/api/admin/catalog/' + usedBrand.id,
          'PUT',
          catalogForm('brand', 'Renamed used', 0),
        )
      ).status,
      200,
    );
    assert.equal(await Product.countDocuments({ brand: 'Related A' }), 0);
    assert.ok((await Product.countDocuments({ brand: 'Renamed used' })) > 0);
    assert.equal(
      (await request('/api/admin/catalog/' + usedBrand.id + '?version=1', 'DELETE')).status,
      409,
    );
    assert.equal(
      (
        await request(
          '/api/admin/catalog/' + usedBrand.id,
          'PUT',
          catalogForm('brand', 'Related A', 1),
        )
      ).status,
      200,
    );
    await Product.updateMany(
      { _id: { $in: relatedFixtures.map((product) => product._id) } },
      { $set: { __v: 0 } },
    );
    const usedAttribute = grouped.data.attributes.find(
      (item: { name: string }) => item.name === 'USB-C',
    );
    assert.equal(
      (
        await request(
          '/api/admin/catalog/' + usedAttribute.id + '?version=' + usedAttribute.version,
          'DELETE',
        )
      ).status,
      409,
    );
    const changedAttribute = await request(
      '/api/admin/catalog/' + catalogAttribute.data.item.id,
      'PUT',
      catalogForm('attribute', 'Unified Connector', 0),
    );
    assert.equal(changedAttribute.status, 200);
    const attributeFilters = await request('/api/products?connector=Unified+Connector');
    assert.equal(attributeFilters.status, 200);
    assert.equal(attributeFilters.data.filters.connector, 'Unified Connector');
    assert.ok(
      !(await request('/api/categories')).data.categories.some(
        (item: { name: string }) => item.name === 'Unified Connector',
      ),
    );
    if (process.env.PRODUCT_TEST_CATALOG_BROWSER_RUNNER) {
      const browser = await import(
        pathToFileURL(process.env.PRODUCT_TEST_CATALOG_BROWSER_RUNNER).href
      );
      await browser.default(origin, adminCookie);
    }
    for (const [item, version] of [
      [catalogCategory.data.item, 0],
      [catalogBrand.data.item, 1],
      [catalogAttribute.data.item, 1],
    ])
      assert.equal(
        (await request('/api/admin/catalog/' + item.id + '?version=' + version, 'DELETE')).status,
        200,
      );
    const clearedCatalog = await request('/api/catalog');
    assert.ok(
      !clearedCatalog.data.attributes.some(
        (item: { name: string }) => item.name === 'Unified Connector',
      ),
    );
    console.log(
      'Unified catalog: one model, separate arrays, per-type uniqueness, validation/auth, Redis TTL/hits, mutation invalidation, type isolation, dynamic attribute filters and CRUD passed.',
    );
    const bundleResponse = await request('/api/products/bundle-eligible');
    assert.equal(bundleResponse.status, 200);
    assert.ok(bundleResponse.data.products.length > 6);
    assert.ok(
      bundleResponse.data.products.every(
        (product: { bundleEligible: boolean; stock: number }) =>
          product.bundleEligible && product.stock > 0,
      ),
    );
    assert.ok(
      !bundleResponse.data.products.some(
        (product: { name: string }) =>
          product.name === 'Related draft' || product.name === 'Related no stock',
      ),
    );
    const bundleGeneration = await cacheRedis.hget(catalogPrefix + ':control', 'generation');
    const bundleKey = catalogPrefix + ':' + bundleGeneration + ':bundle-eligible';
    assert.ok((await cacheRedis.ttl(bundleKey)) > 3500);
    assert.deepEqual((await request('/api/products/bundle-eligible')).data, bundleResponse.data);
    const bundleHtml = await (await fetch(origin + '/build-a-bundle')).text();
    assert.ok(bundleHtml.includes('Related main'));
    assert.ok(!bundleHtml.includes('Anker 30W'));
    if (process.env.PRODUCT_TEST_BUNDLE_BROWSER_RUNNER) {
      const browser = await import(
        pathToFileURL(process.env.PRODUCT_TEST_BUNDLE_BROWSER_RUNNER).href
      );
      await browser.default(origin, adminCookie);
    }
    const bundleFields = {
      ...fields,
      name: relatedFixtures[0].name,
      sku: relatedFixtures[0].sku,
      category: relatedFixtures[0].category,
      brand: relatedFixtures[0].brand,
      images: relatedFixtures[0].images.map((image) => image.url),
    };
    const eligibilityChange = await request(
      '/api/admin/products/' + relatedFixtures[0].id,
      'PUT',
      form({ ...bundleFields, bundleEligible: false, version: 0 }, []),
    );
    assert.equal(eligibilityChange.status, 200, JSON.stringify(eligibilityChange.data));
    assert.ok(
      !(await request('/api/products/bundle-eligible')).data.products.some(
        (product: { id: string }) => product.id === relatedFixtures[0].id,
      ),
    );
    assert.equal(
      (
        await request(
          '/api/admin/products/' + relatedFixtures[0].id,
          'PUT',
          form({ ...bundleFields, bundleEligible: true, version: 1 }, []),
        )
      ).status,
      200,
    );
    assert.ok(
      (await request('/api/products/bundle-eligible')).data.products.some(
        (product: { id: string }) => product.id === relatedFixtures[0].id,
      ),
    );
    await Product.updateOne({ _id: relatedFixtures[0]._id }, { $set: { __v: 0 } });
    await cacheRedis.hset(catalogPrefix + ':control', 'generation', randomUUID());
    console.log(
      'Rename cascade and bundle API: linked names/versions, eligibility filtering, SSR, cache hit/TTL and invalidation passed.',
    );
    const detail = await request('/api/products/related-main');
    assert.equal(detail.status, 200);
    assert.equal(detail.data.product.name, 'Related main');
    assert.equal(detail.data.partner, null);
    assert.deepEqual(
      detail.data.relatedProducts.map((product: { name: string }) => product.name),
      ['Related both second', 'Related both first', 'Related category', 'Related brand late'],
    );
    assert.equal(
      new Set(detail.data.relatedProducts.map((product: { id: string }) => product.id)).size,
      4,
    );
    const relatedHtml = await (await fetch(`${origin}/product/related-main`)).text();
    assert.ok(relatedHtml.includes('You might also like'));
    assert.ok(relatedHtml.includes('Related both first'));
    assert.ok(!relatedHtml.includes('Related unrelated'));
    const unique = await request('/api/products/related-unique');
    assert.deepEqual(unique.data.relatedProducts, []);
    assert.ok(
      !(await (await fetch(`${origin}/product/related-unique`)).text()).includes(
        'You might also like',
      ),
    );
    const fewer = await request('/api/products/related-brand-early');
    assert.ok(fewer.data.relatedProducts.length <= 4);
    const prefix = `ab:${databaseName}:products:cache:v1`;
    const control = `${prefix}:control`;
    const version = await cacheRedis.hget(control, 'generation');
    assert.ok(version);
    const detailKey = `${prefix}:${version}:detail:related-main`;
    const relatedKey = `${prefix}:${version}:related:related-main`;
    assert.ok(await cacheRedis.exists(detailKey));
    assert.ok(await cacheRedis.exists(relatedKey));
    assert.equal(JSON.parse((await cacheRedis.get(detailKey))!).relatedProducts, undefined);
    assert.ok(Array.isArray(JSON.parse((await cacheRedis.get(relatedKey))!)));
    const endpoints = [
      '/api/products',
      '/api/products?page=2',
      '/api/products?category=Related+C',
      '/api/products?brand=Related+A',
      '/api/products?category=Related+C&brand=Related+A',
      '/api/products?category=Related+C&brand=Related+A&page=2',
    ];
    for (const endpoint of endpoints) assert.equal((await request(endpoint)).status, 200);
    const shopKeys = await cacheRedis.keys(`${prefix}:${version}:shop:*`);
    assert.equal(shopKeys.length, endpoints.length);
    await request('/api/products?brand=Related+A&category=Related+C&page=1&sort=recommended');
    assert.equal((await cacheRedis.keys(`${prefix}:${version}:shop:*`)).length, endpoints.length);
    for (const key of [...shopKeys, detailKey, relatedKey]) {
      const ttl = await cacheRedis.ttl(key);
      assert.ok(ttl > 3400 && ttl <= 3600);
    }
    await Product.updateOne({ _id: relatedFixtures[0]._id }, { $set: { price: 9999 } });
    assert.equal((await request('/api/products/related-main')).data.product.price, 2500);
    await cacheRedis.del(detailKey);
    assert.equal((await request('/api/products/related-main')).data.product.price, 9999);
    assert.ok(await cacheRedis.exists(relatedKey));
    const cachedDetail = await cacheRedis.get(detailKey);
    await cacheRedis.del(relatedKey);
    assert.equal((await request('/api/products/related-main')).data.relatedProducts.length, 4);
    assert.equal(await cacheRedis.get(detailKey), cachedDetail);
    await cacheRedis.set(detailKey, 'invalid JSON', 'EX', 3600);
    assert.equal((await request('/api/products/related-main')).data.product.price, 9999);
    await cacheRedis.hset(control, 'write:test-in-progress', String(Date.now()));
    await Product.updateOne({ _id: relatedFixtures[0]._id }, { $set: { price: 8888 } });
    assert.equal((await request('/api/products/related-main')).data.product.price, 8888);
    assert.equal(JSON.parse((await cacheRedis.get(detailKey))!).product.price, 9999);
    await cacheRedis
      .multi()
      .hset(control, 'generation', randomUUID())
      .hdel(control, 'write:test-in-progress')
      .exec();
    const beforeStock = await cacheRedis.hget(control, 'generation');
    await request('/api/products');
    const stockChange = await request(`/api/admin/products/${relatedFixtures[1].id}`, 'PATCH', {
      stock: 0,
      version: 0,
    });
    assert.equal(stockChange.status, 200);
    assert.notEqual(await cacheRedis.hget(control, 'generation'), beforeStock);
    assert.equal(await cacheRedis.hlen(control), 1);
    const afterStock = await request('/api/products/related-main');
    assert.equal(afterStock.data.product.price, 8888);
    assert.ok(
      !afterStock.data.relatedProducts.some(
        (product: { id: string }) => product.id === relatedFixtures[1].id,
      ),
    );
    const freshShop = await request('/api/products');
    assert.equal(
      freshShop.data.products.find(
        (product: { id: string }) => product.id === relatedFixtures[1].id,
      )?.stock,
      0,
    );
    console.log(
      'Cache: separate filter/page keys, canonical queries, TTL 3600, warm hits, independent detail/related misses, corrupt JSON fallback, write bypass and stock invalidation passed.',
    );
    await Product.updateMany(
      { _id: { $in: relatedFixtures.slice(1, 6).map((product) => product._id) } },
      { $set: { premium: true } },
    );
    const homeCollections = [
      ['new', 'newArrival'],
      ['best', 'bestSeller'],
      ['premium', 'premium'],
    ] as const;
    const homeVersion = await cacheRedis.hget(control, 'generation');
    for (const [collection, flag] of homeCollections) {
      const first = await request(`/api/products/collections/${collection}`);
      assert.equal(first.status, 200, JSON.stringify(first.data));
      assert.equal(first.data.products.length, 4);
      assert.ok(
        first.data.products.every(
          (product: Record<string, unknown>) =>
            product[flag] === true && Number(product.stock) > 0 && product.sku === undefined,
        ),
      );
      assert.deepEqual((await request(`/api/products/collections/${collection}`)).data, first.data);
      const key = `${prefix}:${homeVersion}:home:${collection}${collection === 'best' ? ':all' : ''}`;
      assert.equal(JSON.parse((await cacheRedis.get(key))!).length, 4);
      assert.ok((await cacheRedis.ttl(key)) > 3500);
    }
    assert.deepEqual(
      (await request('/api/products/collections/best?category=charging')).data.products,
      [],
    );
    assert.equal((await request('/api/products/collections/best?category=invalid')).status, 400);
    const homepageHtml = await (await fetch(origin)).text();
    assert.ok(homepageHtml.includes('data-home-collection="new"'));
    assert.ok(homepageHtml.includes('data-home-collection="best"'));
    assert.ok(homepageHtml.includes('data-home-collection="premium"'));
    for (const label of [
      'Loading new arrivals',
      'Loading best sellers',
      'Loading premium products',
    ])
      assert.ok(homepageHtml.includes(label));
    for (const collection of ['new', 'best', 'premium'])
      assert.ok(homepageHtml.includes(`/shop?collection=${collection}`));
    if (process.env.PRODUCT_TEST_HOME_BROWSER_RUNNER) {
      const browser = await import(
        pathToFileURL(process.env.PRODUCT_TEST_HOME_BROWSER_RUNNER).href
      );
      await browser.default(origin);
    }
    const beforeHomeWrite = await cacheRedis.hget(control, 'generation');
    assert.equal(
      (
        await request(`/api/admin/products/${relatedFixtures[9].id}`, 'PATCH', {
          stock: 0,
          version: 0,
        })
      ).status,
      200,
    );
    const afterHomeWrite = await cacheRedis.hget(control, 'generation');
    assert.notEqual(beforeHomeWrite, afterHomeWrite);
    for (const [collection] of homeCollections) {
      const fresh = await request(`/api/products/collections/${collection}`);
      assert.ok(
        !fresh.data.products.some(
          (product: { id: string }) => product.id === relatedFixtures[9].id,
        ),
      );
      assert.ok(
        await cacheRedis.exists(
          `${prefix}:${afterHomeWrite}:home:${collection}${collection === 'best' ? ':all' : ''}`,
        ),
      );
    }
    await Product.deleteMany({ _id: { $in: relatedFixtures.map((product) => product._id) } });
    await cacheRedis.hset(control, 'generation', randomUUID());
    const emptyHomepage = await (await fetch(origin)).text();
    for (const [collection] of homeCollections) {
      assert.deepEqual(
        (await request(`/api/products/collections/${collection}`)).data.products,
        [],
      );
      assert.ok(!emptyHomepage.includes(`data-home-collection="${collection}"`));
    }
    console.log(
      'Homepage collections: separate APIs/caches, four flagged products, TTL, SSR/Suspense, links, category tabs, broad invalidation and empty-section hiding passed.',
    );
    console.log(
      'Related products: single response, brand/category ranking, max four, no duplicates, draft/stock exclusion, SSR and empty-section hiding passed.',
    );
    if (process.env.PRODUCT_TEST_RELATED_ONLY === 'true') return;
    assert.equal((await request('/api/admin/products', 'GET', undefined, '')).status, 401);
    assert.equal(
      (await request('/api/admin/products', 'POST', form(fields), userCookie)).status,
      403,
    );
    assert.equal(
      (
        await request(
          '/api/admin/products',
          'POST',
          form(fields),
          adminCookie,
          'https://wrong.example',
        )
      ).status,
      403,
    );
    assert.equal(
      (await request('/api/admin/products', 'POST', form({ ...fields, role: 'admin' }))).status,
      400,
    );
    console.log('Authentication, admin permission, CSRF and mass-assignment checks passed.');
    const created = await request('/api/admin/products', 'POST', form(fields));
    assert.equal(created.status, 201, JSON.stringify(created.data));
    const id = created.data.product.id;
    assert.equal(created.data.product.images.length, 5);
    assert.equal(created.data.product.version, 0);
    assert.equal((await request(`/api/admin/products/${id}`)).data.product.stock, 8);
    const listed = await request('/api/admin/products');
    assert.equal(listed.data.products.length, 1);
    if (process.env.PRODUCT_TEST_BROWSER_RUNNER) {
      const browser = await import(pathToFileURL(process.env.PRODUCT_TEST_BROWSER_RUNNER).href);
      await browser.default(origin, adminCookie);
    }
    const publicList = await request(
      '/api/products?category=Test+Chargers&brand=Test+Sony&connector=USB-C&maxPrice=2600&collection=best&sort=price-asc',
    );
    assert.equal(publicList.data.total, 1);
    assert.equal(publicList.data.products[0].sku, undefined);
    const html = await (await fetch(`${origin}/shop/test-chargers/test-sony?maxPrice=2600`)).text();
    assert.ok(html.includes('Integration 30W Charger'));
    assert.ok(
      !(
        await (await fetch(`${origin}/shop/test-chargers/test-sony?maxPrice=1000`)).text()
      ).includes('Integration 30W Charger'),
    );
    console.log('Create, admin reads, public filters and server-rendered results passed.');
    const updated = await request(
      `/api/admin/products/${id}`,
      'PUT',
      form(
        {
          ...fields,
          name: 'Integration Updated Charger',
          stock: 3,
          images: ['', ...created.data.product.images.slice(1)],
          version: 0,
        },
        [0],
      ),
    );
    assert.equal(updated.status, 200, JSON.stringify(updated.data));
    assert.equal(updated.data.product.slug, 'integration-updated-charger');
    assert.equal(updated.data.product.stock, 3);
    assert.equal(
      (await request(`/api/admin/products/${id}`, 'PUT', form({ ...fields, version: 0 }))).status,
      409,
    );
    const duplicate = await request('/api/admin/products', 'POST', form(fields));
    assert.equal(duplicate.status, 409);
    await writeFile(
      path.join(directory, 'cloudinary-controls.json'),
      JSON.stringify({ failUpload: true }),
    );
    assert.equal(
      (await request(`/api/admin/products/${id}`, 'PUT', form({ ...fields, version: 1 }, [0])))
        .status,
      400,
    );
    await writeFile(path.join(directory, 'cloudinary-controls.json'), '{}');
    assert.equal((await request(`/api/admin/products/${id}`)).data.product.stock, 3);
    const archived = await request(`/api/admin/products/${id}`, 'PATCH', {
      publication: 'Archived',
      version: 1,
    });
    assert.equal(archived.status, 200);
    assert.equal((await request('/api/products')).data.total, 0);
    assert.equal((await request('/api/products/integration-updated-charger')).status, 404);
    assert.equal((await request(`/api/admin/products/${id}?version=1`, 'DELETE')).status, 409);
    assert.equal((await request(`/api/admin/products/${id}?version=2`, 'DELETE')).status, 200);
    assert.equal((await request(`/api/admin/products/${id}`)).status, 404);
    const draft = await request(
      '/api/admin/products',
      'POST',
      form(
        { ...fields, name: 'Stock draft', sku: 'STOCK-001', publication: 'Draft', images: [] },
        [],
      ),
    );
    assert.equal(draft.status, 201);
    const draftId = draft.data.product.id;
    assert.equal(
      (await request(`/api/admin/products/${draftId}`, 'PATCH', { stock: -1, version: 0 })).status,
      400,
    );
    const adjusted = await request(`/api/admin/products/${draftId}`, 'PATCH', {
      stock: 2,
      version: 0,
    });
    assert.equal(adjusted.status, 200);
    assert.equal(adjusted.data.product.stock, 2);
    assert.equal((await request(`/api/admin/products/${draftId}?version=1`, 'DELETE')).status, 200);
    const pairMain = await request(
      '/api/admin/products',
      'POST',
      form({ ...fields, name: 'Pair Main', sku: 'PAIR-MAIN' }),
    );
    const pairTarget = await request(
      '/api/admin/products',
      'POST',
      form({ ...fields, name: 'Pair Target', sku: 'PAIR-TARGET' }),
    );
    const pairOther = await request(
      '/api/admin/products',
      'POST',
      form({ ...fields, name: 'Pair Other', sku: 'PAIR-OTHER' }),
    );
    assert.equal(pairMain.status, 201);
    assert.equal(pairTarget.status, 201);
    assert.equal(pairOther.status, 201);
    const mainId = pairMain.data.product.id;
    const targetId = pairTarget.data.product.id;
    const otherId = pairOther.data.product.id;
    const pairingUrl = `/api/admin/products/${mainId}/partner`;
    assert.equal(pairMain.data.product.partnerProduct, null);
    assert.equal(pairMain.data.product.partnerEnabled, false);
    assert.equal(
      (
        await request(
          pairingUrl,
          'PUT',
          { partnerProduct: targetId, partnerEnabled: true, version: 0 },
          userCookie,
        )
      ).status,
      403,
    );
    assert.equal(
      (
        await request(
          pairingUrl,
          'PUT',
          { partnerProduct: targetId, partnerEnabled: true, version: 0 },
          adminCookie,
          'https://wrong.example',
        )
      ).status,
      403,
    );
    assert.equal(
      (
        await request(pairingUrl, 'PUT', {
          partnerProduct: mainId,
          partnerEnabled: true,
          version: 0,
        })
      ).status,
      400,
    );
    assert.equal(
      (
        await request(pairingUrl, 'PUT', {
          partnerProduct: targetId,
          partnerEnabled: true,
          version: 0,
          role: 'admin',
        })
      ).status,
      400,
    );
    assert.equal(
      (
        await request(pairingUrl, 'PUT', {
          partnerProduct: new mongoose.Types.ObjectId().toString(),
          partnerEnabled: true,
          version: 0,
        })
      ).status,
      404,
    );
    const paired = await request(pairingUrl, 'PUT', {
      partnerProduct: targetId,
      partnerEnabled: true,
      version: 0,
    });
    assert.equal(paired.status, 200, JSON.stringify(paired.data));
    assert.equal(paired.data.product.partnerProduct, targetId);
    assert.equal(
      (await request(`/api/admin/products/${targetId}`)).data.product.partnerProduct,
      null,
    );
    assert.equal((await request('/api/products/pair-main')).data.partner.id, targetId);
    assert.ok(
      (await (await fetch(`${origin}/product/pair-main`)).text()).includes('Complete your setup'),
    );
    assert.equal(
      (await request(`/api/admin/products/${targetId}`, 'PATCH', { stock: 0, version: 0 })).status,
      200,
    );
    assert.equal((await request('/api/products/pair-main')).data.partner, null);
    assert.equal(
      (
        await request(pairingUrl, 'PUT', {
          partnerProduct: targetId,
          partnerEnabled: true,
          version: 1,
        })
      ).status,
      400,
    );
    assert.equal(
      (await request(`/api/admin/products/${targetId}`, 'PATCH', { stock: 8, version: 1 })).status,
      200,
    );
    assert.equal(
      (
        await request(`/api/admin/products/${targetId}`, 'PATCH', {
          publication: 'Archived',
          version: 2,
        })
      ).status,
      200,
    );
    assert.equal((await request('/api/products/pair-main')).data.partner, null);
    assert.ok(
      !(await (await fetch(`${origin}/product/pair-main`)).text()).includes('Complete your setup'),
    );
    assert.equal(
      (
        await request(`/api/admin/products/${targetId}`, 'PATCH', {
          publication: 'Published',
          version: 3,
        })
      ).status,
      200,
    );
    const disabled = await request(pairingUrl, 'PUT', {
      partnerProduct: targetId,
      partnerEnabled: false,
      version: 1,
    });
    assert.equal(disabled.status, 200);
    assert.equal(disabled.data.product.partnerProduct, targetId);
    assert.equal((await request('/api/products/pair-main')).data.partner, null);
    assert.equal(
      (
        await request(pairingUrl, 'PUT', {
          partnerProduct: null,
          partnerEnabled: false,
          version: 2,
        })
      ).status,
      200,
    );
    assert.equal(
      (
        await request(pairingUrl, 'PUT', {
          partnerProduct: otherId,
          partnerEnabled: true,
          version: 3,
        })
      ).status,
      200,
    );
    assert.equal(
      (
        await request(pairingUrl, 'PUT', {
          partnerProduct: targetId,
          partnerEnabled: true,
          version: 1,
        })
      ).status,
      409,
    );
    assert.equal((await request('/api/products/pair-main')).data.partner.id, otherId);
    assert.equal((await request(`/api/admin/products/${otherId}?version=0`, 'DELETE')).status, 200);
    const cleared = await request(`/api/admin/products/${mainId}`);
    assert.equal(cleared.data.product.partnerProduct, null);
    assert.equal(cleared.data.product.partnerEnabled, false);
    assert.equal((await request('/api/products/pair-main')).data.partner, null);
    if (process.env.PRODUCT_TEST_PAIR_BROWSER_RUNNER) {
      const browser = await import(
        pathToFileURL(process.env.PRODUCT_TEST_PAIR_BROWSER_RUNNER).href
      );
      await browser.default(origin, adminCookie, { mainId, targetId });
    }
    const latest = await request(`/api/admin/products/${mainId}`);
    assert.equal(
      (
        await request(
          `/api/admin/products/${mainId}?version=${latest.data.product.version}`,
          'DELETE',
        )
      ).status,
      200,
    );
    assert.equal(
      (await request(`/api/admin/products/${targetId}?version=4`, 'DELETE')).status,
      200,
    );
    console.log(
      'Pairing: save, reload, one-way reference, validation, pause/clear, replacement, unavailable partner hiding and delete cleanup passed.',
    );
    const events = (await readFile(path.join(directory, 'cloudinary-events.jsonl'), 'utf8'))
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line));
    assert.ok(events.filter((event) => event.operation === 'upload').every((event) => event.webp));
    assert.ok(events.filter((event) => event.operation === 'destroy').length >= 11);
    console.log(
      'Update, stale edit/delete conflicts, duplicate rollback, upload failure, archive, delete and image cleanup passed.',
    );
  } finally {
    if (web && web.exitCode == null) {
      web.kill();
      await new Promise((resolve) => web!.once('exit', resolve));
    }
    if (mongoose.connection.name === databaseName) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
    if (cacheRedis) {
      let cursor = '0';
      do {
        const result = await cacheRedis.scan(
          cursor,
          'MATCH',
          `ab:${databaseName}:products:cache:v1:*`,
          'COUNT',
          100,
        );
        cursor = result[0];
        if (result[1].length) await cacheRedis.del(...result[1]);
      } while (cursor !== '0');
      cacheRedis.disconnect();
    }
    if (development) {
      const generated = await readFile('next-env.d.ts', 'utf8');
      await writeFile('next-env.d.ts', generated.replaceAll('./.next-products-test/', './.next/'));
      const config = JSON.parse(await readFile('tsconfig.json', 'utf8'));
      config.include = config.include.filter(
        (entry: string) => !entry.startsWith('.next-products-test/'),
      );
      const prettier = await import('prettier');
      await writeFile(
        'tsconfig.json',
        await prettier.format(JSON.stringify(config), {
          ...(await prettier.resolveConfig('tsconfig.json')),
          parser: 'json',
        }),
      );
    }
  }
}

run().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
