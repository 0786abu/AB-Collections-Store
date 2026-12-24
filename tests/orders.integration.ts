import assert from 'node:assert/strict';
import type { AdminCustomer } from '../src/components/admin/lib/types';
import { randomUUID, randomBytes } from 'node:crypto';
import { spawn, type ChildProcess } from 'node:child_process';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import net from 'node:net';
import path from 'node:path';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server-core';
import Redis from 'ioredis';
import Stripe from 'stripe';
import User from '../src/backend/models/User';
import Product from '../src/backend/models/Product';
import Cart from '../src/backend/models/Cart';
import Coupon from '../src/backend/models/Coupon';
import Order from '../src/backend/models/Order';
import Review from '../src/backend/models/Review';
import Wishlist from '../src/backend/models/Wishlist';
import StockAdjustment from '../src/backend/models/StockAdjustment';
import type { StockAdjustment as StockAdjustmentData } from '../src/components/admin/lib/types';
import type { WishlistProduct } from '../src/types';
import type { ProductReview } from '../src/redux/slices/reviewSlice';
import { createToken } from '../src/backend/utils/token';
import type { Order as PublicOrder, Address, CartLine } from '../src/types';

async function run() {
  const namespace = 'orders_test_' + randomUUID().replaceAll('-', '');
  const directory = await mkdtemp(path.join(tmpdir(), 'ab-orders-'));
  const replica = await MongoMemoryReplSet.create({
    binary: {
      systemBinary:
        process.env.MONGOD_TEST_BINARY || 'C:/Program Files/MongoDB/Server/7.0/bin/mongod.exe',
      version: '7.0.14',
    },
    instanceOpts: [{ launchTimeout: 120000 }],
    replSet: { count: 1, storageEngine: 'wiredTiger' },
  });
  const uri = replica.getUri(namespace);
  const socket = net.createServer();
  await new Promise<void>((resolve) => socket.listen(0, '127.0.0.1', resolve));
  const port = (socket.address() as net.AddressInfo).port;
  await new Promise<void>((resolve) => socket.close(() => resolve()));
  const origin =
    (process.env.ORDER_TEST_PRODUCTION === 'true' ? 'http://localhost:' : 'http://127.0.0.1:') +
    port;
  process.env.JWT_SECRET = randomBytes(48).toString('hex');
  const webhookSecret = 'whsec_isolated_order_tests';
  let web: ChildProcess | undefined;
  let redis: Redis | undefined;
  let log = '';
  try {
    await mongoose.connect(uri);
    await Promise.all([User.init(), Product.init(), Cart.init(), Coupon.init(), Order.init()]);
    redis = new Redis(process.env.REDIS_AUTH_URL!, {
      maxRetriesPerRequest: 1,
      retryStrategy: () => null,
    });
    redis.on('error', () => {});
    const user = await User.create({
      name: 'Checkout user',
      email: 'order@example.invalid',
      password: 'unused',
      emailVerified: true,
    });
    const admin = await User.create({
      name: 'Checkout admin',
      email: 'admin@example.invalid',
      password: 'unused',
      emailVerified: true,
      role: 'admin',
    });
    const other = await User.create({
      name: 'Other user',
      email: 'other@example.invalid',
      password: 'unused',
      emailVerified: true,
    });
    const sessionCookieName =
      process.env.ORDER_TEST_PRODUCTION === 'true' ? '__Host-ab-session' : 'ab-session';
    const userCookie = sessionCookieName + '=' + (await createToken(user.id, 0, 'user')).token;
    const adminCookie = sessionCookieName + '=' + (await createToken(admin.id, 0, 'admin')).token;
    const otherCookie = sessionCookieName + '=' + (await createToken(other.id, 0, 'user')).token;
    const testEnvironment: NodeJS.ProcessEnv = {
      ...process.env,
      NODE_ENV: process.env.ORDER_TEST_PRODUCTION === 'true' ? 'production' : 'development',
      ORDER_TEST: 'true',
      MONGODB_URI: uri,
      APP_ENV: namespace,
      APP_ORIGIN: origin,
      ORDER_TEST_STRIPE_DIR: directory,
      STRIPE_SECRET_KEY: 'sk_test_isolated',
      NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: 'pk_test_isolated',
      STRIPE_WEBHOOK_SECRET: webhookSecret,
      STRIPE_CURRENCY: 'pkr',
    };
    if (
      process.env.ORDER_TEST_PRODUCTION === 'true' &&
      process.env.ORDER_TEST_REUSE_BUILD !== 'true'
    ) {
      console.log('Building isolated production server for browser verification.');
      const build = spawn(
        process.execPath,
        ['node_modules/next/dist/bin/next', 'build', '--webpack'],
        { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'], env: testEnvironment },
      );
      build.stdout?.on('data', (chunk) => {
        log = (log + chunk).slice(-12000);
      });
      build.stderr?.on('data', (chunk) => {
        log = (log + chunk).slice(-12000);
      });
      assert.equal(
        await new Promise((resolve) => build.once('exit', resolve)),
        0,
        'Isolated production build should pass.',
      );
      console.log('Isolated production build passed.');
    }
    web = spawn(
      process.execPath,
      [
        '--require',
        path.resolve('tests/stripe-mock.cjs'),
        'node_modules/next/dist/bin/next',
        ...(process.env.ORDER_TEST_PRODUCTION === 'true' ? ['start'] : ['dev', '--webpack']),
        '--hostname',
        '127.0.0.1',
        '--port',
        String(port),
      ],
      {
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe'],
        env: testEnvironment,
      },
    );
    web.stdout?.on('data', (chunk) => {
      log = (log + chunk).slice(-12000);
    });
    web.stderr?.on('data', (chunk) => {
      log = (log + chunk).slice(-12000);
    });
    let ready = false;
    for (let n = 0; n < 120; n++) {
      try {
        if ((await fetch(origin + '/login')).ok) {
          ready = true;
          break;
        }
      } catch {}
      await new Promise((resolve) => setTimeout(resolve, 300));
    }
    assert.ok(ready, 'Isolated Next server should start.');
    type Payload = {
      success: boolean;
      customers: AdminCustomer[];
      customer: AdminCustomer;
      error?: string;
      message?: string;
      order: PublicOrder;
      orders: PublicOrder[];
      addresses: Address[];
      lines: CartLine[];
      version: number;
      summary: { total: number; totalOrders: number; orderValue: number };
      page: number;
      pages: number;
      clientSecret?: string;
      reviews: ProductReview[];
      products: WishlistProduct[];
      product: WishlistProduct & { version: number };
      adjustment: StockAdjustmentData;
      adjustments: StockAdjustmentData[];
      ids: string[];
      totalSaved: number;
      review: ProductReview;
      total: number;
      average: number;
      stars: number[];
    };
    async function request(
      url: string,
      method = 'GET',
      body?: object,
      cookie = userCookie,
      requestOrigin = origin,
    ) {
      const result = await fetch(origin + url, {
        method,
        redirect: 'manual',
        headers: {
          cookie,
          origin: requestOrigin,
          ...(body ? { 'content-type': 'application/json' } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      return { status: result.status, data: (await result.json()) as Payload };
    }
    const address = {
      id: '',
      label: 'Home',
      name: 'Checkout buyer',
      phone: '03001234567',
      street: 'House 10 Main Road',
      city: 'Lahore',
      province: 'Punjab',
      postcode: '54000',
      isDefault: false,
    };
    if (process.env.ORDER_TEST_CUSTOMERS_ONLY === 'true') {
      await User.collection.updateOne({ _id: other._id }, { $unset: { addresses: 1 } });
      assert.equal((await request('/api/admin/customers', 'GET', undefined, '')).status, 401);
      assert.equal((await request('/api/admin/customers')).status, 403);
      const list = await request('/api/admin/customers', 'GET', undefined, adminCookie);
      assert.equal(list.status, 200);
      assert.equal(list.data.customers.length, 2);
      assert.ok(list.data.customers.every((customer) => customer.id !== admin.id));
      assert.ok(!JSON.stringify(list.data.customers).includes('password'));
      assert.ok(!JSON.stringify(list.data.customers).includes('tokenVersion'));
      assert.equal(
        (await request('/api/admin/customers?page=-1', 'GET', undefined, adminCookie)).status,
        400,
      );
      const disposable = await User.create({
        name: 'Disposable customer',
        email: 'delete@example.invalid',
        password: 'unused-test-password',
        emailVerified: true,
      });
      const disposableCookie =
        sessionCookieName + '=' + (await createToken(disposable.id, 0, 'user')).token;
      await Cart.create({ user: disposable._id, items: [] });
      const endpoint = '/api/admin/customers/' + disposable.id;
      assert.equal((await request(endpoint)).status, 403);
      assert.equal((await request(endpoint, 'GET', undefined, '')).status, 401);
      const emptyDetail = await request(endpoint, 'GET', undefined, adminCookie);
      assert.equal(emptyDetail.status, 200);
      assert.equal(emptyDetail.data.customer.avatar, '');
      assert.equal(emptyDetail.data.summary.totalOrders, 0);
      assert.deepEqual(emptyDetail.data.orders, []);
      assert.equal(
        (await request(endpoint + '?page=-1', 'GET', undefined, adminCookie)).status,
        400,
      );
      assert.equal(
        (await request('/api/admin/customers/' + admin.id, 'GET', undefined, adminCookie)).status,
        404,
      );
      assert.equal((await request(endpoint, 'PATCH', { active: false, version: 0 })).status, 403);
      assert.equal(
        (
          await request(
            endpoint,
            'PATCH',
            { active: false, version: 0, role: 'admin' },
            adminCookie,
          )
        ).status,
        400,
      );
      assert.equal(
        (
          await request(
            endpoint,
            'PATCH',
            { active: false, version: 0 },
            adminCookie,
            'https://other.invalid',
          )
        ).status,
        403,
      );
      assert.equal(
        (
          await request(
            '/api/admin/customers/' + admin.id,
            'PATCH',
            { active: false, version: 0 },
            adminCookie,
          )
        ).status,
        400,
      );
      const inactive = await request(endpoint, 'PATCH', { active: false, version: 0 }, adminCookie);
      assert.equal(inactive.status, 200);
      assert.equal(inactive.data.customer.active, false);
      assert.equal((await request('/api/cart', 'GET', undefined, disposableCookie)).status, 401);
      const active = await request(
        endpoint,
        'PATCH',
        { active: true, version: inactive.data.customer.version },
        adminCookie,
      );
      assert.equal(active.status, 200);
      assert.equal(active.data.customer.active, true);
      assert.equal((await request('/api/cart', 'GET', undefined, disposableCookie)).status, 401);
      assert.equal(
        (await request(endpoint + '?version=0', 'DELETE', undefined, adminCookie)).status,
        409,
      );
      const history = await Order.create({
        user: disposable._id,
        checkoutKey: randomUUID(),
        phase: 'confirmed',
        status: 'Order placed',
        items: [
          {
            kind: 'product',
            quantity: 1,
            products: [
              {
                product: new mongoose.Types.ObjectId(),
                catalogId: 'historical-test',
                name: 'Historical product',
                category: 'Test',
                slug: 'historical-test',
                image: '/images/products/test.webp',
                price: 1000,
              },
            ],
          },
        ],
        subtotal: 1000,
        total: 1000,
        delivery: 0,
        deliveryMethod: 'Collection',
        address,
        email: disposable.email,
        payment: { method: 'Cash on delivery', amount: 100000 },
      });
      await Order.updateOne(
        { _id: history._id },
        { $set: { phase: 'pending', 'payment.method': 'Stripe' } },
      );
      assert.equal(
        (
          await request(
            endpoint + '?version=' + active.data.customer.version,
            'DELETE',
            undefined,
            adminCookie,
          )
        ).status,
        409,
      );
      assert.ok(await User.findById(disposable.id));
      const pendingDetail = await request(endpoint, 'GET', undefined, adminCookie);
      assert.equal(pendingDetail.data.summary.totalOrders, 1);
      assert.equal(pendingDetail.data.summary.orderValue, 0);
      await Order.updateOne(
        { _id: history._id },
        { $set: { phase: 'confirmed', 'payment.method': 'Cash on delivery' } },
      );
      const snapshot = history.toObject();
      await Order.create(
        Array.from({ length: 11 }, (_, index) => ({
          ...snapshot,
          _id: new mongoose.Types.ObjectId(),
          checkoutKey: randomUUID(),
          phase: index === 0 ? ('cancelled' as const) : ('confirmed' as const),
          status: index === 0 ? ('Cancelled' as const) : ('Order placed' as const),
        })),
      );
      const detail = await request(endpoint, 'GET', undefined, adminCookie);
      assert.equal(detail.data.summary.totalOrders, 12);
      assert.equal(detail.data.summary.orderValue, 11000);
      assert.equal(detail.data.orders.length, 10);
      assert.equal(detail.data.pages, 2);
      assert.ok(detail.data.orders.every((order) => !('password' in order)));
      const secondPage = await request(endpoint + '?page=2', 'GET', undefined, adminCookie);
      assert.equal(secondPage.data.orders.length, 2);
      assert.equal(
        new Set([...detail.data.orders, ...secondPage.data.orders].map((order) => order.id)).size,
        12,
      );
      if (process.env.CUSTOMER_BROWSER_RUNNER) {
        const runner = spawn(process.execPath, [process.env.CUSTOMER_BROWSER_RUNNER], {
          windowsHide: true,
          stdio: 'inherit',
          env: {
            ...process.env,
            CUSTOMER_TEST_ORIGIN: origin,
            CUSTOMER_TEST_COOKIE: adminCookie,
            CUSTOMER_TEST_ID: disposable.id,
          },
        });
        assert.equal(await new Promise((resolve) => runner.once('exit', resolve)), 0);
      }
      const deleted = await request(
        endpoint + '?version=' + active.data.customer.version,
        'DELETE',
        undefined,
        adminCookie,
      );
      assert.equal(deleted.status, 200, JSON.stringify(deleted.data));
      assert.equal(await User.findById(disposable.id), null);
      assert.equal(await Cart.findOne({ user: disposable._id }), null);
      assert.ok(await Order.findById(history.id));
      assert.equal(
        (await request('/api/admin/customers', 'GET', undefined, adminCookie)).data.customers
          .length,
        2,
      );
      console.log(
        'PASS customers: real listing, safe fields, admin permissions, activation/deactivation, revoked sessions, version conflicts, pending-payment deletion block, cart cleanup and preserved order history.',
      );
      return;
    }
    const fixtures = await Product.create(
      (process.env.ORDER_TEST_WISHLIST_ONLY === 'true'
        ? Array.from({ length: 15 }, (_, i) => i)
        : [0, 1, 2]
      ).map((i) => ({
        name: 'Checkout product ' + i,
        ...(process.env.ORDER_TEST_REVIEWS_ONLY === 'true' && i === 0
          ? { legacyId: 'review-test-product' }
          : process.env.ORDER_TEST_WISHLIST_ONLY === 'true' && i === 0
            ? { legacyId: 'wishlist-test-product' }
            : {}),
        shortName: 'Product ' + i,
        sku: 'ORDER-' + i,
        brand: 'Test',
        category:
          process.env.ORDER_TEST_WISHLIST_ONLY === 'true' && i % 3 === 0 ? 'Cases' : 'Chargers',
        price: process.env.ORDER_TEST_WISHLIST_ONLY === 'true' ? 1000 + i : 1000,
        ...(i === 1 ? { originalPrice: 1200 } : {}),
        stock: process.env.ORDER_TEST_WISHLIST_ONLY === 'true' && i === 1 ? 0 : 40,
        publication: 'Published' as const,
        description: 'Isolated order fixture',
        bundleEligible: true,
        images: Array.from({ length: 5 }, () => ({ url: '/images/products/test.webp' })),
      })),
    );

    if (process.env.ORDER_TEST_REVIEWS_ONLY === 'true') {
      const product = fixtures[0];
      const endpoint = '/reviews?product=review-test-product';
      const values = {
        productId: product.id,
        rating: 5,
        title: 'Works very well',
        message: 'A useful and reliable everyday product.',
      };
      assert.equal((await request('/api' + endpoint)).status, 200);
      assert.equal((await request('/api/reviews?product=' + product.id + '&page=0')).status, 400);
      assert.equal((await request('/api/reviews?product=missing-product')).status, 404);
      assert.equal((await request('/api/reviews', 'POST', values, '')).status, 401);
      assert.equal(
        (await request('/api/reviews', 'POST', values, userCookie, 'https://other.invalid')).status,
        403,
      );
      assert.equal((await request('/api/reviews', 'POST', { ...values, rating: 6 })).status, 400);
      assert.equal(
        (await request('/api/reviews', 'POST', { ...values, user: other.id })).status,
        400,
      );
      assert.equal((await request('/api/reviews', 'POST', values)).status, 403);
      const order = await Order.create({
        user: user._id,
        checkoutKey: randomUUID(),
        phase: 'pending',
        status: 'Order placed',
        items: [
          {
            kind: 'bundle',
            quantity: 1,
            products: [0, 1].map((i) => ({
              product: fixtures[i]._id,
              catalogId: fixtures[i].id,
              name: fixtures[i].name,
              category: fixtures[i].category,
              slug: fixtures[i].slug,
              image: fixtures[i].images[0].url,
              price: 1000,
            })),
          },
        ],
        subtotal: 2000,
        delivery: 0,
        total: 2000,
        deliveryMethod: 'Standard',
        address: {
          name: 'Buyer',
          phone: '03001234567',
          street: 'Street 1',
          city: 'Lahore',
          province: 'Punjab',
        },
        email: user.email,
        payment: { method: 'Cash on delivery', amount: 200000 },
      });
      assert.equal((await request('/api/reviews', 'POST', values)).status, 403);
      await Order.updateOne(
        { _id: order._id },
        { $set: { phase: 'confirmed', status: 'Cancelled' } },
      );
      assert.equal((await request('/api/reviews', 'POST', values)).status, 403);
      await Order.updateOne({ _id: order._id }, { $set: { status: 'Order placed' } });
      assert.equal((await request('/api/reviews', 'POST', values, otherCookie)).status, 403);
      const created = await request('/api/reviews', 'POST', values);
      assert.equal(created.status, 201, JSON.stringify(created.data));
      assert.equal(created.data.review.name, user.name);
      assert.equal('user' in created.data.review, false);
      assert.equal('order' in created.data.review, false);
      assert.equal(
        (await request('/api/reviews', 'POST', { ...values, productId: 'review-test-product' }))
          .status,
        409,
      );
      const parallel = await Promise.all(
        [0, 1].map(() => request('/api/reviews', 'POST', { ...values, productId: fixtures[1].id })),
      );
      assert.deepEqual(parallel.map((result) => result.status).sort(), [201, 409]);
      for (let i = 0; i < 7; i++)
        await Review.create({
          product: product._id,
          user: new mongoose.Types.ObjectId(),
          order: order._id,
          name: 'Review customer ' + i,
          rating: 4,
          title: 'Review ' + i,
          message: 'A genuine customer experience for testing pagination.',
        });
      const first = await request('/api' + endpoint);
      const second = await request('/api' + endpoint + '&page=2');
      assert.equal(first.data.total, 8);
      assert.equal(first.data.reviews.length, 6);
      assert.equal(second.data.reviews.length, 2);
      assert.equal(first.data.average, 4.125);
      assert.deepEqual(first.data.stars, [0, 0, 0, 7, 1]);
      assert.equal(
        new Set([...first.data.reviews, ...second.data.reviews].map((review) => review.id)).size,
        8,
      );
      const adminEndpoint = '/api/admin/products/' + product.id + '/reviews';
      assert.equal((await request(adminEndpoint, 'GET', undefined, '')).status, 401);
      assert.equal((await request(adminEndpoint, 'GET', undefined, userCookie)).status, 403);
      assert.equal((await request(adminEndpoint, 'GET', undefined, adminCookie)).data.total, 8);
      await Product.updateOne({ _id: product._id }, { $set: { publication: 'Draft' } });
      assert.equal((await request('/api' + endpoint)).status, 404);
      assert.equal((await request(adminEndpoint, 'GET', undefined, adminCookie)).data.total, 8);
      await Product.updateOne({ _id: product._id }, { $set: { publication: 'Published' } });
      assert.equal((await request('/api/reviews?product=' + fixtures[2].id)).data.total, 0);
      console.log(
        'PASS reviews: public/admin pagination, safe fields, confirmed single/bundle ownership, rejected non-buyers/pending/cancelled orders, validation, origin checks, concurrent duplicates and private drafts.',
      );
      if (process.env.REVIEW_BROWSER_RUNNER) {
        const snapshot = order.toObject();
        const { _id: oldOrderId, ...rest } = snapshot;
        await Order.create({
          ...rest,
          user: other._id,
          checkoutKey: randomUUID(),
          phase: 'confirmed',
          status: 'Order placed',
        });
        const runner = spawn(process.execPath, [process.env.REVIEW_BROWSER_RUNNER], {
          windowsHide: true,
          stdio: 'inherit',
          env: {
            ...process.env,
            REVIEW_TEST_ORIGIN: origin,
            REVIEW_ADMIN_COOKIE: adminCookie,
            REVIEW_USER_COOKIE: otherCookie,
            REVIEW_TEST_ID: product.id,
            REVIEW_TEST_SLUG: product.slug,
          },
        });
        assert.equal(await new Promise((resolve) => runner.once('exit', resolve)), 0);
      }
      return;
    }

    if (process.env.ORDER_TEST_WISHLIST_ONLY === 'true') {
      await Wishlist.init();
      const endpoint = '/api/wishlist';
      const value = { productId: 'wishlist-test-product' };
      assert.equal((await request(endpoint, 'GET', undefined, '')).status, 401);
      assert.equal((await request(endpoint, 'POST', value, '')).status, 401);
      assert.equal((await request(endpoint, 'DELETE', value, '')).status, 401);
      assert.equal((await request(endpoint + '?page=0')).status, 400);
      assert.equal((await request(endpoint + '?sort=unsafe')).status, 400);
      assert.equal((await request(endpoint, 'POST', { ...value, user: other.id })).status, 400);
      assert.equal(
        (await request(endpoint, 'POST', value, userCookie, 'https://other.invalid')).status,
        403,
      );
      assert.equal((await request(endpoint, 'POST', { productId: 'missing-product' })).status, 404);
      const created = await request(endpoint, 'POST', value);
      assert.equal(created.status, 201, JSON.stringify(created.data));
      assert.equal(created.data.product.id, 'wishlist-test-product');
      assert.equal(created.data.product.images.length, 5);
      assert.equal('description' in created.data.product, false);
      assert.equal('user' in created.data, false);
      assert.equal('sku' in created.data.product, false);
      assert.equal((await request(endpoint, 'POST', { productId: fixtures[0].id })).status, 200);
      assert.equal(await Wishlist.countDocuments({ user: user._id }), 1);
      const duplicate = await Promise.all(
        [0, 1].map(() => request(endpoint, 'POST', { productId: fixtures[1].id })),
      );
      assert.deepEqual(duplicate.map((result) => result.status).sort(), [200, 201]);
      for (const fixture of fixtures.slice(2))
        assert.equal((await request(endpoint, 'POST', { productId: fixture.id })).status, 201);
      const first = await request(endpoint);
      const second = await request(endpoint + '?page=2');
      assert.equal(first.data.total, 15);
      assert.equal(first.data.totalSaved, 15);
      assert.equal(first.data.products.length, 12);
      assert.equal(second.data.products.length, 3);
      assert.equal(
        new Set([...first.data.products, ...second.data.products].map((product) => product.id))
          .size,
        15,
      );
      assert.equal(first.data.ids.length, 15);
      assert.equal((await request(endpoint + '?idsOnly=1')).data.products, undefined);
      assert.equal((await request(endpoint, 'GET', undefined, otherCookie)).data.total, 0);
      assert.equal((await request(endpoint, 'POST', value, otherCookie)).status, 201);
      assert.equal(
        (await request(endpoint, 'DELETE', { productId: fixtures[1].id }, otherCookie)).status,
        200,
      );
      assert.ok(await Wishlist.exists({ user: user._id, product: fixtures[1]._id }));
      assert.equal(
        (await request(endpoint, 'DELETE', value, userCookie, 'https://other.invalid')).status,
        403,
      );
      assert.equal((await request(endpoint + '?category=protection')).data.total, 5);
      assert.equal((await request(endpoint + '?category=charging')).data.total, 10);
      const sorted = await request(endpoint + '?sort=price');
      assert.equal(sorted.data.products[0].id, 'wishlist-test-product');
      await Product.updateOne({ _id: fixtures[0]._id }, { $set: { price: 777 } });
      assert.equal((await request(endpoint + '?sort=price')).data.products[0].price, 777);
      await Product.updateOne({ _id: fixtures[14]._id }, { $set: { publication: 'Draft' } });
      assert.equal((await request(endpoint)).data.total, 14);
      await Product.updateOne({ _id: fixtures[14]._id }, { $set: { publication: 'Published' } });
      await Product.deleteOne({ _id: fixtures[13]._id });
      assert.equal((await request(endpoint)).data.total, 14);
      assert.equal((await request(endpoint, 'DELETE', { productId: fixtures[13].id })).status, 200);
      assert.equal(await Wishlist.countDocuments({ user: user._id }), 14);
      const guest = await fetch(origin + '/wishlist', { redirect: 'manual' });
      assert.ok([302, 307].includes(guest.status));
      console.log(
        'PASS wishlist: authenticated ownership, strict reference-only input, duplicate/concurrent saves, live product population, 12-item pages, all membership IDs, filters/sorting, hidden/deleted products and protected page.',
      );
      if (process.env.WISHLIST_BROWSER_RUNNER) {
        const runner = spawn(process.execPath, [process.env.WISHLIST_BROWSER_RUNNER], {
          windowsHide: true,
          stdio: 'inherit',
          env: {
            ...process.env,
            WISHLIST_TEST_ORIGIN: origin,
            WISHLIST_USER_COOKIE: userCookie,
            WISHLIST_TEST_SLUG: fixtures[0].slug,
          },
        });
        assert.equal(await new Promise((resolve) => runner.once('exit', resolve)), 0);
      }
      return;
    }

    if (process.env.ORDER_TEST_STOCK_ONLY === 'true') {
      await StockAdjustment.init();
      const endpoint = '/api/admin/inventory';
      const product = fixtures[0];
      const values = {
        productId: product.id,
        version: 0,
        delta: 5,
        reason: 'Restock',
        note: 'New delivery',
      };
      assert.equal((await request(endpoint, 'GET', undefined, '')).status, 401);
      assert.equal((await request(endpoint, 'POST', values, '')).status, 401);
      assert.equal((await request(endpoint)).status, 403);
      assert.equal((await request(endpoint, 'POST', values)).status, 403);
      assert.equal(
        (await request(endpoint + '?page=0', 'GET', undefined, adminCookie)).status,
        400,
      );
      assert.equal(
        (await request(endpoint, 'POST', values, adminCookie, 'https://other.invalid')).status,
        403,
      );
      for (const invalid of [
        { ...values, delta: 0 },
        { ...values, delta: 1.5 },
        { ...values, beforeStock: 999 },
        { ...values, reason: 'Damage' },
        { ...values, delta: -50, reason: 'Stock removal' },
      ])
        assert.equal((await request(endpoint, 'POST', invalid, adminCookie)).status, 400);
      assert.equal(await StockAdjustment.countDocuments(), 0);
      assert.equal((await Product.findById(product.id))!.stock, 40);
      const warm = await request('/api/products/' + product.slug);
      assert.equal(warm.status, 200);
      const control = 'ab:' + namespace + ':products:cache:v1:control';
      const generation = await redis.hget(control, 'generation');
      const saved = await request(endpoint, 'POST', values, adminCookie);
      assert.equal(saved.status, 201, JSON.stringify(saved.data));
      assert.equal(saved.data.product.stock, 45);
      assert.equal(saved.data.product.version, 1);
      assert.equal(saved.data.adjustment.beforeStock, 40);
      assert.equal(saved.data.adjustment.afterStock, 45);
      assert.equal(saved.data.adjustment.by, admin.name);
      assert.ok(!Number.isNaN(Date.parse(saved.data.adjustment.date)));
      assert.notEqual(await redis.hget(control, 'generation'), generation);
      assert.equal((await request('/api/products/' + product.slug)).data.product.stock, 45);
      assert.equal((await request(endpoint, 'POST', values, adminCookie)).status, 409);
      assert.equal(await StockAdjustment.countDocuments(), 1);
      const race = await Promise.all(
        [2, 3].map((delta) =>
          request(endpoint, 'POST', { ...values, version: 1, delta }, adminCookie),
        ),
      );
      assert.deepEqual(race.map((result) => result.status).sort(), [201, 409]);
      const current = (await Product.findById(product.id))!;
      assert.ok([47, 48].includes(current.stock));
      const removal = await request(
        endpoint,
        'POST',
        { ...values, version: current.__v, delta: -1, reason: 'Damage' },
        adminCookie,
      );
      assert.equal(removal.status, 201);
      assert.equal(removal.data.adjustment.beforeStock, current.stock);
      assert.equal(removal.data.adjustment.afterStock, current.stock - 1);
      const beforeFailure = (await Product.findById(product.id))!;
      const recordsBefore = await StockAdjustment.countDocuments();
      await mongoose.connection.db!.command({
        collMod: StockAdjustment.collection.name,
        validator: { reason: { $eq: 'reject-in-test' } },
        validationLevel: 'strict',
      });
      const failed = await request(
        endpoint,
        'POST',
        { ...values, version: beforeFailure.__v },
        adminCookie,
      );
      await mongoose.connection.db!.command({
        collMod: StockAdjustment.collection.name,
        validator: {},
      });
      assert.equal(failed.status, 503);
      assert.equal((await Product.findById(product.id))!.stock, beforeFailure.stock);
      assert.equal((await Product.findById(product.id))!.__v, beforeFailure.__v);
      assert.equal(await StockAdjustment.countDocuments(), recordsBefore);
      for (let i = 0; i < 11; i++)
        assert.equal(
          (
            await request(
              endpoint,
              'POST',
              { ...values, productId: fixtures[1].id, version: i, delta: 1 },
              adminCookie,
            )
          ).status,
          201,
        );
      assert.equal(
        (
          await request(
            endpoint,
            'POST',
            { ...values, productId: fixtures[2].id, delta: 1 },
            adminCookie,
          )
        ).status,
        201,
      );
      await Product.deleteOne({ _id: fixtures[2]._id });
      const first = await request(endpoint, 'GET', undefined, adminCookie);
      const second = await request(endpoint + '?page=2', 'GET', undefined, adminCookie);
      assert.equal(first.data.total, 15);
      assert.equal(first.data.adjustments.length, 10);
      assert.equal(second.data.adjustments.length, 5);
      assert.equal(
        new Set([...first.data.adjustments, ...second.data.adjustments].map((entry) => entry.id))
          .size,
        15,
      );
      assert.equal(
        (await request(endpoint + '?productId=' + product.id, 'GET', undefined, adminCookie)).data
          .total,
        3,
      );
      assert.equal(
        (await request(endpoint + '?productId=' + fixtures[2].id, 'GET', undefined, adminCookie))
          .data.adjustments[0].productName,
        fixtures[2].name,
      );
      console.log(
        'PASS stock adjustments: admin permissions, validation, date/reason/before/after records, no duplicate/lost updates, transaction rollback, product-cache invalidation, pagination and retained deleted-product history.',
      );
      if (process.env.STOCK_BROWSER_RUNNER) {
        const stock = (await Product.findById(product.id))!.stock;
        const runner = spawn(process.execPath, [process.env.STOCK_BROWSER_RUNNER], {
          windowsHide: true,
          stdio: 'inherit',
          env: {
            ...process.env,
            STOCK_TEST_ORIGIN: origin,
            STOCK_ADMIN_COOKIE: adminCookie,
            STOCK_PRODUCT_NAME: product.name,
            STOCK_PRODUCT_ID: product.id,
            STOCK_BEFORE: String(stock),
          },
        });
        assert.equal(await new Promise((resolve) => runner.once('exit', resolve)), 0);
      }
      return;
    }
    const coupon = await Coupon.create({
      code: 'ORDER10',
      percent: 10,
      minimumEligible: 0,
      usageLimit: 100,
      perCustomer: 1,
    });
    async function add(i = 0) {
      const result = await request('/api/cart', 'POST', {
        operation: 'add',
        kind: 'product',
        productIds: [fixtures[i].id],
        quantity: 1,
      });
      assert.equal(result.status, 200, JSON.stringify(result.data));
      return result.data;
    }
    async function values(payment: 'Cash on delivery' | 'Stripe' = 'Cash on delivery') {
      const cart = (await request('/api/cart')).data;
      return {
        checkoutKey: randomUUID(),
        cartVersion: cart.version,
        expectedTotal: Math.round((cart.summary.total + 250) * 100),
        address,
        saveAddress: true,
        shipping: 'standard',
        payment,
        agreed: true,
      };
    }
    assert.equal((await request('/api/orders', 'GET', undefined, '')).status, 401);
    assert.equal((await request('/api/admin/orders')).status, 403);
    const saved = await request('/api/addresses', 'POST', address);
    assert.equal(saved.status, 200, JSON.stringify(saved.data));
    assert.equal(saved.data.addresses[0].isDefault, true);
    assert.equal(
      (
        await request(
          '/api/addresses',
          'POST',
          { ...address, id: saved.data.addresses[0].id },
          otherCookie,
        )
      ).status,
      404,
    );
    await add();
    await add(1);
    assert.equal(
      (
        await request('/api/cart', 'POST', {
          operation: 'add',
          kind: 'bundle',
          productIds: [fixtures[0].id, fixtures[2].id],
          quantity: 1,
        })
      ).status,
      200,
    );
    let cart = (await request('/api/cart')).data;
    assert.equal(
      (
        await request('/api/cart', 'POST', {
          operation: 'coupon',
          code: 'ORDER10',
          version: cart.version,
        })
      ).status,
      200,
    );
    const input = await values();
    assert.equal(
      (await request('/api/orders', 'POST', { ...input, expectedTotal: 1 })).status,
      409,
    );
    assert.equal(await Order.countDocuments(), 0);
    const checkout = await request('/api/orders', 'POST', input);
    assert.equal(checkout.status, 200, JSON.stringify(checkout.data));
    const id = checkout.data.order.id;
    const savedOrder = await Order.collection.findOne({ _id: new mongoose.Types.ObjectId(id) });
    assert.ok(savedOrder);
    for (const field of ['receipt', 'inventory', 'cartItems', 'inventoryApplied', 'finalizedAt'])
      assert.equal(savedOrder[field], undefined);
    for (const item of savedOrder.items)
      for (const product of item.products) {
        assert.deepEqual(
          Object.keys(product).sort(),
          [
            'product',
            'catalogId',
            'name',
            'category',
            'slug',
            'image',
            'price',
            ...(product.originalPrice != null ? ['originalPrice'] : []),
          ].sort(),
        );
      }
    assert.equal(checkout.data.order.products[0].images.length, 1);
    assert.equal('stock' in checkout.data.order.products[0], false);
    assert.equal(checkout.data.order.couponSavings, 100);
    assert.equal(checkout.data.order.details?.filter((d) => d.couponSavings > 0).length, 1);
    assert.equal(checkout.data.order.lines.length, 3);
    assert.equal(checkout.data.order.paymentDetails?.status, 'pending');
    assert.equal((await request('/api/cart')).data.lines.length, 0);
    assert.equal((await Product.findById(fixtures[0].id))!.stock, 38);
    assert.equal((await Coupon.findById(coupon.id))!.reserved, 1);
    assert.equal((await Coupon.findById(coupon.id))!.used, 0);
    assert.equal((await request('/api/orders', 'POST', input)).data.order.id, id);
    assert.equal((await Product.findById(fixtures[0].id))!.stock, 38);
    assert.equal((await request('/api/orders/' + id, 'GET', undefined, otherCookie)).status, 404);
    assert.equal(
      (await request('/api/admin/orders/' + id, 'PATCH', { version: 0, status: 'Delivered' }))
        .status,
      403,
    );
    const delivered = await request(
      '/api/admin/orders/' + id,
      'PATCH',
      {
        version: checkout.data.order.version,
        status: 'Delivered',
        courier: 'Test courier',
        tracking: 'TRACK-1',
      },
      adminCookie,
    );
    assert.equal(delivered.status, 200, JSON.stringify(delivered.data));
    assert.equal(delivered.data.order.paymentDetails?.status, 'paid');
    assert.equal((await Coupon.findById(coupon.id))!.used, 1);
    assert.equal((await Coupon.findById(coupon.id))!.reserved, 0);
    assert.equal(
      (
        await request(
          '/api/admin/orders/' + id,
          'PATCH',
          { version: checkout.data.order.version, status: 'Delivered' },
          adminCookie,
        )
      ).status,
      409,
    );
    await Product.updateOne({ _id: fixtures[0]._id }, { $set: { price: 2000 } });
    assert.equal(
      (await request('/api/orders/' + id)).data.order.lineProducts?.[
        checkout.data.order.lines[0].id
      ][0].price,
      1000,
    );
    await add();
    cart = (await request('/api/cart')).data;
    assert.equal(
      (
        await request('/api/cart', 'POST', {
          operation: 'coupon',
          code: 'ORDER10',
          version: cart.version,
        })
      ).status,
      400,
    );
    const beforeRollback = (await Product.findById(fixtures[0]._id))!.stock;
    const secondCoupon = await Coupon.create({
      code: 'ROLLBACK10',
      percent: 10,
      minimumEligible: 0,
    });
    assert.equal(
      (
        await request('/api/cart', 'POST', {
          operation: 'coupon',
          code: secondCoupon.code,
          version: cart.version,
        })
      ).status,
      200,
    );
    const failedInput = await values();
    await Product.updateOne({ _id: fixtures[0]._id }, { $set: { stock: 0 } });
    const count = await Order.countDocuments();
    assert.equal((await request('/api/orders', 'POST', failedInput)).status, 409);
    assert.equal(await Order.countDocuments(), count);
    assert.equal((await Coupon.findById(secondCoupon._id))!.reserved, 0);
    assert.equal((await request('/api/cart')).data.lines.length, 1);
    await Product.updateOne({ _id: fixtures[0]._id }, { $set: { stock: beforeRollback } });
    const cancellable = await request('/api/orders', 'POST', await values());
    assert.equal(cancellable.status, 200, JSON.stringify(cancellable.data));
    const cancelled = await request(
      '/api/orders/' + cancellable.data.order.id + '/cancel',
      'POST',
      { version: cancellable.data.order.version },
    );
    assert.equal(cancelled.status, 200, JSON.stringify(cancelled.data));
    assert.equal((await Product.findById(fixtures[0]._id))!.stock, beforeRollback);
    assert.equal((await Coupon.findById(secondCoupon.id))!.reserved, 0);
    assert.equal((await Coupon.findById(secondCoupon.id))!.used, 0);
    console.log(
      'PASS COD: mixed cart, snapshots, ownership, totals, idempotency, coupon completion and transactional rollback/cancellation.',
    );
    await add();
    cart = (await request('/api/cart')).data;
    assert.equal(
      (
        await request('/api/cart', 'POST', {
          operation: 'coupon',
          code: secondCoupon.code,
          version: cart.version,
        })
      ).status,
      200,
    );
    const stripeInput = await values('Stripe');
    const pending = await request('/api/orders', 'POST', stripeInput);
    assert.equal(pending.status, 200, JSON.stringify(pending.data));
    assert.ok(pending.data.clientSecret);
    assert.equal((await request('/api/cart')).data.lines.length, 1);
    assert.equal((await addAttempt()).status, 409);
    async function addAttempt() {
      return request('/api/cart', 'POST', {
        operation: 'add',
        kind: 'product',
        productIds: [fixtures[0].id],
        quantity: 1,
      });
    }
    assert.equal(
      (await request('/api/orders/' + pending.data.order.id + '/payment', 'POST')).data
        .clientSecret,
      pending.data.clientSecret,
    );
    const stripeId = pending.data.order.paymentDetails!.sessionId!;
    const stripeFile = path.join(directory, stripeId + '.json');
    const session = JSON.parse(await readFile(stripeFile, 'utf8'));
    async function webhook(signature = true) {
      const body = JSON.stringify({
        id: 'evt_' + randomUUID(),
        object: 'event',
        type: 'checkout.session.completed',
        livemode: false,
        data: { object: { id: stripeId, metadata: session.metadata } },
      });
      const stripe = new Stripe('sk_test_isolated');
      const result = await fetch(origin + '/api/stripe/webhook', {
        method: 'POST',
        headers: {
          'stripe-signature': signature
            ? stripe.webhooks.generateTestHeaderString({ payload: body, secret: webhookSecret })
            : 'invalid',
        },
        body,
      });
      return result.status;
    }
    assert.equal(await webhook(false), 400);
    await writeFile(
      stripeFile,
      JSON.stringify({
        ...session,
        amount_total: session.amount_total + 1,
        payment_status: 'paid',
        status: 'complete',
      }),
    );
    assert.equal(await webhook(), 500);
    assert.equal((await Order.findById(pending.data.order.id))!.phase, 'pending');
    await writeFile(
      stripeFile,
      JSON.stringify({
        ...session,
        payment_status: 'paid',
        status: 'complete',
        payment_intent: {
          id: 'pi_test_verified',
          payment_method: { id: 'pm_test', card: { brand: 'visa', last4: '4242' } },
        },
      }),
    );
    await Order.updateOne({ _id: pending.data.order.id }, { $unset: { 'payment.sessionId': 1 } });
    assert.equal(await webhook(), 200);
    assert.equal(await webhook(), 200);
    assert.equal((await Coupon.findById(secondCoupon.id))!.used, 1);
    assert.equal((await Coupon.findById(secondCoupon.id))!.reserved, 0);
    assert.equal((await request('/api/cart')).data.lines.length, 0);
    const paid = (await request('/api/orders/' + pending.data.order.id)).data.order;
    assert.equal(paid.paymentDetails?.status, 'paid');
    assert.equal(paid.paymentDetails?.intentId, 'pi_test_verified');
    await add();
    const beforeExpire = (await Product.findById(fixtures[0]._id))!.stock;
    const expiring = await request('/api/orders', 'POST', await values('Stripe'));
    assert.equal(expiring.status, 200, JSON.stringify(expiring.data));
    const expired = await request('/api/orders/' + expiring.data.order.id + '/cancel', 'POST', {
      version: expiring.data.order.version,
    });
    assert.equal(expired.status, 200, JSON.stringify(expired.data));
    assert.equal(expired.data.order.phase, 'expired');
    assert.equal((await Product.findById(fixtures[0]._id))!.stock, beforeExpire);
    assert.equal((await Cart.findOne({ user: user._id }))!.checkoutOrder, undefined);
    console.log(
      'PASS Stripe SDK mock: pending/resume, cart lock, signed webhook, mismatched amount rejection, duplicate-event idempotency, paid confirmation and expiry stock release.',
    );
    await Cart.deleteMany({ user: { $in: [user._id, other._id] } });
    await Product.updateOne({ _id: fixtures[2]._id }, { $set: { stock: 1 } });
    for (const cookie of [userCookie, otherCookie]) {
      assert.equal(
        (
          await request(
            '/api/cart',
            'POST',
            { operation: 'add', kind: 'product', productIds: [fixtures[2].id], quantity: 1 },
            cookie,
          )
        ).status,
        200,
      );
    }
    const one = await values();
    const otherCart = (await request('/api/cart', 'GET', undefined, otherCookie)).data;
    const two = {
      ...one,
      checkoutKey: randomUUID(),
      cartVersion: otherCart.version,
      address: { ...address, name: 'Other buyer' },
    };
    const race = await Promise.all([
      request('/api/orders', 'POST', one),
      request('/api/orders', 'POST', two, otherCookie),
    ]);
    assert.deepEqual(race.map((r) => r.status).sort(), [200, 409]);
    assert.equal((await Product.findById(fixtures[2]._id))!.stock, 0);
    console.log('PASS concurrency: two customers cannot buy the same final unit.');
    if (process.env.ORDER_BROWSER_RUNNER) {
      for (const url of [
        '/api/auth/session',
        '/api/admin/products',
        '/api/admin/catalog',
        '/api/admin/coupons',
        '/api/admin/orders',
      ]) {
        assert.equal((await request(url, 'GET', undefined, adminCookie)).status, 200);
      }
      await Cart.deleteOne({ user: user._id });
      await add();
      const runner = spawn(process.execPath, [process.env.ORDER_BROWSER_RUNNER], {
        windowsHide: true,
        stdio: 'inherit',
        env: {
          ...process.env,
          ORDER_TEST_ORIGIN: origin,
          ORDER_TEST_STRIPE_DIR: directory,
          ORDER_TEST_WEBHOOK_SECRET: webhookSecret,
          ORDER_TEST_COOKIE: userCookie,
          ORDER_TEST_ADMIN_COOKIE: adminCookie,
          ORDER_TEST_EMAIL: user.email,
          ORDER_TEST_ID: id,
        },
      });
      assert.equal(await new Promise((resolve) => runner.once('exit', resolve)), 0);
    }
  } catch (error) {
    console.error(log.slice(-7000));
    throw error;
  } finally {
    if (web && web.exitCode === null) {
      web.kill();
      await new Promise((resolve) => web!.once('exit', resolve));
    }
    if (redis) {
      let cursor = '0';
      do {
        const result = await redis.scan(cursor, 'MATCH', `ab:${namespace}:*`, 'COUNT', 100);
        cursor = result[0];
        if (result[1].length) await redis.del(...result[1]);
      } while (cursor !== '0');
      await redis.quit();
    }
    await mongoose.disconnect();
    await replica.stop();
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
