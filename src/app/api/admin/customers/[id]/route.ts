import { NextResponse } from 'next/server';
import mongoose, { isValidObjectId } from 'mongoose';
import { z } from 'zod';
import User from '@/backend/models/User';
import Cart from '@/backend/models/Cart';
import Wishlist from '@/backend/models/Wishlist';
import Order from '@/backend/models/Order';
import { customerData, customerFields } from '@/backend/customers';
import { isAuthenticated } from '@/backend/utils/auth';
import { readAuthBody, checkOrigin } from '@/backend/utils/request';
import { rateLimit } from '@/backend/utils/rateLimit';
import { sendError } from '@/backend/utils/response';
import { orderData } from '@/backend/orders';
export const runtime = 'nodejs';
type Context = { params: Promise<{ id: string }> };
export async function GET(request: Request, context: Context) {
  try {
    const actor = await isAuthenticated();
    if (!actor) return sendError(401, 'Please sign in.');
    if (actor.role !== 'admin') return sendError(403, 'Admin access required.');
    const { id } = await context.params;
    const page = Number(new URL(request.url).searchParams.get('page') || 1);
    if (!isValidObjectId(id) || !Number.isSafeInteger(page) || page < 1 || page > 10000)
      return sendError(400, 'Invalid customer or page.');
    const user = await User.findOne({ _id: id, role: 'user' }).select(customerFields).lean();
    if (!user) return sendError(404, 'Customer not found.');
    const [orders, totals] = await Promise.all([
      Order.find({ user: user._id })
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * 10)
        .limit(10)
        .lean(),
      Order.aggregate<{ totalOrders: number; orderValue: number }>([
        { $match: { user: user._id } },
        {
          $group: {
            _id: null,
            totalOrders: { $sum: 1 },
            orderValue: {
              $sum: {
                $cond: [
                  { $and: [{ $eq: ['$phase', 'confirmed'] }, { $ne: ['$status', 'Cancelled'] }] },
                  '$total',
                  0,
                ],
              },
            },
          },
        },
      ]),
    ]);
    const summary = {
      totalOrders: totals[0]?.totalOrders || 0,
      orderValue: totals[0]?.orderValue || 0,
    };
    return NextResponse.json(
      {
        success: true,
        customer: customerData(user),
        orders: orders.map((order) => orderData(order, true)),
        summary,
        page,
        pages: Math.ceil(summary.totalOrders / 10),
      },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch {
    return sendError(503, 'Customer details could not be loaded.');
  }
}
export async function PATCH(request: Request, context: Context) {
  try {
    const actor = await isAuthenticated();
    if (!actor) return sendError(401, 'Please sign in.');
    if (actor.role !== 'admin') return sendError(403, 'Admin access required.');
    const { id } = await context.params;
    if (!isValidObjectId(id) || id === actor.userId) return sendError(400, 'Invalid customer.');
    const body = await readAuthBody(request);
    if (body.response) return body.response;
    const parsed = z
      .object({ active: z.boolean(), version: z.number().int().min(0) })
      .strict()
      .safeParse(body.data);
    if (!parsed.success) return sendError(400, 'Customer status and current version required.');
    const limited = await rateLimit('customer-write', actor.userId, 60, 60);
    if (limited) return limited;
    const user = await User.findOneAndUpdate(
      { _id: id, role: 'user', __v: parsed.data.version },
      {
        $set: { active: parsed.data.active },
        $inc: { tokenVersion: 1, profileVersion: 1, __v: 1 },
      },
      { returnDocument: 'after' },
    )
      .select(customerFields)
      .lean();
    if (!user) return sendError(409, 'Customer changed or is unavailable. Reload the list.');
    return NextResponse.json(
      { success: true, customer: customerData(user), message: 'Customer status updated.' },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch {
    return sendError(503, 'Customer status could not be updated.');
  }
}
export async function DELETE(request: Request, context: Context) {
  try {
    const actor = await isAuthenticated();
    if (!actor) return sendError(401, 'Please sign in.');
    if (actor.role !== 'admin') return sendError(403, 'Admin access required.');
    if (!checkOrigin(request)) return sendError(403, 'Invalid request origin.');
    const { id } = await context.params;
    const query = new URL(request.url).searchParams;
    const version = Number(query.get('version'));
    if (
      !isValidObjectId(id) ||
      id === actor.userId ||
      !query.has('version') ||
      !Number.isSafeInteger(version) ||
      version < 0
    )
      return sendError(400, 'Valid customer and version required.');
    const limited = await rateLimit('customer-write', actor.userId, 60, 60);
    if (limited) return limited;
    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        const user = await User.findOne({ _id: id, role: 'user', __v: version }).session(session);
        if (!user) throw new Error('Customer changed or is unavailable. Reload the list.');
        const pending = await Order.exists({
          user: id,
          phase: 'pending',
          'payment.method': 'Stripe',
        }).session(session);
        const lockedCart = await Cart.exists({ user: id, checkoutOrder: { $ne: null } }).session(
          session,
        );
        if (pending || lockedCart)
          throw new Error(
            'Resolve the pending payment before deleting this customer. You can deactivate the account now.',
          );
        await Cart.deleteOne({ user: id }, { session });
        await Wishlist.deleteMany({ user: id }, { session });
        const removed = await User.deleteOne({ _id: id, role: 'user', __v: version }, { session });
        if (removed.deletedCount !== 1)
          throw new Error('Customer changed or is unavailable. Reload the list.');
      });
    } finally {
      await session.endSession();
    }
    return NextResponse.json(
      { success: true, id, message: 'Customer deleted. Existing orders were preserved.' },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.startsWith('Customer changed') ||
        error.message.startsWith('Resolve the pending payment'))
    )
      return sendError(409, error.message);
    return sendError(503, 'Customer could not be deleted.');
  }
}
