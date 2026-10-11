import type { CartLine, Coupon, Product } from '../types';
import { fromMinor, toMinor } from './money';
export const BUNDLE_TIERS = [
  { count: 2, percent: 5 },
  { count: 3, percent: 10 },
  { count: 4, percent: 15 },
  { count: 5, percent: 20 },
] as const;
export const bundlePercent = (count: number) =>
  BUNDLE_TIERS.find((t) => t.count === count)?.percent ?? 0;
export const COUPONS: Coupon[] = [
  {
    code: 'WELCOME10',
    percent: 10,
    minimumEligible: 0,
    description: '10% off full-price individual products',
  },
  {
    code: 'AB15',
    percent: 15,
    minimumEligible: 3000,
    description: '15% off when eligible items total Rs. 3,000 or more',
  },
];
export const findCoupon = (code: string) =>
  COUPONS.find((c) => c.code === code.trim().toUpperCase()) ?? null;
export const isSale = (p: Product) => (p.originalPrice ?? p.price) > p.price;
export function bundlePrice(items: Product[], quantity = 1) {
  const subtotal = items.reduce((sum, p) => sum + toMinor(p.price), 0) * quantity;
  const percent = bundlePercent(items.length);
  const savings = Math.round((subtotal * percent) / 100);
  return {
    subtotal: fromMinor(subtotal),
    savings: fromMinor(savings),
    total: fromMinor(subtotal - savings),
    percent,
  };
}
export function calculateCart(
  lines: CartLine[],
  products: Product[],
  coupon: Coupon | null = null,
  delivery = 0,
) {
  let subtotal = 0,
    originalSubtotal = 0,
    productSavings = 0,
    bundleSavings = 0,
    eligibleSubtotal = 0;
  const details = lines.map((line) => {
    const ids = line.kind === 'bundle' ? line.productIds : [line.productId];
    const items = ids
      .map((id) => products.find((p) => p.id === id))
      .filter((p): p is Product => !!p);
    const base = items.reduce((s, p) => s + toMinor(p.price), 0) * line.quantity;
    const original =
      items.reduce((s, p) => s + toMinor(p.originalPrice ?? p.price), 0) * line.quantity;
    const discount =
      line.kind === 'bundle' ? Math.round((base * bundlePercent(items.length)) / 100) : 0;
    // Bundles and sale items are always excluded, even with an active coupon.
    const eligible = line.kind === 'product' && items.length === 1 && !isSale(items[0]);
    subtotal += base;
    originalSubtotal += original;
    productSavings += original - base;
    bundleSavings += discount;
    if (eligible) eligibleSubtotal += base;
    return {
      id: line.id,
      subtotal: fromMinor(base),
      bundleSavings: fromMinor(discount),
      total: fromMinor(base - discount),
      couponEligible: eligible,
    };
  });
  const couponValid =
    !!coupon && eligibleSubtotal > 0 && eligibleSubtotal >= toMinor(coupon.minimumEligible);
  const couponSavings = couponValid ? Math.round((eligibleSubtotal * coupon!.percent) / 100) : 0;
  const total = Math.max(0, subtotal - bundleSavings - couponSavings + toMinor(delivery));
  return {
    subtotal: fromMinor(subtotal),
    originalSubtotal: fromMinor(originalSubtotal),
    productSavings: fromMinor(productSavings),
    bundleSavings: fromMinor(bundleSavings),
    eligibleSubtotal: fromMinor(eligibleSubtotal),
    couponSavings: fromMinor(couponSavings),
    delivery,
    total: fromMinor(total),
    savings: fromMinor(productSavings + bundleSavings + couponSavings),
    couponValid,
    details,
  };
}
export function validateBundle(ids: string[], products: Product[]) {
  if (ids.length < 2 || ids.length > 5)
    throw new Error('Choose 2–5 different products to build a bundle.');
  if (new Set(ids).size !== ids.length)
    throw new Error('A product can only be selected once per bundle.');
  if (ids.some((id) => !products.some((p) => p.id === id && p.bundleEligible && p.stock > 0)))
    throw new Error('This bundle contains an unavailable product.');
}
