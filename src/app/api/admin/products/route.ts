import { NextResponse } from 'next/server';
import Product from '@/backend/models/Product';
import { isAuthenticated } from '@/backend/utils/auth';
import { rateLimit } from '@/backend/utils/rateLimit';
import { sendError } from '@/backend/utils/response';
import { productFailure } from '@/backend/utils/productRequest';
import { adminProduct } from '@/backend/products';
import { saveProduct } from '@/backend/utils/saveProduct';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  try {
    const actor = await isAuthenticated();
    if (!actor) return sendError(401, 'Please sign in.');
    if (actor.role !== 'admin') return sendError(403, 'Admin access is required.');
    const limited = await rateLimit('admin-products-read', actor.userId, 120, 60);
    if (limited) return limited;
    const requested = Number(new URL(request.url).searchParams.get('page') || 1);
    if (!Number.isSafeInteger(requested) || requested < 1 || requested > 100)
      return sendError(400, 'Invalid page.');
    const [products, total] = await Promise.all([
      Product.find()
        .sort({ createdAt: -1, _id: -1 })
        .skip((requested - 1) * 100)
        .limit(100)
        .lean(),
      Product.countDocuments(),
    ]);
    return NextResponse.json(
      {
        success: true,
        products: products.map(adminProduct),
        pages: Math.min(100, Math.ceil(total / 100)),
      },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch (error) {
    return productFailure(error);
  }
}

export async function POST(request: Request) {
  try {
    const actor = await isAuthenticated();
    if (!actor) return sendError(401, 'Please sign in.');
    if (actor.role !== 'admin') return sendError(403, 'Admin access is required.');
    const limited = await rateLimit('admin-products-write', actor.userId, 60, 900);
    if (limited) return limited;
    await Product.init();
    return await saveProduct(request);
  } catch (error) {
    return productFailure(error);
  }
}
