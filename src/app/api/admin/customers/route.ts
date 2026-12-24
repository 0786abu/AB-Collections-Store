import { NextResponse } from 'next/server';
import User from '@/backend/models/User';
import { customerData, customerFields } from '@/backend/customers';
import { isAuthenticated } from '@/backend/utils/auth';
import { sendError } from '@/backend/utils/response';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(request: Request) {
  try {
    const actor = await isAuthenticated();
    if (!actor) return sendError(401, 'Please sign in.');
    if (actor.role !== 'admin') return sendError(403, 'Admin access required.');
    const page = Number(new URL(request.url).searchParams.get('page') || 1);
    if (!Number.isSafeInteger(page) || page < 1 || page > 10000)
      return sendError(400, 'Invalid page.');
    const [users, total] = await Promise.all([
      User.find({ role: 'user' })
        .select(customerFields)
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * 100)
        .limit(100)
        .lean(),
      User.countDocuments({ role: 'user' }),
    ]);
    return NextResponse.json(
      { success: true, customers: users.map(customerData), total, pages: Math.ceil(total / 100) },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch {
    return sendError(503, 'Customers could not be loaded.');
  }
}
