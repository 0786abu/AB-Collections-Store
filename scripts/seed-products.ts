import { beginProductWrite, finishProductWrite } from '../src/backend/utils/productCache';
import { getAuthRedis } from '../src/backend/config/redis';
import mongoose from 'mongoose';
import { products } from '../src/data/products';
import Product from '../src/backend/models/Product';
import { connectDatabase } from '../src/backend/config/database';

let writeToken: string | null = null;
async function seedProducts() {
  await connectDatabase();
  await Product.init();
  writeToken = await beginProductWrite();
  let inserted = 0;
  for (const [index, product] of products.entries()) {
    const sku = `AB-${product.category.slice(0, 3).toUpperCase()}-${String(index + 1).padStart(4, '0')}`;
    if (await Product.exists({ $or: [{ legacyId: product.id }, { sku }, { slug: product.slug }] }))
      continue;
    const { id, source: _source, ...fields } = product;
    await Product.create({
      ...fields,
      legacyId: id,
      sku,
      images: product.images.map((url) => ({ url, publicId: '' })),
      publication: 'Published',
      lowStock: 10,
    });
    inserted++;
  }
  console.log(`Products imported: ${inserted}. Existing records were left unchanged.`);
}

seedProducts()
  .catch((error: unknown) => {
    console.error('Product import failed', {
      type: error instanceof Error ? error.name : 'UnknownError',
    });
    process.exitCode = 1;
  })
  .finally(async () => {
    if (writeToken) await finishProductWrite(writeToken);
    getAuthRedis().disconnect();
    await mongoose.disconnect();
  });
