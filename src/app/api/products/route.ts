import { NextResponse } from 'next/server';
import { getCachedShopProducts } from '@/backend/products';
import { clientIp, rateLimit } from '@/backend/utils/rateLimit';
import { sendError } from '@/backend/utils/response';
import { productFailure } from '@/backend/utils/productRequest';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(request: Request) {
  try {
    const limited = await rateLimit('products-read', clientIp(request), 120, 60);
    if (limited) return limited;
    const result = await getCachedShopProducts(
      [],
      Object.fromEntries(new URL(request.url).searchParams),
    );
    if (!result) return sendError(400, 'Unknown category or brand.');
    return NextResponse.json(
      { success: true, ...result },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    return productFailure(error);
  }
}
