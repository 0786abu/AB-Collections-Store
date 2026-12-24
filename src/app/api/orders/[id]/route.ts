import { NextResponse } from 'next/server';
import { isValidObjectId } from 'mongoose';
import Order from '@/backend/models/Order';
import { isAuthenticated } from '@/backend/utils/auth';
import { sendError } from '@/backend/utils/response';
import { orderData, reconcileStripeOrder } from '@/backend/orders';
import { rateLimit } from '@/backend/utils/rateLimit';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const actor = await isAuthenticated();
    if (!actor) return sendError(401, 'Please sign in.');
    const limited = await rateLimit('order-read', actor.userId, 120, 60);
    if (limited) return limited;
    const { id } = await context.params;
    if (!isValidObjectId(id)) return sendError(400, 'Invalid order ID.');
    let order = await Order.findOne({ _id: id, user: actor.userId });
    if (!order) return sendError(404, 'Order not found.');
    if (order.phase === 'pending' && order.payment.method === 'Stripe')
      order = await reconcileStripeOrder(id);
    return NextResponse.json(
      { success: true, order: orderData(order!.toObject()) },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch {
    return sendError(503, 'Order verification is temporarily unavailable. Please retry.');
  }
}
