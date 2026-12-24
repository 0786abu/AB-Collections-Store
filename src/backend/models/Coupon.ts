import mongoose, { Schema, type InferSchemaType, type Model } from 'mongoose';
const couponSchema = new Schema(
  {
    code: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      unique: true,
      match: /^[A-Z0-9_-]{3,24}$/,
    },
    percent: { type: Number, required: true, min: 0.01, max: 100, validate: Number.isFinite },
    minimumEligible: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      max: 100000000,
      validate: Number.isFinite,
    },
    expiresAt: { type: Date, default: null },
    active: { type: Boolean, default: true, required: true },
    usageLimit: { type: Number, default: 100, min: 1, validate: Number.isSafeInteger },
    perCustomer: { type: Number, default: 1, min: 1, validate: Number.isSafeInteger },
    reserved: { type: Number, default: 0, min: 0 },
    used: { type: Number, default: 0, min: 0, validate: Number.isSafeInteger },
    redemptions: {
      type: [
        {
          _id: false,
          user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
          reserved: { type: Number, default: 0, min: 0 },
          count: { type: Number, min: 0, default: 0, validate: Number.isSafeInteger },
        },
      ],
      default: [],
    },
  },
  { timestamps: true, optimisticConcurrency: true, strict: 'throw' },
);
export type CouponRecord = InferSchemaType<typeof couponSchema>;
if (mongoose.models.Coupon && !mongoose.models.Coupon.schema.path('reserved'))
  mongoose.deleteModel('Coupon');
const Coupon: Model<CouponRecord> =
  (mongoose.models.Coupon as Model<CouponRecord> | undefined) ||
  mongoose.model<CouponRecord>('Coupon', couponSchema);
export default Coupon;
