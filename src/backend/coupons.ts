import 'server-only';
import { z } from 'zod';
import type { Types, ClientSession } from 'mongoose';
import Coupon, { type CouponRecord } from './models/Coupon';
export const couponInput = z
  .object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9_-]{3,24}$/),
    percent: z.number().min(0.01).max(100).multipleOf(0.01),
    minimumEligible: z.number().min(0).max(100000000).multipleOf(0.01),
    expiresAt: z
      .string()
      .refine(
        (value) =>
          value === '' ||
          (/^\d{4}-\d{2}-\d{2}$/.test(value) &&
            !Number.isNaN(Date.parse(value)) &&
            new Date(value).toISOString().slice(0, 10) === value),
        'Use a valid expiry date.',
      ),
    active: z.boolean(),
    usageLimit: z.number().int().min(1).max(100000000),
    perCustomer: z.number().int().min(1).max(100000000),
    version: z.number().int().min(0).optional(),
  })
  .strict();
export function couponData(coupon: CouponRecord & { _id: Types.ObjectId; __v: number }) {
  return {
    id: coupon._id.toString(),
    code: coupon.code,
    percent: coupon.percent,
    minimumEligible: coupon.minimumEligible,
    expiresAt: coupon.expiresAt?.toISOString().slice(0, 10) || '',
    active: coupon.active,
    usageLimit: coupon.usageLimit,
    perCustomer: coupon.perCustomer,
    used: coupon.used,
    version: coupon.__v,
  };
}
export async function getValidCoupon(
  code: string,
  userId: Types.ObjectId | string,
  session?: ClientSession,
) {
  const coupon = await Coupon.findOne({
    code: code.trim().toUpperCase(),
    active: true,
    $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }],
  })
    .session(session || null)
    .lean();
  if (
    !coupon ||
    !Number.isFinite(coupon.percent) ||
    coupon.percent <= 0 ||
    coupon.percent > 100 ||
    !Number.isFinite(coupon.minimumEligible) ||
    coupon.minimumEligible < 0 ||
    coupon.used + (coupon.reserved || 0) >= coupon.usageLimit
  )
    return null;
  const redeemed = coupon.redemptions.find((entry) => entry.user.toString() === userId.toString());
  if ((redeemed?.count || 0) + (redeemed?.reserved || 0) >= coupon.perCustomer) return null;
  return {
    code: coupon.code,
    percent: coupon.percent,
    minimumEligible: coupon.minimumEligible,
    description: 'Full-price single products only',
    expiresAt: coupon.expiresAt?.toISOString(),
  };
}
