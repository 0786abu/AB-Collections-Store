import mongoose, { Schema, type InferSchemaType, type Model } from 'mongoose';
const orderSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    checkoutKey: { type: String, required: true, unique: true },
    adminEmailPending: { type: Boolean, sparse: true, index: true },
    buyerEmails: { type: [String], default: [] },
    phase: { type: String, enum: ['pending', 'confirmed', 'cancelled', 'expired'], required: true },
    status: {
      type: String,
      enum: ['Order placed', 'Confirmed', 'Packed', 'In transit', 'Delivered', 'Cancelled'],
      default: 'Order placed',
    },
    items: {
      type: [
        {
          kind: { type: String, enum: ['product', 'bundle'], required: true },
          quantity: { type: Number, required: true, min: 1, validate: Number.isSafeInteger },
          bundleDiscountPercent: { type: Number, default: 0, min: 0, max: 100 },
          couponSavings: { type: Number, default: 0, min: 0 },
          products: {
            type: [
              {
                _id: false,
                product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
                catalogId: { type: String, required: true },
                name: { type: String, required: true },
                category: { type: String, required: true },
                slug: { type: String, required: true },
                image: { type: String, required: true },
                price: { type: Number, required: true, min: 0 },
                originalPrice: { type: Number, min: 0 },
              },
            ],
            required: true,
          },
        },
      ],
      required: true,
      immutable: true,
    },
    subtotal: { type: Number, required: true, min: 0 },
    productSavings: { type: Number, default: 0, min: 0 },
    bundleSavings: { type: Number, default: 0, min: 0 },
    couponSavings: { type: Number, default: 0, min: 0 },
    couponCode: { type: String, default: null },
    couponPercent: { type: Number, default: 0, min: 0, max: 100 },
    delivery: { type: Number, required: true, min: 0 },
    deliveryMethod: { type: String, required: true },
    total: { type: Number, required: true, min: 0 },
    address: {
      type: new Schema(
        {
          name: { type: String, required: true },
          phone: { type: String, required: true },
          street: { type: String, required: true },
          city: { type: String, required: true },
          province: { type: String, required: true },
          postcode: String,
        },
        { _id: false },
      ),
      required: true,
    },
    email: { type: String, required: true },
    coupon: { type: Schema.Types.ObjectId, ref: 'Coupon' },
    couponState: {
      type: String,
      enum: ['none', 'reserved', 'redeemed', 'released'],
      default: 'none',
    },
    payment: {
      type: new Schema(
        {
          method: { type: String, enum: ['Cash on delivery', 'Stripe'], required: true },
          status: {
            type: String,
            enum: ['pending', 'paid', 'failed', 'expired'],
            default: 'pending',
          },
          amount: { type: Number, required: true, min: 0, validate: Number.isSafeInteger },
          currency: { type: String, default: 'pkr' },
          sessionId: { type: String },
          intentId: String,
          paidAt: Date,
        },
        { _id: false },
      ),
      required: true,
    },
    courier: { type: String, default: '', maxlength: 100 },
    tracking: { type: String, default: '', maxlength: 100 },
    note: { type: String, default: '', maxlength: 2000 },
    milestones: { type: [{ _id: false, label: String, date: Date }], default: [] },
  },
  { timestamps: true, optimisticConcurrency: true, strict: 'throw' },
);
orderSchema.index({ 'payment.sessionId': 1 }, { unique: true, sparse: true });
orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ createdAt: -1 });
orderSchema.index({ 'buyerEmails.0': 1 }, { sparse: true });
export type OrderRecord = InferSchemaType<typeof orderSchema>;
if (mongoose.models.Order && !mongoose.models.Order.schema.path('buyerEmails'))
  mongoose.deleteModel('Order');
const Order: Model<OrderRecord> =
  (mongoose.models.Order as Model<OrderRecord> | undefined) ||
  mongoose.model<OrderRecord>('Order', orderSchema);
export default Order;
