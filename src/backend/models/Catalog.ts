import mongoose, { Schema, type InferSchemaType } from 'mongoose';
const catalogSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    type: {
      type: String,
      enum: ['category', 'brand', 'attribute'],
      required: true,
      default: 'category',
    },
    slug: { type: String, required: true },
    image: { url: String, publicId: { type: String, default: '' } },
    active: { type: Boolean, default: true },
  },
  { timestamps: true, optimisticConcurrency: true },
);
catalogSchema.pre('validate', function () {
  this.slug = this.name
    ?.trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  if (!this.slug || this.slug === 'all')
    this.invalidate('name', 'Use a name with letters or numbers, other than All.');
  if (this.type === 'category' && !this.image?.url)
    this.invalidate('image.url', 'A category image is required.');
  if (this.type !== 'category' && this.image?.url)
    this.invalidate('image.url', 'Images are only allowed for categories.');
});
catalogSchema.index({ type: 1, slug: 1 }, { unique: true });
catalogSchema.index({ type: 1, active: 1, name: 1 });
export type CatalogRecord = InferSchemaType<typeof catalogSchema>;
const Catalog: mongoose.Model<CatalogRecord> =
  (mongoose.models.Catalog as mongoose.Model<CatalogRecord> | undefined) ||
  mongoose.model<CatalogRecord>('Catalog', catalogSchema);
export default Catalog;
