import mongoose from 'mongoose';
import Order from '../models/Order';
import Product from '../models/Product';
import Coupon from '../models/Coupon';
import Cart from '../models/Cart';
import { orderSteps, orderData, reconcileStripeOrder, prepareStripeOrder } from '../orders';
import { getStripe } from '../config/stripe';
import { beginProductWrite, finishProductWrite } from './productCache';
export async function changeOrder(
  id: string,
  userId: string,
  admin: boolean,
  data: { version: number; status?: string; courier?: string; tracking?: string; note?: string },
) {
  const initial = await Order.findOne({ _id: id, ...(admin ? {} : { user: userId }) });
  if (!initial) throw new Error('Order not found.');
  if (initial.__v !== data.version) throw new Error('Order changed. Reload before editing.');
  if (
    data.status === 'Cancelled' &&
    initial.phase === 'pending' &&
    initial.payment.method === 'Stripe'
  ) {
    if (!initial.payment.sessionId) await prepareStripeOrder(id);
    const prepared = await Order.findById(id);
    if (prepared?.payment.sessionId && prepared.phase === 'pending') {
      const stripe = getStripe();
      const current = await stripe.checkout.sessions.retrieve(prepared.payment.sessionId);
      if (current.status === 'open') await stripe.checkout.sessions.expire(current.id);
    }
    const result = await reconcileStripeOrder(id, admin);
    if (result?.phase === 'pending')
      throw new Error('Payment is still being prepared. Retry shortly.');
    return orderData(result!.toObject(), admin);
  }
  const token = data.status === 'Cancelled' ? await beginProductWrite() : null;
  try {
    const session = await mongoose.startSession();
    try {
      await session.withTransaction(
        async () => {
          const order = await Order.findOne({
            _id: id,
            ...(admin ? {} : { user: userId }),
          }).session(session);
          if (!order || order.__v !== data.version)
            throw new Error('Order changed. Reload before editing.');
          if (data.status) {
            if (order.phase !== 'confirmed' || ['Delivered', 'Cancelled'].includes(order.status))
              throw new Error('This order cannot change status.');
            if (!admin && data.status !== 'Cancelled')
              throw new Error('Only cancellation is allowed.');
            if (data.status === 'Cancelled') {
              if (!['Order placed', 'Confirmed'].includes(order.status))
                throw new Error('Only unprocessed orders can be cancelled.');
              if (order.payment.status === 'paid')
                throw new Error(
                  'Paid Stripe orders require a refund workflow before cancellation.',
                );
              for (const item of order.items)
                for (const product of item.products)
                  await Product.updateOne(
                    { _id: product.product },
                    { $inc: { stock: item.quantity, __v: 1 } },
                    { session },
                  );
              order.phase = 'cancelled';
              order.status = 'Cancelled';
            } else {
              if (
                orderSteps.indexOf(data.status as (typeof orderSteps)[number]) <=
                orderSteps.indexOf(order.status as (typeof orderSteps)[number])
              )
                throw new Error('Choose a later valid status.');
              order.status = data.status as typeof order.status;
              for (const milestone of order.milestones)
                if (
                  orderSteps.indexOf(milestone.label as (typeof orderSteps)[number]) <=
                    orderSteps.indexOf(order.status as (typeof orderSteps)[number]) &&
                  !milestone.date
                )
                  milestone.date = new Date();
            }
            if (
              order.coupon &&
              order.couponState === 'reserved' &&
              (data.status === 'Cancelled' || data.status === 'Delivered')
            ) {
              const coupon = await Coupon.findById(order.coupon).session(session);
              if (!coupon) throw new Error('Reserved coupon missing.');
              const customer = coupon.redemptions.find((entry) => entry.user.equals(order.user));
              if (!customer || customer.reserved < 1 || coupon.reserved < 1)
                throw new Error('Coupon reservation missing.');
              customer.reserved--;
              coupon.reserved--;
              if (data.status === 'Delivered') {
                customer.count++;
                coupon.used++;
                order.couponState = 'redeemed';
              } else order.couponState = 'released';
              await coupon.save({ session });
            }
            if (data.status === 'Delivered' && order.payment.method === 'Cash on delivery') {
              order.payment.status = 'paid';
              order.payment.paidAt = new Date();
            }
            if (admin) order.buyerEmails.push(order.status);
          }
          if (admin) {
            if (data.courier !== undefined) order.courier = data.courier;
            if (data.tracking !== undefined) order.tracking = data.tracking;
            if (data.note !== undefined) order.note = data.note;
          }
          await order.save({ session });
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
    return orderData((await Order.findById(id))!.toObject(), admin);
  } finally {
    if (token) await finishProductWrite(token);
  }
}
