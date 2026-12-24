import { NextResponse } from 'next/server';
import Coupon from '@/backend/models/Coupon';
import { couponInput, couponData } from '@/backend/coupons';
import { isAuthenticated } from '@/backend/utils/auth';
import { readAuthBody } from '@/backend/utils/request';
import { sendError } from '@/backend/utils/response';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET() {
  try {
    const actor = await isAuthenticated();
    if (!actor) return sendError(401, 'Please sign in.');
    if (actor.role !== 'admin') return sendError(403, 'Admin access required.');
    const coupons = await Coupon.find().sort({ createdAt: -1, _id: -1 }).limit(500).lean();
    return NextResponse.json(
      { success: true, coupons: coupons.map(couponData) },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch {
    return sendError(503, 'Coupons are temporarily unavailable.');
  }
}
export async function POST(request: Request) {
  try {
    const actor = await isAuthenticated();
    if (!actor) return sendError(401, 'Please sign in.');
    if (actor.role !== 'admin') return sendError(403, 'Admin access required.');
    const body = await readAuthBody(request);
    if (body.response) return body.response;
    const parsed = couponInput.safeParse(body.data);
    if (!parsed.success)
      return sendError(400, parsed.error.issues[0]?.message || 'Invalid coupon.');
    await Coupon.init();
    if ((await Coupon.countDocuments()) >= 500) return sendError(400, 'Coupon limit reached.');
    const data = parsed.data;
    const coupon = await Coupon.create({
      code: data.code,
      percent: data.percent,
      minimumEligible: data.minimumEligible,
      expiresAt: data.expiresAt ? new Date(data.expiresAt + 'T23:59:59.999Z') : null,
      active: data.active,
      usageLimit: data.usageLimit,
      perCustomer: data.perCustomer,
    });
    return NextResponse.json(
      { success: true, message: 'Coupon created.', coupon: couponData(coupon.toObject()) },
      { status: 201, headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 11000)
      return sendError(409, 'Coupon code already exists.');
    return sendError(503, 'Coupon could not be created.');
  }
}
