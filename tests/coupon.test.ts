import assert from 'node:assert/strict';
import { test } from 'node:test';
import CouponModel from '../src/backend/models/Coupon';
import { calculateCart } from '../src/lib/pricing';
import { products } from '../src/data/products';
import type { CartLine } from '../src/types';
test('coupon normalizes codes and validates server discount bounds', async () => {
  const coupon = new CouponModel({ code: ' custom20 ', percent: 20 });
  await coupon.validate();
  assert.equal(coupon.code, 'CUSTOM20');
  for (const percent of [-1, 0, 101, Infinity])
    await assert.rejects(new CouponModel({ code: 'BAD', percent }).validate());
});
test('coupon row allocation excludes bundles/sales and never makes a tiny row negative', () => {
  const items = Array.from({ length: 100 }, (_, i) => ({
    ...products[0],
    id: String(i),
    price: 0.01,
    originalPrice: 0.01,
  }));
  const lines: CartLine[] = items.map((item) => ({
    id: item.id,
    kind: 'product',
    productId: item.id,
    quantity: 1,
  }));
  const result = calculateCart(lines, items, {
    code: 'TEST49',
    percent: 49,
    minimumEligible: 0,
    description: '',
  });
  assert.equal(result.couponSavings, 0.49);
  assert.equal(
    Math.round(result.details.reduce((sum, line) => sum + line.couponSavings, 0) * 100),
    49,
  );
  assert.ok(result.details.every((line) => line.total >= 0));
  const mixed = calculateCart(
    [
      { id: 'sale', kind: 'product', productId: 'sale', quantity: 1 },
      { id: 'bundle', kind: 'bundle', productIds: ['a', 'b'], quantity: 1, name: 'Bundle' },
      { id: 'full', kind: 'product', productId: 'a', quantity: 1 },
    ],
    [
      { ...products[0], id: 'sale', price: 100, originalPrice: 200 },
      { ...products[0], id: 'a', price: 100, originalPrice: 100 },
      { ...products[0], id: 'b', price: 100, originalPrice: 100 },
    ],
    { code: 'TEST20', percent: 20, minimumEligible: 0, description: '' },
  );
  assert.equal(mixed.couponSavings, 20);
  assert.equal(mixed.details.find((line) => line.id === 'sale')!.couponSavings, 0);
  assert.equal(mixed.details.find((line) => line.id === 'bundle')!.couponSavings, 0);
});
