import mongoose, { Schema, type InferSchemaType, type Model } from 'mongoose';

const imageSchema = new Schema(
  {
    url: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2048,
      match: /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/|\/images\/products\/)/,
    },
    publicId: { type: String, default: '', trim: true, maxlength: 300 },
  },
  { _id: false },
);

const productSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 180 },
    shortName: { type: String, required: true, trim: true, maxlength: 100 },
    slug: { type: String, required: true, unique: true, maxlength: 200 },
    sku: { type: String, required: true, unique: true, trim: true, uppercase: true, maxlength: 80 },
    legacyId: { type: String, unique: true, sparse: true, immutable: true },
    brand: { type: String, required: true, trim: true, maxlength: 100 },
    category: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, trim: true, default: '', maxlength: 10000 },
    images: {
      type: [imageSchema],
      default: [],
      validate: [(images: unknown[]) => images.length <= 5, 'Use no more than 5 images.'],
    },
    price: { type: Number, required: true, min: 0, validate: Number.isFinite },
    originalPrice: { type: Number, min: 0, validate: Number.isFinite },
    tags: {
      type: [{ type: String, required: true, trim: true, maxlength: 50 }],
      default: [],
      validate: [(tags: string[]) => tags.length <= 12, 'Use no more than 12 tags.'],
    },
    specs: {
      type: Map,
      of: { type: String, required: true, trim: true, maxlength: 500 },
      default: {},
      validate: [
        (specs: Map<string, string>) => specs.size <= 40,
        'Use no more than 40 specifications.',
      ],
    },
    condition: { type: String, enum: ['New', 'Pre-owned'], default: 'New', required: true },
    stock: { type: Number, min: 0, default: 0, required: true, validate: Number.isSafeInteger },
    lowStock: { type: Number, min: 0, default: 10, required: true, validate: Number.isSafeInteger },
    bundleEligible: { type: Boolean, default: false, required: true },
    partnerProduct: { type: Schema.Types.ObjectId, ref: 'Product', default: null },
    partnerEnabled: { type: Boolean, default: false, required: true },
    newArrival: { type: Boolean, default: false, required: true },
    bestSeller: { type: Boolean, default: false, required: true },
    premium: { type: Boolean, default: false, required: true },
    publication: {
      type: String,
      enum: ['Draft', 'Published', 'Archived'],
      default: 'Draft',
      required: true,
    },
  },
  { timestamps: true, optimisticConcurrency: true },
);

productSchema.pre('validate', function () {
  if (this.partnerEnabled && !this.partnerProduct) {
    this.invalidate('partnerProduct', 'Choose a partner before enabling the pairing.');
  }
  if (this.partnerProduct?.equals(this._id)) {
    this.invalidate('partnerProduct', 'A product cannot be paired with itself.');
  }
  if (typeof this.name === 'string') {
    this.slug = this.name
      .normalize('NFKD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .trim()
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-|-$/g, '');
  }

  if (this.originalPrice != null && this.originalPrice < this.price) {
    this.invalidate('originalPrice', 'Original price cannot be less than the selling price.');
  }

  if (this.publication === 'Published' && !this.description?.trim()) {
    this.invalidate('description', 'A description is required to publish a product.');
  }

  if (this.publication === 'Published' && this.images.length !== 5) {
    this.invalidate('images', 'A published product must have exactly 5 images.');
  }
});

productSchema.index({ publication: 1, createdAt: -1 });
productSchema.index({ publication: 1, category: 1, brand: 1, price: 1 });
productSchema.index({ publication: 1, brand: 1, price: 1 });
productSchema.index({ publication: 1, bundleEligible: 1, createdAt: -1 });
productSchema.index({ publication: 1, newArrival: 1, createdAt: -1 });
productSchema.index({ publication: 1, bestSeller: 1, createdAt: -1 });
productSchema.index({ publication: 1, premium: 1, createdAt: -1 });
productSchema.index({ partnerProduct: 1 });

export type ProductRecord = InferSchemaType<typeof productSchema>;
if (mongoose.models.Product && !mongoose.models.Product.schema.path('partnerEnabled')) {
  mongoose.deleteModel('Product');
}
const Product: Model<ProductRecord> =
  (mongoose.models.Product as Model<ProductRecord> | undefined) ||
  mongoose.model<ProductRecord>('Product', productSchema);

export default Product;
