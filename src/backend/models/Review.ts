import mongoose, { Schema, type InferSchemaType, type Model } from 'mongoose';

const reviewSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    order: { type: Schema.Types.ObjectId, ref: 'Order', required: true },
    name: { type: String, required: true, trim: true, maxlength: 180 },
    rating: { type: Number, required: true, min: 1, max: 5, validate: Number.isInteger },
    title: { type: String, required: true, trim: true, maxlength: 80 },
    message: { type: String, required: true, trim: true, minlength: 10, maxlength: 1000 },
  },
  { timestamps: true, strict: 'throw' },
);
reviewSchema.index({ product: 1, user: 1 }, { unique: true });
reviewSchema.index({ product: 1, createdAt: -1, _id: -1 });
export type ReviewRecord = InferSchemaType<typeof reviewSchema>;
const Review: Model<ReviewRecord> =
  (mongoose.models.Review as Model<ReviewRecord> | undefined) ||
  mongoose.model('Review', reviewSchema);
export default Review;
