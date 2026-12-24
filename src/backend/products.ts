import Category from './models/Category';
import 'server-only';
import { getAuthRedis } from './config/redis';
import {
  getProductCacheVersion,
  productCachePrefix,
  PRODUCT_CACHE_TTL,
} from './utils/productCache';
import type { ShopFilterOptions, ShopSelection } from '@/components/shop/shopFilters';
import { Types } from 'mongoose';
import { connectDatabase } from './config/database';
import Product, { type ProductRecord } from './models/Product';
import { readShopFilters, type ShopSearchParams } from '@/components/shop/shopFilters';
import type { Product as PublicProduct } from '@/types';

type StoredProduct = ProductRecord & { _id: Types.ObjectId; __v: number };
type DetailResult = { product: PublicProduct; partner: PublicProduct | null };

export function publicProduct(product: StoredProduct): PublicProduct {
  const images = product.images.map((image) => image.url);
  return {
    id: product.legacyId || product._id.toString(),
    name: product.name,
    shortName: product.shortName,
    slug: product.slug,
    brand: product.brand,
    category: product.category,
    description: product.description,
    price: product.price,
    originalPrice: product.originalPrice ?? undefined,
    images: [images[0] || '', images[1] || '', images[2] || '', images[3] || '', images[4] || ''],
    tags: product.tags,
    specs: product.specs instanceof Map ? Object.fromEntries(product.specs) : product.specs,
    condition: product.condition,
    stock: product.stock,
    bundleEligible: product.bundleEligible,
    newArrival: product.newArrival,
    bestSeller: product.bestSeller,
    premium: product.premium,
  };
}

export function adminProduct(product: StoredProduct) {
  return {
    ...publicProduct(product),
    id: product._id.toString(),
    sku: product.sku,
    publication: product.publication,
    lowStock: product.lowStock,
    createdAt: product.createdAt.toISOString(),
    version: product.__v,
    partnerProduct: product.partnerProduct?.toString() || null,
    partnerEnabled: product.partnerEnabled ?? false,
  };
}

type ShopResult = ShopSelection & {
  products: PublicProduct[];
  total: number;
  page: number;
  options: ShopFilterOptions;
};

