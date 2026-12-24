import { getValidCoupon } from './coupons';
import 'server-only';
import Product from './models/Product';
import type { ClientSession } from 'mongoose';
import type { CartRecord } from './models/Cart';
import { publicProduct } from './products';
import { calculateCart } from '@/lib/pricing';
import type { CartLine, Product as PublicProduct } from '@/types';

export async function cartResponse(cart: CartRecord & { __v: number }, session?: ClientSession) {
  const ids = cart.items.flatMap((item) => item.products.map((p) => p.product));
  const live = await Product.find({ _id: { $in: ids } })
    .session(session || null)
    .lean();
  const products: PublicProduct[] = [];
  const lineProducts: Record<string, PublicProduct[]> = {};
  const lines: CartLine[] = cart.items.map((item) => {
    lineProducts[item._id.toString()] = [];
    for (const snapshot of item.products) {
      const current = live.find((p) => p._id.equals(snapshot.product));
      const product: PublicProduct = {
        ...((current
          ? publicProduct(current)
          : {
              shortName: snapshot.name,
              brand: '',
              description: '',
              tags: [],
              specs: {},
              condition: 'New',
              bundleEligible: false,
              newArrival: false,
              bestSeller: false,
              premium: false,
            }) as PublicProduct),
        id: snapshot.catalogId,
        name: snapshot.name,
        category: snapshot.category,
        slug: snapshot.slug,
        images: [snapshot.image, snapshot.image, snapshot.image, snapshot.image, snapshot.image],
        price: snapshot.price,
        originalPrice: snapshot.originalPrice ?? undefined,
        stock: current?.publication === 'Published' ? current.stock : 0,
      };
      lineProducts[item._id.toString()].push(product);
      if (!products.some((p) => p.id === product.id)) products.push(product);
    }
    const base = { id: item._id.toString(), quantity: item.quantity };
    return item.kind === 'bundle'
      ? {
          ...base,
          kind: 'bundle',
          discountPercent: item.bundleDiscountPercent,
          productIds: item.products.map((p) => p.catalogId),
          name: 'Your essentials bundle',
        }
      : { ...base, kind: 'product', productId: item.products[0].catalogId };
  });
  const coupon = cart.couponCode ? await getValidCoupon(cart.couponCode, cart.user, session) : null;
  const pricingProducts = lines.flatMap((line) =>
    lineProducts[line.id].map((p) => ({ ...p, id: line.id + ':' + p.id })),
  );
  const pricingLines: CartLine[] = lines.map((line) =>
    line.kind === 'bundle'
      ? { ...line, productIds: line.productIds.map((id) => line.id + ':' + id) }
      : { ...line, productId: line.id + ':' + line.productId },
  );
  const summary = calculateCart(pricingLines, pricingProducts, coupon);
  const limits: Record<string, number> = {};
  for (const line of lines) {
    const ids = line.kind === 'bundle' ? line.productIds : [line.productId];
    limits[line.id] = Math.max(
      0,
      Math.min(
        99,
        ...ids.map((id) => {
          const p = products.find((p) => p.id === id);
          if (line.kind === 'bundle' && !p?.bundleEligible) return 0;
          const other = lines
            .filter((l) => l.id !== line.id)
            .reduce(
              (n, l) =>
                n +
                ((l.kind === 'bundle' ? l.productIds : [l.productId]).includes(id)
                  ? l.quantity
                  : 0),
              0,
            );
          return (p?.stock || 0) - other;
        }),
      ),
    );
  }
  return {
    lines,
    products,
    lineProducts,
    coupon,
    summary,
    limits,
    version: cart.__v,
    checkoutOrder: cart.checkoutOrder?.toString() || null,
  };
}
