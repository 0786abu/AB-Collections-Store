import 'server-only';
import mongoose from 'mongoose';
import Order, { type OrderRecord } from './models/Order';
import Product from './models/Product';
import Cart from './models/Cart';
import Coupon from './models/Coupon';
import { getStripe } from './config/stripe';
import { beginProductWrite, finishProductWrite } from './utils/productCache';
import type { CartLine, OrderProduct } from '@/types';
import { bundlePrice } from '@/lib/pricing';
import type { Types } from 'mongoose';
export const orderSteps = [
  'Order placed',
  'Confirmed',
  'Packed',
  'In transit',
  'Delivered',
] as const;
export function orderData(
  order: OrderRecord & { _id: Types.ObjectId; __v: number; createdAt: Date },
  admin = false,
) {
  const lineProducts: Record<string, OrderProduct[]> = {};
  const products: OrderProduct[] = [];
  const details = order.items.map((item) => {
    const id = item._id.toString();
    lineProducts[id] = item.products.map((p) => ({
      id: p.catalogId,
      name: p.name,
      category: p.category,
      slug: p.slug,
      price: p.price,
      originalPrice: p.originalPrice ?? undefined,
      images: [p.image],
    }));
    for (const product of lineProducts[id])
      if (!products.some((p) => p.id === product.id)) products.push(product);
    const amounts = bundlePrice(
      lineProducts[id],
      item.quantity,
      item.kind === 'bundle' ? item.bundleDiscountPercent : 0,
    );
    return {
      id,
      subtotal: amounts.subtotal,
      bundleSavings: amounts.savings,
      couponSavings: item.couponSavings,
      total: amounts.total - item.couponSavings,
      couponEligible:
        item.kind === 'product' &&
        !(
          item.products[0].originalPrice && item.products[0].originalPrice > item.products[0].price
        ),
    };
  });
  const lines: CartLine[] = order.items.map((item) =>
    item.kind === 'bundle'
      ? {
          id: item._id.toString(),
          kind: 'bundle',
          quantity: item.quantity,
          productIds: item.products.map((p) => p.catalogId),
          discountPercent: item.bundleDiscountPercent,
          name: 'Your essentials bundle',
        }
      : {
          id: item._id.toString(),
          kind: 'product',
          quantity: item.quantity,
          productId: item.products[0].catalogId,
        },
  );
  return {
    lines,
    products,
    lineProducts,
    details,
    subtotal: order.subtotal,
    productSavings: order.productSavings,
    bundleSavings: order.bundleSavings,
    couponSavings: order.couponSavings,
    couponCode: order.couponCode,
    couponPercent: order.couponPercent,
    delivery: order.delivery,
    deliveryMethod: order.deliveryMethod,
    total: order.total,
    address: { ...order.address, id: '', label: 'Home', isDefault: false },
    email: order.email,
    transferReference: '',
    bundleDetails: Object.fromEntries(
      order.items
        .filter((item) => item.kind === 'bundle')
        .map((item) => {
          const amounts = details.find((line) => line.id === item._id.toString())!;
          return [
            amounts.id,
            {
              subtotal: amounts.subtotal,
              savings: amounts.bundleSavings,
              total: amounts.total,
              percent: item.bundleDiscountPercent,
            },
          ];
        }),
    ),
    id: order._id.toString(),
    placedAt: order.createdAt.toISOString(),
    status: order.status,
    phase: order.phase,
    version: order.__v,
    customerId: order.user.toString(),
    courier: order.courier,
    tracking: order.tracking,
    note: admin ? order.note : undefined,
    payment: order.payment.method,
    paymentStatus: order.payment.status === 'paid' ? 'Paid' : 'Unpaid',
    paymentDetails: {
      status: order.payment.status,
      amount: order.payment.amount,
      currency: order.payment.currency,
      sessionId: order.payment.sessionId,
      intentId: order.payment.intentId,
      paidAt: order.payment.paidAt?.toISOString(),
    },
    milestones: order.milestones.map((m) => ({
      label: m.label,
      date: m.date?.toISOString() || null,
    })),
    isSample: false,
  };
}
export async function prepareStripeOrder(id: string) {
  const order = await Order.findById(id);
  if (!order || order.payment.method !== 'Stripe') throw new Error('Stripe order not found.');
  if (order.phase !== 'pending') return { success: true, order: orderData(order.toObject()) };
  if (!order.payment.sessionId && Date.now() - order.createdAt.getTime() > 23 * 3600000)
    throw new Error('Payment preparation needs support review before retrying.');
  const stripe = getStripe();
  const payment = order.payment;
  const session = payment.sessionId
    ? await stripe.checkout.sessions.retrieve(payment.sessionId)
    : await stripe.checkout.sessions.create(
        {
          mode: 'payment',
          ui_mode: 'embedded_page',
          allowed_payment_method_types: ['card'],
          client_reference_id: order.id,
          customer_email: order.email,
          metadata: { orderId: order.id },
          line_items: [
            {
              quantity: 1,
              price_data: {
                currency: payment.currency,
                unit_amount: payment.amount,
                product_data: { name: 'AB Collections order ' + order.id },
              },
            },
          ],
          return_url: new URL(
            '/checkout/success?order=' + order.id,
            process.env.APP_ORIGIN,
          ).toString(),
        },
        { idempotencyKey: 'order:' + order.id },
      );
  if (
    session.livemode ||
    session.metadata?.orderId !== id ||
    session.amount_total !== payment.amount ||
    session.currency !== payment.currency
  )
    throw new Error('Stripe payment does not match this order.');
  await Order.updateOne(
    { _id: id, 'payment.sessionId': { $exists: false } },
    { $set: { 'payment.sessionId': session.id } },
  );
  if (
    session.payment_status === 'paid' ||
    session.status === 'expired' ||
    (session.payment_status === 'no_payment_required' &&
      session.status === 'complete' &&
      session.amount_total === 0)
  ) {
    const updated = await reconcileStripeOrder(id);
    return { success: true, order: orderData(updated!.toObject()) };
  }
  return {
    success: true,
    order: orderData((await Order.findById(id))!.toObject()),
    clientSecret: session.client_secret,
  };
}
export async function reconcileStripeOrder(id: string, adminCancellation = false) {
  const order = await Order.findById(id);
  if (
    !order ||
    order.payment.method !== 'Stripe' ||
    order.phase !== 'pending' ||
    !order.payment.sessionId
  )
    return order;
  const stripe = getStripe();
  const paid = await stripe.checkout.sessions.retrieve(order.payment.sessionId, {
    expand: ['payment_intent.payment_method'],
  });
  if (
    paid.livemode ||
    paid.metadata?.orderId !== id ||
    paid.amount_total !== order.payment.amount ||
    paid.currency !== order.payment.currency
  )
    throw new Error('Stripe payment does not match this order.');
  const paymentVerified =
    paid.payment_status === 'paid' ||
    (paid.payment_status === 'no_payment_required' &&
      paid.status === 'complete' &&
      paid.amount_total === 0);
  if (!paymentVerified && paid.status !== 'expired') return order;
  const token = paymentVerified ? null : await beginProductWrite();
  try {
    const session = await mongoose.startSession();
    try {
      await session.withTransaction(
        async () => {
          const current = await Order.findById(id).session(session);
          if (!current || current.phase !== 'pending') return;
          const success = paymentVerified;
          if (current.coupon) {
            const coupon = await Coupon.findById(current.coupon).session(session);
            if (!coupon) throw new Error('Reserved coupon record missing.');
            const customer = coupon.redemptions.find((r) => r.user.equals(current.user));
            if (!customer || customer.reserved < 1 || coupon.reserved < 1)
              throw new Error('Coupon reservation missing.');
            coupon.reserved--;
            customer.reserved--;
            if (success) {
              coupon.used++;
              customer.count++;
            }
            await coupon.save({ session });
            current.couponState = success ? 'redeemed' : 'released';
          }
          if (success) {
            current.phase = 'confirmed';
            current.adminEmailPending = true;
            current.payment.status = 'paid';
            current.payment.paidAt = new Date();
            const intent = paid.payment_intent;
            if (intent && typeof intent !== 'string') {
              current.payment.intentId = intent.id;
            }
            const cart = await Cart.findOne({ user: current.user }).session(session);
            if (cart) {
              for (const bought of current.items) {
                const item = cart.items.id(bought._id);
                if (item) {
                  if (item.quantity <= bought.quantity) cart.items.pull(item._id);
                  else item.quantity -= bought.quantity;
                }
              }
              cart.checkoutOrder = undefined;
              if (!cart.items.length) cart.couponCode = null;
              await cart.save({ session });
            }
          } else {
            current.phase = 'expired';
            current.status = 'Cancelled';
            if (adminCancellation) current.buyerEmails.push('Cancelled');
            current.payment.status = 'expired';
            for (const item of current.items)
              for (const product of item.products)
                await Product.updateOne(
                  { _id: product.product },
                  { $inc: { stock: item.quantity, __v: 1 } },
                  { session },
                );
            await Cart.updateOne(
              { user: current.user, checkoutOrder: current._id },
              { $unset: { checkoutOrder: 1 }, $inc: { __v: 1 } },
              { session },
            );
          }
          await current.save({ session });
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
    return await Order.findById(id);
  } finally {
    if (token) await finishProductWrite(token);
  }
}
