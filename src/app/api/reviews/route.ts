import { NextResponse } from 'next/server';
import { isValidObjectId } from 'mongoose';
import { z } from 'zod';
import Review from '@/backend/models/Review';
import Product from '@/backend/models/Product';
import Order from '@/backend/models/Order';
import User from '@/backend/models/User';
import { connectDatabase } from '@/backend/config/database';
import { isAuthenticated } from '@/backend/utils/auth';
import { readAuthBody } from '@/backend/utils/request';
import { rateLimit } from '@/backend/utils/rateLimit';
import { sendError } from '@/backend/utils/response';

export const runtime = 'nodejs';
export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const id = params.get('product') || '';
    const page = Number(params.get('page') || 1);
    if (
      !/^[a-zA-Z0-9_-]{1,100}$/.test(id) ||
      !Number.isSafeInteger(page) ||
      page < 1 ||
      page > 10000
    )
      return sendError(400, 'Invalid product or page.');
    await connectDatabase();
    const product = await Product.findOne(
      isValidObjectId(id)
        ? { _id: id, publication: 'Published' }
        : { legacyId: id, publication: 'Published' },
    )
      .select('_id')
      .lean();
    if (!product) return sendError(404, 'Product not found.');
    const [rows, summary] = await Promise.all([
      Review.find({ product: product._id })
        .select('name rating title message createdAt')
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * 6)
        .limit(6)
        .lean(),
      Review.aggregate<{ _id: number; count: number }>([
        { $match: { product: product._id } },
        { $group: { _id: '$rating', count: { $sum: 1 } } },
      ]),
    ]);
    const total = summary.reduce((sum, row) => sum + row.count, 0);
    const stars = [1, 2, 3, 4, 5].map(
      (rating) => summary.find((row) => row._id === rating)?.count || 0,
    );
    const average = total ? summary.reduce((sum, row) => sum + row._id * row.count, 0) / total : 0;
    return NextResponse.json(
      {
        success: true,
        reviews: rows.map((row) => ({
          id: row._id.toString(),
          name: row.name,
          rating: row.rating,
          title: row.title,
          message: row.message,
          date: row.createdAt.toISOString(),
        })),
        total,
        average,
        stars,
        page,
        pages: Math.max(1, Math.ceil(total / 6)),
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch {
    return sendError(503, 'Reviews could not be loaded. Please try again.');
  }
}

export async function POST(request: Request) {
  try {
    const actor = await isAuthenticated();
    if (!actor) return sendError(401, 'Please sign in to review your purchase.');
    const body = await readAuthBody(request);
    if (body.response) return body.response;
    const parsed = z
      .object({
        productId: z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/),
        rating: z.number().int().min(1).max(5),
        title: z.string().trim().min(1).max(80),
        message: z.string().trim().min(10).max(1000),
      })
      .strict()
      .safeParse(body.data);
    if (!parsed.success)
      return sendError(400, 'Enter a rating, title and a review of 10–1,000 characters.');
    const limited = await rateLimit('review-create', actor.userId, 10, 3600);
    if (limited) return limited;
    const { productId, rating, title, message } = parsed.data;
    const product = await Product.findOne(
      isValidObjectId(productId)
        ? { _id: productId, publication: 'Published' }
        : { legacyId: productId, publication: 'Published' },
    )
      .select('_id')
      .lean();
    if (!product) return sendError(404, 'Product not found.');
    const order = await Order.findOne({
      user: actor.userId,
      phase: 'confirmed',
      status: { $ne: 'Cancelled' },
      'items.products.product': product._id,
    })
      .select('_id')
      .lean();
    if (!order)
      return sendError(403, 'You can review this product after placing a confirmed order for it.');
    const user = await User.findById(actor.userId).select('name').lean();
    if (!user) return sendError(401, 'Please sign in again.');
    await Review.init();
    const review = await Review.create({
      product: product._id,
      user: actor.userId,
      order: order._id,
      name: user.name,
      rating,
      title,
      message,
    });
    return NextResponse.json(
      {
        success: true,
        message: 'Your review has been added.',
        review: {
          id: review._id.toString(),
          name: review.name,
          rating: review.rating,
          title: review.title,
          message: review.message,
          date: review.createdAt.toISOString(),
        },
      },
      { status: 201, headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 11000)
      return sendError(409, 'You have already reviewed this product.');
    return sendError(503, 'Your review could not be saved. Please try again.');
  }
}
