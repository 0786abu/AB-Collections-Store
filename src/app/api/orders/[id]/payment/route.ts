import { NextResponse } from 'next/server';
import { isValidObjectId } from 'mongoose';
import { isAuthenticated } from '@/backend/utils/auth';
import { checkOrigin } from '@/backend/utils/request';
import { rateLimit } from '@/backend/utils/rateLimit';
import { sendError } from '@/backend/utils/response';
import Order from '@/backend/models/Order';
import { prepareStripeOrder } from '@/backend/orders';
export const runtime = 'nodejs';
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const actor = await isAuthenticated();
    if (!actor) return sendError(401, 'Please sign in.');
    if (!checkOrigin(request)) return sendError(403, 'Invalid origin.');
    const { id } = await context.params;
    if (!isValidObjectId(id)) return sendError(400, 'Invalid order.');
    const limited = await rateLimit('payment-resume', actor.userId, 20, 60);
    if (limited) return limited;
    const order = await Order.findOne({ _id: id, user: actor.userId });
    if (!order) return sendError(404, 'Order not found.');
    return NextResponse.json(await prepareStripeOrder(id), {
      headers: { 'Cache-Control': 'private, no-store' },
    });
  } catch {
    return sendError(503, 'Payment could not be prepared. Retry this order or contact support.');
  }
}
