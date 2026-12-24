import { NextResponse } from 'next/server';
import Order from '@/backend/models/Order';
import { orderData } from '@/backend/orders';
import { isAuthenticated } from '@/backend/utils/auth';
import { sendError } from '@/backend/utils/response';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(request: Request) {
  try {
    const actor = await isAuthenticated();
    if (!actor) return sendError(401, 'Please sign in.');
    if (actor.role !== 'admin') return sendError(403, 'Admin required.');
    const page = Number(new URL(request.url).searchParams.get('page') || 1);
    if (!Number.isInteger(page) || page < 1 || page > 10000) return sendError(400, 'Invalid page.');
    const [orders, total] = await Promise.all([
      Order.find()
        .sort({ createdAt: -1 })
        .skip((page - 1) * 100)
        .limit(100)
        .lean(),
      Order.countDocuments(),
    ]);
    return NextResponse.json(
      {
        success: true,
        orders: orders.map((order) => orderData(order, true)),
        total,
        pages: Math.ceil(total / 100),
      },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch {
    return sendError(503, 'Orders unavailable.');
  }
}
