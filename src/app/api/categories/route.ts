import { NextResponse } from 'next/server';
import Category from '@/backend/models/Category';
import { connectDatabase } from '@/backend/config/database';
import { getAuthRedis } from '@/backend/config/redis';
import { getProductCacheVersion, productCachePrefix } from '@/backend/utils/productCache';
import { categoryFailure } from '@/backend/utils/categoryRequest';
import { rateLimit, clientIp } from '@/backend/utils/rateLimit';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(request: Request) {
  try {
    const limited = await rateLimit('categories-public', clientIp(request), 300, 60);
    if (limited) return limited;
    const generation = await getProductCacheVersion();
    const key = productCachePrefix + ':' + generation + ':categories';
    if (generation) {
      try {
        const cached = await getAuthRedis().get(key);
        if (cached) {
          const categories: unknown = JSON.parse(cached);
          if (Array.isArray(categories))
            return NextResponse.json(
              { success: true, categories },
              { headers: { 'Cache-Control': 'no-store' } },
            );
        }
      } catch {
        console.error('Category cache read failed; using database');
      }
    }
    await connectDatabase();
    const rows = await Category.find({ type: 'category' })
      .select('name slug image.url')
      .sort({ name: 1 })
      .limit(500)
      .lean();
    const categories = rows.map((category) => ({
      name: category.name,
      slug: category.slug,
      image: category.image?.url || '',
    }));
    if (generation && (await getProductCacheVersion()) === generation) {
      try {
        await getAuthRedis().set(key, JSON.stringify(categories), 'EX', 3600);
      } catch {
        console.error('Category cache write failed');
      }
    }
    return NextResponse.json(
      { success: true, categories },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    return categoryFailure(error);
  }
}
