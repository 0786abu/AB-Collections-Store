import mongoose from 'mongoose';
import Category from '../src/backend/models/Category';
import Product from '../src/backend/models/Product';
import { categories } from '../src/data/categories';
import { connectDatabase } from '../src/backend/config/database';
import { beginProductWrite, finishProductWrite } from '../src/backend/utils/productCache';
import { getAuthRedis } from '../src/backend/config/redis';
let token: string | null = null;
async function seedCategories() {
  await connectDatabase();
  await Category.init();
  token = await beginProductWrite();
  const names = [
    ...new Set([
      ...categories.map((category) => category.name),
      ...(await Product.distinct('category')),
    ]),
  ];
  let inserted = 0;
  for (const name of names) {
    const existing = await Category.findOne({ name, type: 'category' });
    if (existing) continue;
    const sample = categories.find((category) => category.name === name);
    const product = sample
      ? null
      : await Product.findOne({ category: name }).select('images').lean();
    const image = sample?.image || product?.images[0]?.url;
    if (!image) throw new Error('Category needs an image before migration.');
    await Category.create({ name, image: { url: image, publicId: '' } });
    inserted++;
  }
  console.log('Categories imported: ' + inserted + '. Existing records were left unchanged.');
}
seedCategories()
  .catch((error) => {
    console.error('Category import failed', {
      type: error instanceof Error ? error.name : 'UnknownError',
    });
    process.exitCode = 1;
  })
  .finally(async () => {
    if (token) await finishProductWrite(token);
    getAuthRedis().disconnect();
    await mongoose.disconnect();
  });
