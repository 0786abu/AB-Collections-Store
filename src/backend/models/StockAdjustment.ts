import mongoose, { Schema, type InferSchemaType, type Model } from 'mongoose';
const stockAdjustmentSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    productName: { type: String, required: true, maxlength: 180 },
    beforeStock: { type: Number, required: true, min: 0, validate: Number.isSafeInteger },
    afterStock: { type: Number, required: true, min: 0, validate: Number.isSafeInteger },
    delta: {
      type: Number,
      required: true,
      validate: (value: number) => Number.isSafeInteger(value) && value !== 0,
    },
    reason: {
      type: String,
      required: true,
      enum: ['Restock', 'Stock correction', 'Damage', 'Stock removal'],
    },
    note: { type: String, trim: true, default: '', maxlength: 300 },
    admin: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    adminName: { type: String, required: true, maxlength: 180 },
  },
  { timestamps: true, versionKey: false, strict: 'throw' },
);
stockAdjustmentSchema.index({ createdAt: -1, _id: -1 });
stockAdjustmentSchema.index({ product: 1, createdAt: -1, _id: -1 });
export type StockAdjustmentRecord = InferSchemaType<typeof stockAdjustmentSchema>;
const StockAdjustment: Model<StockAdjustmentRecord> =
  (mongoose.models.StockAdjustment as Model<StockAdjustmentRecord> | undefined) ||
  mongoose.model<StockAdjustmentRecord>('StockAdjustment', stockAdjustmentSchema);
export default StockAdjustment;
