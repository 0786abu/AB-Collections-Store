import mongoose from 'mongoose';
import Catalog from '../src/backend/models/Catalog';
import Product from '../src/backend/models/Product';
import { categories } from '../src/data/categories';
import { connectDatabase } from '../src/backend/config/database';
import { getAuthRedis } from '../src/backend/config/redis';
import { beginProductWrite, finishProductWrite } from '../src/backend/utils/productCache';
import { lockCategoryWrite, unlockCategoryWrite } from '../src/backend/utils/categoryLock';
let token: string | null = null;
let lock: string | null = null;
async function seedCatalog() {
  await connectDatabase();
  await Catalog.init();
  token = await beginProductWrite();
  lock = await lockCategoryWrite();
  if (!lock) throw new Error('Catalog is being updated. Retry migration.');
  const legacy = await mongoose.connection.db!.collection('categories').find().toArray();
  let inserted = 0;
  for (const category of legacy) {
    if (typeof category.name !== 'string' || !category.image?.url)
      throw new Error('Legacy category has invalid data.');
    const slug = category.name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const result = await Catalog.updateOne(
      { type: 'category', slug },
      {
        $setOnInsert: {
          _id: category._id,
          name: category.name,
          type: 'category',
          slug,
          image: { url: category.image.url, publicId: category.image.publicId || '' },
          active: true,
          __v: category.__v || 0,
          createdAt: category.createdAt || new Date(),
        },
      },
      { upsert: true },
    );
    inserted += result.upsertedCount;
  }
  const categoryNames = [
    ...new Set([...categories.map((item) => item.name), ...(await Product.distinct('category'))]),
  ];
  for (const name of categoryNames) {
    const slug = name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    if (await Catalog.exists({ type: 'category', slug })) continue;
    const preset = categories.find((item) => item.name === name);
    const product = preset
      ? null
      : await Product.findOne({ category: name }).select('images').lean();
    const image = preset?.image || product?.images[0]?.url;
    if (!image) throw new Error('Category migration needs an image.');
    await Catalog.create({ name, type: 'category', image: { url: image, publicId: '' } });
    inserted++;
  }
  const brands = await Product.distinct('brand');
  for (const name of brands) {
    const slug = name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    if (!(await Catalog.exists({ type: 'brand', slug }))) {
      await Catalog.create({ name, type: 'brand' });
      inserted++;
    }
  }
  const attributes = [
    ...new Set([
      'USB-C',
      'USB-A',
      'Lightning',
      'Fast charging',
      'Wireless',
      'Retractable cable',
      ...(await Product.distinct('tags')),
    ]),
  ];
  for (const name of attributes) {
    const slug = name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    if (slug && slug !== 'all' && !(await Catalog.exists({ type: 'attribute', slug }))) {
      await Catalog.create({ name, type: 'attribute' });
      inserted++;
    }
  }
  console.log(
    'Catalog records imported: ' +
      inserted +
      '. Existing records and legacy category IDs were preserved.',
  );
}
seedCatalog()
  .catch((error) => {
    console.error('Catalog migration failed', {
      type: error instanceof Error ? error.name : 'UnknownError',
    });
    process.exitCode = 1;
  })
  .finally(async () => {
    if (lock) await unlockCategoryWrite(lock);
    if (token) await finishProductWrite(token);
    getAuthRedis().disconnect();
    await mongoose.disconnect();
  });