export async function getCachedShopProducts(segments: string[], search: ShopSearchParams) {
  const version = await getProductCacheVersion();
  const optionsKey = productCachePrefix + ':' + version + ':shop-options';
  let options: ShopFilterOptions | null = null;
  if (version) {
    try {
      const cached = await getAuthRedis().get(optionsKey);
      if (cached) {
        const value = JSON.parse(cached) as ShopFilterOptions;
        if (Array.isArray(value?.categories) && Array.isArray(value?.brands)) options = value;
      }
    } catch {
      console.error('Shop options cache read failed; using database');
    }
  }
  if (!options) {
    await connectDatabase();
    const [categories, brands, attributes] = await Promise.all([
      Category.distinct('name', { type: 'category', active: true }),
      Category.distinct('name', { type: 'brand', active: true }),
      Category.distinct('name', { type: 'attribute', active: true }),
    ]);
    options = {
      categories: categories.sort(),
      brands: brands.sort(),
      attributes: attributes.sort(),
    };
    if (version && (await getProductCacheVersion()) === version) {
      try {
        await getAuthRedis().set(optionsKey, JSON.stringify(options), 'EX', PRODUCT_CACHE_TTL);
      } catch {
        console.error('Shop options cache write failed');
      }
    }
  }
  const selection = readShopFilters(segments, search, options);
  if (!selection) return null;
  const { filters, sort, collection } = selection;
  const requestedPage = typeof search.page === 'string' ? Number(search.page) : 1;
  const normalizedPage =
    Number.isSafeInteger(requestedPage) && requestedPage > 0 ? Math.min(requestedPage, 100000) : 1;
  const cacheKey =
    productCachePrefix +
    ':' +
    version +
    ':shop:' +
    JSON.stringify({ filters, sort, collection, page: normalizedPage, pageSize: 8 });
  if (version) {
    try {
      const cached = await getAuthRedis().get(cacheKey);
      if (cached) {
        const value = JSON.parse(cached) as ShopResult;
        if (Array.isArray(value?.products) && typeof value.total === 'number') return value;
      }
    } catch {
      console.error('Shop cache read failed; using database');
    }
  }
  await connectDatabase();
  const query: Record<string, unknown> = {
    publication: 'Published',
    price: { $lte: filters.maxPrice },
  };
  if (filters.category !== 'All') query.category = filters.category;
  if (filters.brand !== 'All') query.brand = filters.brand;
  if (filters.condition !== 'All') query.condition = filters.condition;
  if (filters.connector !== 'All')
    query.tags = new RegExp(filters.connector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  if (filters.deals) query.$expr = { $gt: ['$originalPrice', '$price'] };
  if (collection === 'new') query.newArrival = true;
  if (collection === 'best') query.bestSeller = true;
  if (collection === 'premium') query.premium = true;
  if (filters.query) {
    const text = new RegExp(filters.query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    query.$or = [{ name: text }, { brand: text }, { category: text }, { tags: text }];
  }
  let order: Record<string, 1 | -1> = { createdAt: -1, _id: -1 };
  if (sort === 'price-asc') order = { price: 1, _id: 1 };
  if (sort === 'price-desc') order = { price: -1, _id: 1 };
  if (sort === 'name') order = { name: 1, _id: 1 };
  if (sort === 'newest') order = { newArrival: -1, createdAt: -1, _id: -1 };
  const total = await Product.countDocuments(query);
  const pages = Math.max(1, Math.ceil(total / 8));
  const page =
    Number.isSafeInteger(requestedPage) && requestedPage > 0
      ? Math.min(requestedPage, pages, 100000)
      : 1;
  const products = await Product.find(query)
    .sort(order)
    .skip((page - 1) * 8)
    .limit(8)
    .lean();
  const result = { ...selection, products: products.map(publicProduct), total, page, options };
  if (version && (await getProductCacheVersion()) === version) {
    try {
      await getAuthRedis().set(cacheKey, JSON.stringify(result), 'EX', PRODUCT_CACHE_TTL);
    } catch {
      console.error('Shop cache write failed');
    }
  }
  return result;
}

export async function getPublicProduct(slug: string) {
  const detail = await getProductDetail(slug);
  return detail?.product ?? null;
}

export async function getProductDetail(slug: string) {
  const version = await getProductCacheVersion();
  const cacheKey = productCachePrefix + ':' + version + ':detail:' + encodeURIComponent(slug);
  let detail: DetailResult | null = null;
  if (version) {
    try {
      console.log('cache hit');
      const cached = await getAuthRedis().get(cacheKey);
      if (cached) {
        const value = JSON.parse(cached) as DetailResult;
        if (value?.product?.slug === slug && Array.isArray(value.product.images)) detail = value;
      }
    } catch {
      console.error('Product detail cache read failed; using database');
    }
  }
  if (!detail) {
    await connectDatabase();
    const product = await Product.findOne({ slug, publication: 'Published' }).lean();
    if (!product) return null;
    let partner = null;
    if (
      product.partnerEnabled &&
      product.partnerProduct &&
      product.bundleEligible &&
      product.stock > 0 &&
      !product._id.equals(product.partnerProduct)
    ) {
      partner = await Product.findOne({
        _id: product.partnerProduct,
        publication: 'Published',
        bundleEligible: true,
        stock: { $gt: 0 },
      }).lean();
    }
    detail = { product: publicProduct(product), partner: partner ? publicProduct(partner) : null };
    if (version && (await getProductCacheVersion()) === version) {
      try {
        await getAuthRedis().set(cacheKey, JSON.stringify(detail), 'EX', PRODUCT_CACHE_TTL);
      } catch {
        console.error('Product detail cache write failed');
      }
    }
  }
  const relatedProducts = await getRelatedProducts(detail.product, version);
  return { ...detail, relatedProducts };
}

export async function getRelatedProducts(product: PublicProduct, version: string | null) {
  const cacheKey =
    productCachePrefix + ':' + version + ':related:' + encodeURIComponent(product.slug);
  if (version) {
    try {
      const cached = await getAuthRedis().get(cacheKey);
      if (cached) {
        const value = JSON.parse(cached) as PublicProduct[];
        if (Array.isArray(value)) return value;
      }
    } catch {
      console.error('Related products cache read failed; using database');
    }
  }
  await connectDatabase();
  const relatedProducts: PublicProduct[] = [];
  const matches = [
    { brand: product.brand, category: product.category },
    { category: product.category, brand: { $ne: product.brand } },
    { brand: product.brand, category: { $ne: product.category } },
  ];
  for (const match of matches) {
    if (relatedProducts.length === 4) break;
    const related = await Product.find({
      slug: { $ne: product.slug },
      publication: 'Published',
      stock: { $gt: 0 },
      ...match,
    })
      .sort({ createdAt: -1, _id: -1 })
      .limit(4 - relatedProducts.length)
      .lean();
    relatedProducts.push(...related.map(publicProduct));
  }
  if (version && (await getProductCacheVersion()) === version) {
    try {
      await getAuthRedis().set(cacheKey, JSON.stringify(relatedProducts), 'EX', PRODUCT_CACHE_TTL);
    } catch {
      console.error('Related products cache write failed');
    }
  }
  return relatedProducts;
}
