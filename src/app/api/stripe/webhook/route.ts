import { NextResponse } from 'next/server';
import { getStripe } from '@/backend/config/stripe';
import { connectDatabase } from '@/backend/config/database';
import Order from '@/backend/models/Order';
import { reconcileStripeOrder } from '@/backend/orders';
import { isValidObjectId } from 'mongoose';
export const runtime = 'nodejs';
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !process.env.STRIPE_SECRET_KEY?.startsWith('sk_test_'))
    return NextResponse.json({ success: false }, { status: 503 });
  const stripe = getStripe();
  let event;
  try {
    const reader = request.body?.getReader();
    if (!reader) return NextResponse.json({ success: false }, { status: 400 });
    const chunks: Uint8Array[] = [];
    let length = 0;
    while (true) {
      const result = await reader.read();
      if (result.done) break;
      length += result.value.byteLength;
      if (length > 1024 * 1024) {
        await reader.cancel();
        return NextResponse.json({ success: false }, { status: 413 });
      }
      chunks.push(result.value);
    }
    const raw = Buffer.concat(chunks);
    event = stripe.webhooks.constructEvent(
      raw,
      request.headers.get('stripe-signature') || '',
      secret,
    );
  } catch {
    return NextResponse.json({ success: false }, { status: 400 });
  }
  if (event.livemode) return NextResponse.json({ success: false }, { status: 400 });
  try {
    if (
      [
        'checkout.session.completed',
        'checkout.session.async_payment_succeeded',
        'checkout.session.expired',
      ].includes(event.type)
    ) {
      await connectDatabase();
      const session = event.data.object as { id: string; metadata?: { orderId?: string } };
      const order =
        (await Order.findOne({ 'payment.sessionId': session.id })) ||
        (isValidObjectId(session.metadata?.orderId)
          ? await Order.findById(session.metadata!.orderId)
          : null);
      if (order && !order.payment.sessionId) {
        const verified = await stripe.checkout.sessions.retrieve(session.id);
        if (
          verified.livemode ||
          verified.metadata?.orderId !== order.id ||
          verified.amount_total !== order.payment.amount ||
          verified.currency !== order.payment.currency ||
          order.payment.method !== 'Stripe'
        )
          throw new Error('Payment mismatch.');
        await Order.updateOne(
          { _id: order._id, 'payment.sessionId': { $exists: false } },
          { $set: { 'payment.sessionId': session.id } },
        );
      }
      if (order) await reconcileStripeOrder(order.id);
    }
    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
