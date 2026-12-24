import mongoose, { Schema, type InferSchemaType, type Model } from 'mongoose';
const cartSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    checkoutOrder: { type: Schema.Types.ObjectId, ref: 'Order' },
    couponCode: { type: String, trim: true, uppercase: true, default: null, maxlength: 40 },
    items: {
      type: [
        {
          kind: { type: String, enum: ['product', 'bundle'], required: true },
          products: {
            type: [
              {
                _id: false,
                product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
                catalogId: { type: String, required: true },
                name: { type: String, required: true, maxlength: 180 },
                category: { type: String, required: true, maxlength: 100 },
                slug: { type: String, required: true },
                image: { type: String, default: '' },
                price: { type: Number, required: true, min: 0, validate: Number.isFinite },
                originalPrice: { type: Number, min: 0, validate: Number.isFinite },
              },
            ],
            default: [],
          },
          quantity: {
            type: Number,
            required: true,
            default: 1,
            min: 1,
            max: 99,
            validate: Number.isSafeInteger,
          },
          bundleDiscountPercent: { type: Number, default: 0, min: 0, max: 100 },
          addedAt: { type: Date, default: Date.now, required: true },
          expiresAt: {
            type: Date,
            default: () => new Date(Date.now() + 72 * 3600000),
            required: true,
          },
        },
      ],
      default: [],
      validate: [(items: unknown[]) => items.length <= 100, 'Cart is limited to 100 entries.'],
    },
  },
  { timestamps: true, optimisticConcurrency: true, strict: 'throw' },
);
cartSchema.pre('validate', function () {
  for (const [i, item] of this.items.entries()) {
    if (!item) {
      this.invalidate('items', 'Invalid entry.');
      continue;
    }
    const ids = item.products.map((p) => p?.product?.toString());
    if (
      (item.kind === 'product' && ids.length !== 1) ||
      (item.kind === 'bundle' && (ids.length < 2 || ids.length > 5)) ||
      new Set(ids).size !== ids.length
    )
      this.invalidate('items.' + i + '.products', 'Invalid product grouping.');
    if (item.kind === 'product' && item.bundleDiscountPercent !== 0)
      this.invalidate('items.' + i, 'Single products cannot have bundle savings.');
  }
});
cartSchema.index({ 'items.expiresAt': 1 });
cartSchema.index({ 'items.addedAt': 1 });
export type CartRecord = InferSchemaType<typeof cartSchema>;
if (mongoose.models.Cart && !mongoose.models.Cart.schema.path('checkoutOrder'))
  mongoose.deleteModel('Cart');
const Cart: Model<CartRecord> =
  (mongoose.models.Cart as Model<CartRecord> | undefined) ||
  mongoose.model<CartRecord>('Cart', cartSchema);
export default Cart;
