import type { HydratedDocument } from 'mongoose';
import Catalog, { type CatalogRecord } from '../models/Catalog';
import Product from '../models/Product';
export async function saveCatalogRename(item: HydratedDocument<CatalogRecord>, oldName: string) {
  await item.validate();
  if (await Catalog.exists({ _id: { $ne: item._id }, type: item.type, slug: item.slug })) {
    const error = new Error('Duplicate catalog name');
    Object.assign(error, { code: 11000 });
    throw error;
  }
  if (oldName === item.name || item.type === 'attribute') {
    await item.save();
    return;
  }
  const field = item.type === 'category' ? 'category' : 'brand';
  const products = await Product.find({ [field]: oldName })
    .select('_id')
    .lean()
    .maxTimeMS(10000);
  const ids = products.map((product) => product._id);
  try {
    await Product.updateMany(
      { _id: { $in: ids }, [field]: oldName },
      { $set: { [field]: item.name }, $inc: { __v: 1 } },
    ).maxTimeMS(10000);
    await item.save();
  } catch (error) {
    await Product.updateMany(
      { _id: { $in: ids }, [field]: item.name },
      { $set: { [field]: oldName }, $inc: { __v: 1 } },
    ).maxTimeMS(10000);
    throw error;
  }
}
