import test from 'node:test';
import assert from 'node:assert/strict';
import { products } from '../src/data/products';
import {
  calculateCart,
  bundlePrice,
  bundlePercent,
  validateBundle,
  findCoupon,
} from '../src/lib/pricing';
import { money } from '../src/lib/money';
import type { CartLine } from '../src/types';
const bundle: CartLine = {
  id: 'b1',
  kind: 'bundle',
  productIds: ['p001', 'p002'],
  quantity: 1,
  name: 'Charging bundle',
};
const fullPrice: CartLine = { id: 'p3', kind: 'product', productId: 'p003', quantity: 1 };
test('the agreed bundle tier ladder stops at five products', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map(bundlePercent), [0, 0, 5, 10, 15, 20, 0]);
});
test('the reference charging bundle totals Rs. 3,250.90', () => {
  const total = bundlePrice(products.filter((p) => ['p001', 'p002'].includes(p.id)));
  assert.equal(total.subtotal, 3422);
  assert.equal(total.savings, 171.1);
  assert.equal(total.total, 3250.9);
});
test('the three-product builder totals Rs. 3,978.90', () => {
  const total = bundlePrice(products.filter((p) => ['p001', 'p002', 'p003'].includes(p.id)));
  assert.equal(total.subtotal, 4421);
  assert.equal(total.percent, 10);
  assert.equal(total.savings, 442.1);
  assert.equal(total.total, 3978.9);
});
test('a coupon never touches a bundle, including its full-price cable', () => {
  const before = calculateCart([bundle], products);
  const after = calculateCart([bundle], products, findCoupon('WELCOME10'));
  assert.equal(after.total, before.total);
  assert.equal(after.couponSavings, 0);
  assert.equal(after.eligibleSubtotal, 0);
  assert.equal(after.couponValid, false);
});
test('an already-discounted individual product receives no coupon discount', () => {
  const sale: CartLine = { id: 'sale', kind: 'product', productId: 'p001', quantity: 2 };
  const totals = calculateCart([sale], products, findCoupon('WELCOME10'));
  assert.equal(totals.total, 4444);
  assert.equal(totals.couponSavings, 0);
  assert.equal(totals.eligibleSubtotal, 0);
});
test('a mixed cart applies 10% only to the individual full-price item', () => {
  const lines: CartLine[] = [
    bundle,
    { id: 'sale', kind: 'product', productId: 'p001', quantity: 1 },
    { ...fullPrice, quantity: 2 },
  ];
  const totals = calculateCart(lines, products, findCoupon('WELCOME10'), 250);
  assert.equal(totals.subtotal, 7642);
  assert.equal(totals.bundleSavings, 171.1);
  assert.equal(totals.eligibleSubtotal, 1998);
  assert.equal(totals.couponSavings, 199.8);
  assert.equal(totals.total, 7521.1);
  assert.equal(totals.details.find((l) => l.id === 'sale')?.total, 2222);
  assert.equal(totals.details.find((l) => l.id === 'b1')?.total, 3250.9);
});
test('the reference bag is Rs. 4,249.90 before delivery and Rs. 4,499.90 after', () => {
  assert.equal(calculateCart([bundle, fullPrice], products).total, 4249.9);
  assert.equal(calculateCart([bundle, fullPrice], products, null, 250).total, 4499.9);
});
test('coupon minimum is measured against eligible items, excluding expensive bundles', () => {
  const totals = calculateCart([bundle, fullPrice], products, findCoupon('AB15'));
  assert.equal(totals.eligibleSubtotal, 999);
  assert.equal(totals.couponValid, false);
  assert.equal(totals.couponSavings, 0);
  const eligible = calculateCart([{ ...fullPrice, quantity: 4 }], products, findCoupon('AB15'));
  assert.equal(eligible.couponValid, true);
  assert.equal(eligible.couponSavings, 599.4);
  assert.equal(eligible.total, 3396.6);
});
test('bundle quantities multiply the entire wrapper and preserve its tier', () => {
  const totals = calculateCart([{ ...bundle, quantity: 3 }], products, findCoupon('WELCOME10'));
  assert.equal(totals.subtotal, 10266);
  assert.equal(totals.bundleSavings, 513.3);
  assert.equal(totals.total, 9752.7);
});
test('bundle validation rejects duplicates, unknown items and invalid lengths', () => {
  assert.throws(() => validateBundle(['p001'], products));
  assert.throws(() => validateBundle(['p001', 'p001'], products));
  assert.throws(() => validateBundle(['p001', 'missing'], products));
  assert.throws(() => validateBundle(['p001', 'p002', 'p003', 'p004', 'p005', 'p006'], products));
  assert.doesNotThrow(() => validateBundle(['p001', 'p002', 'p003', 'p004', 'p005'], products));
});
test('coupon codes are normalized and totals are formatted in rupees', () => {
  assert.equal(findCoupon('  welcome10 ')?.code, 'WELCOME10');
  assert.equal(findCoupon('BAD-CODE'), null);
  assert.equal(money(3978.9), 'Rs. 3,978.90');
  assert.equal(money(999), 'Rs. 999');
});
