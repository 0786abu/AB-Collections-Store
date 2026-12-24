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
export const isSale = (p: Pick<Product, 'price' | 'originalPrice'>) =>
  (p.originalPrice ?? p.price) > p.price;
export function bundlePrice(
  items: Pick<Product, 'price'>[],
  quantity = 1,
  percent = bundlePercent(items.length),
) {
  const subtotal = items.reduce((sum, p) => sum + toMinor(p.price), 0) * quantity;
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
      line.kind === 'bundle'
        ? Math.round(
            (base *
              (line.kind === 'bundle'
                ? (line.discountPercent ?? bundlePercent(items.length))
                : 0)) /
              100,
          )
        : 0;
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
      couponSavings: 0,
    };
  });
  const couponValid =
    !!coupon && eligibleSubtotal > 0 && eligibleSubtotal >= toMinor(coupon.minimumEligible);
  const couponSavings = couponValid ? Math.round((eligibleSubtotal * coupon!.percent) / 100) : 0;
  let allocated = 0;
  for (const line of details) {
    const saved =
      couponValid && line.couponEligible
        ? Math.floor((toMinor(line.subtotal) * coupon!.percent) / 100)
        : 0;
    line.couponSavings = fromMinor(saved);
    allocated += saved;
  }
  let remainder = couponSavings - allocated;
  for (const line of details) {
    let saved = toMinor(line.couponSavings);
    if (remainder > 0 && line.couponEligible && saved < toMinor(line.subtotal)) {
      saved++;
      remainder--;
    }
    line.couponSavings = fromMinor(saved);
    line.total = fromMinor(toMinor(line.total) - saved);
  }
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
