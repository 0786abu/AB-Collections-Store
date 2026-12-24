import { getValidCoupon } from '@/backend/coupons';
import { NextResponse } from 'next/server';
import { Types } from 'mongoose';
import { z } from 'zod';
import Cart from '@/backend/models/Cart';
import Product from '@/backend/models/Product';
import { isAuthenticated } from '@/backend/utils/auth';
import { readAuthBody, checkOrigin } from '@/backend/utils/request';
import { sendError } from '@/backend/utils/response';
import { cartResponse } from '@/backend/cart';
import { bundlePercent, calculateCart } from '@/lib/pricing';
const id = z.string().regex(/^(?:[a-f0-9]{24}|p[0-9]+)$/i);
const input = z.discriminatedUnion('operation', [
  z
    .object({
      operation: z.literal('add'),
      kind: z.enum(['product', 'bundle']),
      productIds: z.array(id).min(1).max(5),
      quantity: z.number().int().min(1).max(99),
    })
    .strict(),
  z
    .object({
      operation: z.literal('quantity'),
      itemId: z.string().regex(/^[a-f0-9]{24}$/i),
      quantity: z.number().int().min(1).max(99),
      version: z.number().int().min(0),
    })
    .strict(),
  z
    .object({
      operation: z.literal('bundle'),
      itemId: z.string().regex(/^[a-f0-9]{24}$/i),
      productIds: z.array(id).min(2).max(5),
      version: z.number().int().min(0),
    })
    .strict(),
  z
    .object({
      operation: z.literal('coupon'),
      code: z.string().trim().max(40).nullable(),
      version: z.number().int().min(0),
    })
    .strict(),
]);
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const actor = await isAuthenticated();

    if (!actor) return sendError(401, 'Please sign in to use your cart.');

    await Cart.updateOne(
      { user: actor.userId, checkoutOrder: null, 'items.expiresAt': { $lte: new Date() } },
      { $pull: { items: { expiresAt: { $lte: new Date() } } }, $inc: { __v: 1 } },
    );

    const cart = await Cart.findOne({ user: actor.userId });

    if (!cart)
      return NextResponse.json(
        {
          success: true,
          lines: [],
          products: [],
          coupon: null,
          summary: calculateCart([], []),
          lineProducts: {},
          limits: {},
          version: 0,
        },
        { headers: { 'Cache-Control': 'private, no-store' } },
      );

    return NextResponse.json(
      { success: true, ...(await cartResponse(cart)) },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch {
    return sendError(503, 'Cart is temporarily unavailable.');
  }
}
export async function POST(request: Request) {
  try {
    const actor = await isAuthenticated();

    if (!actor) return sendError(401, 'Please sign in to use your cart.');
    const body = await readAuthBody(request);

    if (body.response) return body.response;
    const parsed = input.safeParse(body.data);

    if (!parsed.success) return sendError(400, 'Invalid cart details.');
    const data = parsed.data;
    await Cart.init();
    let cart = await Cart.findOne({ user: actor.userId });

    if (cart?.checkoutOrder)
      return sendError(
        409,
        'A payment is pending. Open your pending order to resume or cancel it.',
      );
    if (!cart) cart = new Cart({ user: actor.userId, __v: 1 });

    if ('version' in data && data.version !== cart.__v)
      return sendError(409, 'Cart changed. Refresh and try again.');
    cart.items.pull(
      ...cart.items.filter((item) => item.expiresAt <= new Date()).map((item) => item._id),
    );

    if (data.operation === 'add' || data.operation === 'bundle') {
      if (new Set(data.productIds).size !== data.productIds.length)
        return sendError(400, 'Choose different products.');
      const rows = await Product.find({
        $or: [
          { _id: { $in: data.productIds.filter((v) => Types.ObjectId.isValid(v)) } },
          { legacyId: { $in: data.productIds } },
        ],
        publication: 'Published',
      }).lean();

      if (rows.length !== data.productIds.length)
        return sendError(400, 'A product is unavailable.');
      const kind = data.operation === 'bundle' ? 'bundle' : data.kind;

      if (
        (kind === 'product' && rows.length !== 1) ||
        (kind === 'bundle' && (rows.length < 2 || rows.some((p) => !p.bundleEligible)))
      )
        return sendError(400, 'Choose 2–5 eligible products for a bundle.');

      const snapshots = rows.map((p) => ({
        product: p._id,
        catalogId: p.legacyId || p._id.toString(),
        name: p.name,
        category: p.category,
        slug: p.slug,
        image: p.images[0]?.url || '',
        price: p.price,
        originalPrice: p.originalPrice ?? undefined,
      }));
      const existing =
        data.operation === 'bundle'
          ? cart.items.id(data.itemId)
          : kind === 'product'
            ? cart.items.find(
                (item) => item.kind === 'product' && item.products[0].product.equals(rows[0]._id),
              )
            : undefined;
      if (data.operation === 'bundle' && (!existing || existing.kind !== 'bundle'))
        return sendError(404, 'Bundle not found.');
      if (existing) {
        if (data.operation === 'bundle') {
          existing.set({ products: snapshots, bundleDiscountPercent: bundlePercent(rows.length) });
        } else existing.quantity += data.quantity;
      } else
        cart.items.push({
          kind,
          products: snapshots,
          quantity: data.operation === 'add' ? data.quantity : 1,
          bundleDiscountPercent: kind === 'bundle' ? bundlePercent(rows.length) : 0,
        });
    } else if (data.operation === 'quantity') {
      const item = cart.items.id(data.itemId);
      if (!item) return sendError(404, 'Cart item not found.');
      item.quantity = data.quantity;
    } else {
      const coupon = data.code ? await getValidCoupon(data.code, actor.userId) : null;
      if (data.code && !coupon)
        return sendError(
          400,
          'Coupon is invalid, expired, paused or its usage limit has been reached.',
        );
      cart.couponCode = coupon?.code ?? null;
    }
    const rows = await Product.find({
      _id: { $in: cart.items.flatMap((item) => item.products.map((p) => p.product)) },
    }).lean();
    const quantities = new Map<string, number>();
    for (const item of cart.items)
      for (const snapshot of item.products) {
        const key = snapshot.product.toString();
        quantities.set(key, (quantities.get(key) || 0) + item.quantity);
        const p = rows.find((p) => p._id.equals(snapshot.product));
        if (
          !p ||
          p.publication !== 'Published' ||
          (item.kind === 'bundle' && !p.bundleEligible) ||
          (quantities.get(key) || 0) > p.stock
        )
          return sendError(409, 'Stock or bundle eligibility changed. Refresh your cart.');
      }
    if (data.operation === 'coupon' && data.code) {
      const preview = await cartResponse(cart);
      if (!preview.summary.couponValid)
        return sendError(
          400,
          'Coupon applies only to eligible full-price single products above its minimum amount.',
        );
    }
    await cart.save();
    return NextResponse.json(
      { success: true, ...(await cartResponse(cart)) },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch (error) {
    if (error instanceof Error && error.name === 'ValidationError')
      return sendError(400, 'Cart quantity or entry limit exceeded.');
    if (
      error instanceof Error &&
      (error.name === 'VersionError' || ('code' in error && error.code === 11000))
    )
      return sendError(409, 'Cart changed. Refresh and try again.');
    return sendError(503, 'Cart could not be updated.');
  }
}
export async function DELETE(request: Request) {
  try {
    const actor = await isAuthenticated();
    if (!actor) return sendError(401, 'Please sign in.');
    if (!checkOrigin(request)) return sendError(403, 'Invalid origin.');
    const url = new URL(request.url);
    const version = Number(url.searchParams.get('version'));
    if (!url.searchParams.has('version') || !Number.isSafeInteger(version) || version < 0)
      return sendError(400, 'Current cart version is required.');
    const cart = await Cart.findOne({ user: actor.userId });
    if (!cart || cart.__v !== version)
      return sendError(409, 'Cart changed. Refresh and try again.');
    cart.items.pull(
      ...cart.items.filter((item) => item.expiresAt <= new Date()).map((item) => item._id),
    );
    if (cart.checkoutOrder)
      return sendError(409, 'Cancel the pending payment before changing this cart.');
    const itemId = url.searchParams.get('itemId');
    if (itemId) {
      if (!Types.ObjectId.isValid(itemId)) return sendError(400, 'Invalid item ID.');
      cart.items.pull(itemId);
    } else cart.items.splice(0);
    if (!cart.items.length) cart.couponCode = null;
    await cart.save();
    return NextResponse.json(
      { success: true, ...(await cartResponse(cart)) },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch {
    return sendError(409, 'Cart changed. Refresh and try again.');
  }
}
