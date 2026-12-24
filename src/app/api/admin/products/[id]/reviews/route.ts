import { NextResponse } from 'next/server';
import { isValidObjectId } from 'mongoose';
import Review from '@/backend/models/Review';
import Product from '@/backend/models/Product';
import { connectDatabase } from '@/backend/config/database';
import { isAuthenticated } from '@/backend/utils/auth';
import { sendError } from '@/backend/utils/response';

export const runtime = 'nodejs';
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const actor = await isAuthenticated();
    if (!actor) return sendError(401, 'Please sign in.');
    if (actor.role !== 'admin') return sendError(403, 'Admin access required.');
    const params = new URL(request.url).searchParams;
    const { id } = await context.params;
    const page = Number(params.get('page') || 1);
    if (!isValidObjectId(id) || !Number.isSafeInteger(page) || page < 1 || page > 10000)
      return sendError(400, 'Invalid product or page.');
    await connectDatabase();
    const product = await Product.findOne({ _id: id }).select('_id').lean();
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
