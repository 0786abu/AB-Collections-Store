import { NextResponse } from 'next/server';
import { isValidObjectId } from 'mongoose';
import Coupon from '@/backend/models/Coupon';
import { couponInput, couponData } from '@/backend/coupons';
import { isAuthenticated } from '@/backend/utils/auth';
import { readAuthBody, checkOrigin } from '@/backend/utils/request';
import { sendError } from '@/backend/utils/response';
export const runtime = 'nodejs';
type Context = { params: Promise<{ id: string }> };
export async function PUT(request: Request, context: Context) {
  try {
    const actor = await isAuthenticated();
    if (!actor) return sendError(401, 'Please sign in.');
    if (actor.role !== 'admin') return sendError(403, 'Admin access required.');
    const { id } = await context.params;
    if (!isValidObjectId(id)) return sendError(400, 'Invalid coupon ID.');
    const body = await readAuthBody(request);
    if (body.response) return body.response;
    const parsed = couponInput.safeParse(body.data);
    if (!parsed.success || parsed.data.version === undefined)
      return sendError(400, 'Valid coupon fields and current version are required.');
    const coupon = await Coupon.findById(id);
    if (!coupon) return sendError(404, 'Coupon not found.');
    const data = parsed.data;
    if (coupon.__v !== data.version)
      return sendError(409, 'Coupon changed. Reload before editing.');
    if (data.usageLimit < coupon.used + (coupon.reserved || 0))
      return sendError(400, 'Usage limit cannot be below recorded redemptions.');
    coupon.set({
      code: data.code,
      percent: data.percent,
      minimumEligible: data.minimumEligible,
      expiresAt: data.expiresAt ? new Date(data.expiresAt + 'T23:59:59.999Z') : null,
      active: data.active,
      usageLimit: data.usageLimit,
      perCustomer: data.perCustomer,
    });
    await coupon.save();
    return NextResponse.json(
      { success: true, message: 'Coupon updated.', coupon: couponData(coupon.toObject()) },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch (error) {
    if (error instanceof Error && error.name === 'VersionError')
      return sendError(409, 'Coupon changed. Reload before editing.');
    if (error && typeof error === 'object' && 'code' in error && error.code === 11000)
      return sendError(409, 'Coupon code already exists.');
    return sendError(503, 'Coupon could not be updated.');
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
      !query.has('version') ||
      !Number.isSafeInteger(version) ||
      version < 0
    )
      return sendError(400, 'Valid coupon ID and version required.');
    const coupon = await Coupon.findOneAndDelete({
      _id: id,
      __v: version,
      reserved: { $in: [0, null] },
    });
    if (!coupon)
      return sendError(
        409,
        'Coupon changed, was removed, or has pending orders. Deactivate it instead.',
      );
    return NextResponse.json(
      { success: true, message: 'Coupon deleted.', id },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch {
    return sendError(503, 'Coupon could not be deleted.');
  }
}
