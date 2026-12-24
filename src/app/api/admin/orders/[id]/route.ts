import { NextResponse } from 'next/server';
import { isValidObjectId } from 'mongoose';
import { z } from 'zod';
import { isAuthenticated } from '@/backend/utils/auth';
import { readAuthBody } from '@/backend/utils/request';
import { sendError } from '@/backend/utils/response';
import Order from '@/backend/models/Order';
import { orderData } from '@/backend/orders';
import { changeOrder } from '@/backend/utils/changeOrder';
export const runtime = 'nodejs';
type Context = { params: Promise<{ id: string }> };
const input = z
  .object({
    version: z.number().int().min(0),
    status: z
      .enum(['Order placed', 'Confirmed', 'Packed', 'In transit', 'Delivered', 'Cancelled'])
      .optional(),
    courier: z.string().trim().max(100).optional(),
    tracking: z.string().trim().max(100).optional(),
    note: z.string().trim().max(2000).optional(),
  })
  .strict();
export async function GET(_request: Request, context: Context) {
  try {
    const actor = await isAuthenticated();
    if (!actor) return sendError(401, 'Please sign in.');
    if (actor.role !== 'admin') return sendError(403, 'Admin required.');
    const { id } = await context.params;
    if (!isValidObjectId(id)) return sendError(400, 'Invalid order.');
    const order = await Order.findById(id);
    if (!order) return sendError(404, 'Order not found.');
    return NextResponse.json(
      { success: true, order: orderData(order.toObject(), true) },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch {
    return sendError(503, 'Order unavailable.');
  }
}
export async function PATCH(request: Request, context: Context) {
  try {
    const actor = await isAuthenticated();
    if (!actor) return sendError(401, 'Please sign in.');
    if (actor.role !== 'admin') return sendError(403, 'Admin required.');
    const { id } = await context.params;
    if (!isValidObjectId(id)) return sendError(400, 'Invalid order.');
    const body = await readAuthBody(request);
    if (body.response) return body.response;
    const parsed = input.safeParse(body.data);
    if (!parsed.success) return sendError(400, 'Invalid order changes.');
    return NextResponse.json(
      {
        success: true,
        message: 'Order updated.',
        order: await changeOrder(id, actor.userId, true, parsed.data),
      },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch (error) {
    return sendError(
      409,
      error instanceof Error && /Order|order|status|processed|Paid|Coupon/.test(error.message)
        ? error.message
        : 'Order update failed. Transactions require a MongoDB replica set.',
    );
  }
}
