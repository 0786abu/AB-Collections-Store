import { NextResponse } from 'next/server';
import { getProductDetail } from '@/backend/products';
import { productFailure } from '@/backend/utils/productRequest';
import { sendError } from '@/backend/utils/response';
import { clientIp, rateLimit } from '@/backend/utils/rateLimit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const limited = await rateLimit('products-read', clientIp(request), 120, 60);
    if (limited) return limited;
    const { slug } = await params;
    if (!slug || slug.length > 200) return sendError(400, 'Invalid product slug.');
    const detail = await getProductDetail(slug);
    if (!detail) return sendError(404, 'Product not found.');
    return NextResponse.json(
      { success: true, ...detail },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    return productFailure(error);
  }
}
