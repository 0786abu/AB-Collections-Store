import { NextResponse } from 'next/server';
import { Types, isValidObjectId } from 'mongoose';
import { z } from 'zod';
import Wishlist from '@/backend/models/Wishlist';
import Product, { type ProductRecord } from '@/backend/models/Product';
import { isAuthenticated } from '@/backend/utils/auth';
import { readAuthBody } from '@/backend/utils/request';
import { sendError } from '@/backend/utils/response';

export const runtime = 'nodejs';
type SavedProduct = ProductRecord & { _id: Types.ObjectId };
export async function GET(request: Request) {
  try {
    const actor = await isAuthenticated();
    if (!actor) return sendError(401, 'Please sign in to view your wishlist.');
    const params = new URL(request.url).searchParams;
    const page = Number(params.get('page') || 1);
    const category = params.get('category') || 'all';
    const sort = params.get('sort') || 'recent';
    if (
      !Number.isSafeInteger(page) ||
      page < 1 ||
      page > 10000 ||
      !['all', 'charging', 'protection', 'power-banks'].includes(category) ||
      !['recent', 'price'].includes(sort) ||
      (params.has('idsOnly') && params.get('idsOnly') !== '1')
    )
      return sendError(400, 'Invalid wishlist page or filters.');
    const saved = await Wishlist.find({ user: actor.userId })
      .select('product')
      .populate<{ product: { _id: Types.ObjectId; legacyId?: string } | null }>({
        path: 'product',
        select: 'legacyId',
        match: { publication: 'Published' },
      })
      .lean();
    const ids = saved.flatMap((item) =>
      item.product ? [item.product.legacyId || item.product._id.toString()] : [],
    );
    if (params.get('idsOnly') === '1')
      return NextResponse.json(
        { success: true, ids, totalSaved: ids.length },
        { headers: { 'Cache-Control': 'private, no-store' } },
      );
    const filter: Record<string, unknown> = { 'catalog.publication': 'Published' };
    if (category === 'charging') filter['catalog.category'] = { $in: ['Chargers', 'Cables'] };
    if (category === 'protection')
      filter['catalog.category'] = { $in: ['Cases', 'Screen protection'] };
    if (category === 'power-banks') filter['catalog.category'] = 'Power banks';
    const order: Record<string, 1 | -1> =
      sort === 'price'
        ? { 'catalog.price': 1, createdAt: -1, _id: -1 }
        : { createdAt: -1, _id: -1 };
    const result = await Wishlist.aggregate<{
      items: { _id: Types.ObjectId }[];
      summary: { total: number }[];
    }>([
      { $match: { user: new Types.ObjectId(actor.userId) } },
      {
        $lookup: {
          from: Product.collection.name,
          localField: 'product',
          foreignField: '_id',
          as: 'catalog',
          pipeline: [{ $project: { publication: 1, category: 1, price: 1 } }],
        },
      },
      { $unwind: '$catalog' },
      { $match: filter },
      { $sort: order },
      {
        $facet: {
          items: [{ $skip: (page - 1) * 12 }, { $limit: 12 }, { $project: { _id: 1 } }],
          summary: [{ $count: 'total' }],
        },
      },
    ]);
    const selected = result[0]?.items || [];
    const rows = await Wishlist.find({
      user: actor.userId,
      _id: { $in: selected.map((item) => item._id) },
    })
      .select('product')
      .populate<{ product: SavedProduct | null }>({
        path: 'product',
        match: { publication: 'Published' },
        select:
          'legacyId name shortName slug brand category price originalPrice images stock condition tags specs bundleEligible newArrival bestSeller premium',
      })
      .lean();
    const products = selected.flatMap((item) => {
      const product = rows.find((row) => row._id.equals(item._id))?.product;
      if (!product) return [];
      const images = product.images.map((image) => image.url);
      return [
        {
          id: product.legacyId || product._id.toString(),
          name: product.name,
          shortName: product.shortName,
          slug: product.slug,
          brand: product.brand,
          category: product.category,
          price: product.price,
          originalPrice: product.originalPrice,
          images: [
            images[0] || '',
            images[1] || '',
            images[2] || '',
            images[3] || '',
            images[4] || '',
          ],
          stock: product.stock,
          condition: product.condition,
          tags: product.tags,
          specs: product.specs instanceof Map ? Object.fromEntries(product.specs) : product.specs,
          bundleEligible: product.bundleEligible,
          newArrival: product.newArrival,
          bestSeller: product.bestSeller,
          premium: product.premium,
        },
      ];
    });
    const total = result[0]?.summary[0]?.total || 0;
    return NextResponse.json(
      {
        success: true,
        products,
        ids,
        total,
        totalSaved: ids.length,
        page,
        pages: Math.max(1, Math.ceil(total / 12)),
      },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch {
    return sendError(503, 'Your wishlist could not be loaded. Please try again.');
  }
}

export async function POST(request: Request) {
  try {
    const actor = await isAuthenticated();
    if (!actor) return sendError(401, 'Please sign in to save products to your wishlist.');
    const body = await readAuthBody(request);
    if (body.response) return body.response;
    const parsed = z
      .object({ productId: z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/) })
      .strict()
      .safeParse(body.data);
    if (!parsed.success) return sendError(400, 'A valid product ID is required.');
    const id = parsed.data.productId;
    const product = await Product.findOne(
      isValidObjectId(id)
        ? { _id: id, publication: 'Published' }
        : { legacyId: id, publication: 'Published' },
    )
      .select(
        'legacyId name shortName slug brand category price originalPrice images stock condition tags specs bundleEligible newArrival bestSeller premium',
      )
      .lean();
    if (!product) return sendError(404, 'Product not found.');
    await Wishlist.init();
    let created = false;
    if (!(await Wishlist.exists({ user: actor.userId, product: product._id }))) {
      try {
        await Wishlist.create({ user: actor.userId, product: product._id });
        created = true;
      } catch (error) {
        if (!error || typeof error !== 'object' || !('code' in error) || error.code !== 11000)
          throw error;
      }
    }
    const images = product.images.map((image) => image.url);
    return NextResponse.json(
      {
        success: true,
        product: {
          id: product.legacyId || product._id.toString(),
          name: product.name,
          shortName: product.shortName,
          slug: product.slug,
          brand: product.brand,
          category: product.category,
          price: product.price,
          originalPrice: product.originalPrice,
          images: [
            images[0] || '',
            images[1] || '',
            images[2] || '',
            images[3] || '',
            images[4] || '',
          ],
          stock: product.stock,
          condition: product.condition,
          tags: product.tags,
          specs: product.specs instanceof Map ? Object.fromEntries(product.specs) : product.specs,
          bundleEligible: product.bundleEligible,
          newArrival: product.newArrival,
          bestSeller: product.bestSeller,
          premium: product.premium,
        },
      },
      { status: created ? 201 : 200, headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch {
    return sendError(503, 'This product could not be saved. Please try again.');
  }
}

export async function DELETE(request: Request) {
  try {
    const actor = await isAuthenticated();
    if (!actor) return sendError(401, 'Please sign in to manage your wishlist.');
    const body = await readAuthBody(request);
    if (body.response) return body.response;
    const parsed = z
      .object({ productId: z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/) })
      .strict()
      .safeParse(body.data);
    if (!parsed.success) return sendError(400, 'A valid product ID is required.');
    const id = parsed.data.productId;
    const product = await Product.findOne(isValidObjectId(id) ? { _id: id } : { legacyId: id })
      .select('legacyId')
      .lean();
    if (product || isValidObjectId(id))
      await Wishlist.deleteOne({ user: actor.userId, product: product?._id || id });
    return NextResponse.json(
      { success: true, productId: product?.legacyId || product?._id.toString() || id },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch {
    return sendError(503, 'This product could not be removed. Please try again.');
  }
}
