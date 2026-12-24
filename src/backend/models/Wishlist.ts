import mongoose, { Schema, type InferSchemaType, type Model } from 'mongoose';

const wishlistSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  },
  { timestamps: true, versionKey: false, strict: 'throw' },
);
wishlistSchema.index({ user: 1, product: 1 }, { unique: true });
wishlistSchema.index({ user: 1, createdAt: -1, _id: -1 });
export type WishlistRecord = InferSchemaType<typeof wishlistSchema>;
const Wishlist: Model<WishlistRecord> =
  (mongoose.models.Wishlist as Model<WishlistRecord> | undefined) ||
  mongoose.model<WishlistRecord>('Wishlist', wishlistSchema);
export default Wishlist;
