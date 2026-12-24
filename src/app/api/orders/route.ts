import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import Order from '@/backend/models/Order';
import Cart from '@/backend/models/Cart';
import Product from '@/backend/models/Product';
import User from '@/backend/models/User';
import Coupon from '@/backend/models/Coupon';
import { isAuthenticated } from '@/backend/utils/auth';
import { readAuthBody } from '@/backend/utils/request';
import { sendError } from '@/backend/utils/response';
import { checkoutInput, shippingOptions } from '@/backend/validation/checkout';
import { cartResponse } from '@/backend/cart';
import { orderData, orderSteps } from '@/backend/orders';
import { prepareStripeOrder } from '@/backend/orders';
import { rateLimit } from '@/backend/utils/rateLimit';
import { getStripe } from '@/backend/config/stripe';
import { toMinor } from '@/lib/money';
import { beginProductWrite, finishProductWrite } from '@/backend/utils/productCache';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(request: Request) {
  try {
    const actor = await isAuthenticated();
    if (!actor) return sendError(401, 'Please sign in.');
    const page = Number(new URL(request.url).searchParams.get('page') || 1);
    if (!Number.isInteger(page) || page < 1 || page > 10000) return sendError(400, 'Invalid page.');
    const [orders, total] = await Promise.all([
      Order.find({ user: actor.userId })
        .sort({ createdAt: -1 })
        .skip((page - 1) * 50)
        .limit(50)
        .lean(),
      Order.countDocuments({ user: actor.userId }),
    ]);
    return NextResponse.json(
      {
        success: true,
        orders: orders.map((order) => orderData(order)),
        total,
        pages: Math.ceil(total / 50),
      },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch {
    return sendError(503, 'Orders could not be loaded.');
  }
}
export async function POST(request: Request) {
  let token: string | null = null;
  try {
    const actor = await isAuthenticated();
    if (!actor) return sendError(401, 'Please sign in.');
    const body = await readAuthBody(request);
    if (body.response) return body.response;
    const parsed = checkoutInput.safeParse(body.data);
    if (!parsed.success)
      return sendError(400, parsed.error.issues[0]?.message || 'Invalid checkout.');
    const data = parsed.data;
    const limited = await rateLimit('checkout', actor.userId, 20, 60);
    if (limited) return limited;
    if (process.env.STRIPE_CURRENCY && process.env.STRIPE_CURRENCY.toLowerCase() !== 'pkr')
      return sendError(503, 'Configure STRIPE_CURRENCY=pkr to match product prices.');
    if (data.payment === 'Stripe') {
      getStripe();
      if (
        !process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.startsWith('pk_test_') ||
        !process.env.STRIPE_WEBHOOK_SECRET?.startsWith('whsec_')
      )
        return sendError(
          503,
          'Configure Stripe test publishable key and webhook secret before paying.',
        );
    }
    await Order.init();
    let stored = await Order.findOne({ checkoutKey: data.checkoutKey });
    if (stored && !stored.user.equals(actor.userId))
      return sendError(409, 'Checkout request already exists.');
    if (!stored) {
      token = await beginProductWrite();
      const orderId = new mongoose.Types.ObjectId();
      const session = await mongoose.startSession();
      try {
        await session.withTransaction(
          async () => {
            const duplicate = await Order.findOne({ checkoutKey: data.checkoutKey }).session(
              session,
            );
            if (duplicate) return;
            const cart = await Cart.findOne({ user: actor.userId }).session(session);
            if (!cart || !cart.items.length) throw new Error('Your cart is empty.');
            if (cart.checkoutOrder)
              throw new Error(
                'A payment is already pending. Open that order to resume or cancel it.',
              );
            if (cart.__v !== data.cartVersion)
              throw new Error('Cart changed. Review the latest totals.');
            if (cart.items.some((item) => item.expiresAt <= new Date()))
              throw new Error('Cart items expired. Refresh your cart.');
            const preview = await cartResponse(cart, session);
            const delivery = shippingOptions[data.shipping];
            if (toMinor(preview.summary.total + delivery.price) !== data.expectedTotal)
              throw new Error('Checkout totals changed. Review your cart and try again.');
            if (cart.couponCode && (!preview.coupon || !preview.summary.couponValid))
              throw new Error('Your coupon is no longer eligible. Remove or replace it.');
            let couponId: mongoose.Types.ObjectId | undefined;
            if (preview.coupon) {
              const coupon = await Coupon.findOne({ code: preview.coupon.code }).session(session);
              if (
                !coupon ||
                !coupon.active ||
                (coupon.expiresAt && coupon.expiresAt <= new Date()) ||
                coupon.percent !== preview.coupon.percent ||
                coupon.minimumEligible !== preview.coupon.minimumEligible ||
                coupon.used + (coupon.reserved || 0) >= coupon.usageLimit
              )
                throw new Error('Coupon changed or reached its usage limit.');
              let customer = coupon.redemptions.find((r) => r.user.equals(actor.userId));
              if ((customer?.count || 0) + (customer?.reserved || 0) >= coupon.perCustomer)
                throw new Error('You have already used or reserved this coupon.');
              if (!customer) {
                coupon.redemptions.push({
                  user: new mongoose.Types.ObjectId(actor.userId),
                  count: 0,
                  reserved: 0,
                });
                customer = coupon.redemptions[coupon.redemptions.length - 1];
              }
              customer.reserved = (customer.reserved || 0) + 1;
              coupon.reserved = (coupon.reserved || 0) + 1;
              await coupon.save({ session });
              couponId = coupon._id;
            }
            const quantities = new Map<string, number>();
            for (const item of cart.items)
              for (const snapshot of item.products)
                quantities.set(
                  snapshot.product.toString(),
                  (quantities.get(snapshot.product.toString()) || 0) + item.quantity,
                );
            for (const [id, quantity] of quantities) {
              const needsBundle = cart.items.some(
                (item) =>
                  item.kind === 'bundle' && item.products.some((p) => p.product.toString() === id),
              );
              const result = await Product.updateOne(
                {
                  _id: id,
                  publication: 'Published',
                  stock: { $gte: quantity },
                  ...(needsBundle ? { bundleEligible: true } : {}),
                },
                { $inc: { stock: -quantity, __v: 1 } },
                { session },
              );
              if (result.modifiedCount !== 1) throw new Error('Stock changed. Review your cart.');
            }
            const account = await User.findById(actor.userId).session(session);
            if (!account) throw new Error('User unavailable.');
            if (
              data.address.id &&
              !account.addresses.some((a) => a._id.toString() === data.address.id)
            )
              throw new Error('Saved address unavailable.');
            let address = {
              ...data.address,
              id: data.address.id || new mongoose.Types.ObjectId().toString(),
            };
            if (data.saveAddress) {
              const existing = account.addresses.find(
                (entry) => entry._id.toString() === address.id,
              );
              if (existing) {
                existing.set({
                  label: data.address.label,
                  name: data.address.name,
                  phone: data.address.phone,
                  street: data.address.street,
                  city: data.address.city,
                  province: data.address.province,
                  postcode: data.address.postcode,
                });
              } else {
                if (account.addresses.length >= 20)
                  throw new Error('You can save up to 20 addresses.');
                const saved = account.addresses.create({
                  ...address,
                  _id: new mongoose.Types.ObjectId(),
                  isDefault: account.addresses.length === 0,
                });
                account.addresses.push(saved);
                address.id = saved._id.toString();
              }
              await account.save({ session });
            }
            await Order.create(
              [
                {
                  _id: orderId,
                  user: actor.userId,
                  checkoutKey: data.checkoutKey,
                  phase: data.payment === 'Stripe' ? 'pending' : 'confirmed',
                  adminEmailPending: data.payment === 'Cash on delivery' ? true : undefined,
                  status: 'Order placed',
                  items: cart.items.map((item) => ({
                    _id: item._id,
                    kind: item.kind,
                    quantity: item.quantity,
                    bundleDiscountPercent: item.bundleDiscountPercent,
                    couponSavings:
                      preview.summary.details.find((line) => line.id === item._id.toString())
                        ?.couponSavings || 0,
                    products: item.products.map((product) => product.toObject()),
                  })),
                  subtotal: preview.summary.subtotal,
                  productSavings: preview.summary.productSavings,
                  bundleSavings: preview.summary.bundleSavings,
                  couponSavings: preview.summary.couponSavings,
                  couponCode: preview.coupon?.code || null,
                  couponPercent: preview.coupon?.percent || 0,
                  delivery: delivery.price,
                  deliveryMethod: delivery.name,
                  total: preview.summary.total + delivery.price,
                  address: {
                    name: address.name,
                    phone: address.phone,
                    street: address.street,
                    city: address.city,
                    province: address.province,
                    postcode: address.postcode,
                  },
                  email: account.email,
                  coupon: couponId,
                  couponState: couponId ? 'reserved' : 'none',
                  payment: {
                    method: data.payment,
                    status: 'pending',
                    amount: data.expectedTotal,
                    currency: 'pkr',
                  },
                  milestones: orderSteps.map((label, i) => ({
                    label,
                    date: i === 0 ? new Date() : null,
                  })),
                },
              ],
              { session },
            );
            if (data.payment === 'Cash on delivery') {
              cart.items.splice(0);
              cart.couponCode = null;
            } else cart.checkoutOrder = orderId;
            await cart.save({ session });
          },
          {
            readPreference: 'primary',
            readConcern: { level: 'snapshot' },
            writeConcern: { w: 'majority' },
          },
        );
      } finally {
        await session.endSession();
      }
      stored = await Order.findOne({ checkoutKey: data.checkoutKey });
      if (!stored) throw new Error('Checkout did not complete.');
    }
    if (!stored.user.equals(actor.userId))
      return sendError(409, 'Checkout request already exists.');
    if (stored.payment.method === 'Stripe' && stored.phase === 'pending') {
      const result = await prepareStripeOrder(stored.id);
      return NextResponse.json(result, { headers: { 'Cache-Control': 'private, no-store' } });
    }
    return NextResponse.json(
      { success: true, order: orderData(stored.toObject()) },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (/Transaction numbers|replica set|mongos/.test(message))
      return sendError(
        503,
        'Checkout requires MongoDB replica-set transactions. Configure Atlas or a replica-set URI.',
      );
    if (/Configure|Stripe test/.test(message)) return sendError(503, message);
    if (error && typeof error === 'object' && 'code' in error && error.code === 11000)
      return sendError(
        409,
        'Checkout is already being processed. Retry the same checkout request.',
      );
    const expected = [
      'Your cart is empty.',
      'A payment is already pending. Open that order to resume or cancel it.',
      'Cart changed. Review the latest totals.',
      'Cart items expired. Refresh your cart.',
      'Checkout totals changed. Review your cart and try again.',
      'Your coupon is no longer eligible. Remove or replace it.',
      'Coupon changed or reached its usage limit.',
      'You have already used or reserved this coupon.',
      'Stock changed. Review your cart.',
      'User unavailable.',
      'Saved address unavailable.',
      'You can save up to 20 addresses.',
      'Payment preparation needs support review before retrying.',
    ];
    if (expected.includes(message)) return sendError(409, message);
    console.error('Order checkout failed', {
      type: error instanceof Error ? error.name : 'UnknownError',
    });
    return sendError(
      503,
      'Checkout is temporarily unavailable. Retry this request or open your pending order.',
    );
  } finally {
    if (token) await finishProductWrite(token);
  }
}
