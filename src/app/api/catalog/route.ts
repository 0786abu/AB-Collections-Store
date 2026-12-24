import { NextResponse } from 'next/server';
import Catalog from '@/backend/models/Catalog';
import { connectDatabase } from '@/backend/config/database';
import { getAuthRedis } from '@/backend/config/redis';
import { getProductCacheVersion, productCachePrefix } from '@/backend/utils/productCache';
import { catalogFailure } from '@/backend/utils/catalogRequest';
import { rateLimit, clientIp } from '@/backend/utils/rateLimit';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(request: Request) {
  try {
    const limited = await rateLimit('catalog-public', clientIp(request), 300, 60);
    if (limited) return limited;
    const generation = await getProductCacheVersion();
    const key = productCachePrefix + ':' + generation + ':catalog:public';
    if (generation) {
      try {
        const cached = await getAuthRedis().get(key);
        if (cached) {
          const data = JSON.parse(cached);
          if (
            Array.isArray(data.categories) &&
            Array.isArray(data.brands) &&
            Array.isArray(data.attributes)
          )
            return NextResponse.json(
              { success: true, ...data },
              { headers: { 'Cache-Control': 'no-store' } },
            );
        }
      } catch {
        console.error('Public catalog cache read failed; using database');
      }
    }
    await connectDatabase();
    const items = await Catalog.find({ active: true })
      .select('name type slug image.url')
      .sort({ name: 1 })
      .limit(1500)
      .lean();
    const data = {
      categories: items
        .filter((item) => item.type === 'category')
        .map((item) => ({ name: item.name, slug: item.slug, image: item.image?.url || '' })),
      brands: items
        .filter((item) => item.type === 'brand')
        .map((item) => ({ name: item.name, slug: item.slug })),
      attributes: items
        .filter((item) => item.type === 'attribute')
        .map((item) => ({ name: item.name, slug: item.slug })),
    };
    if (generation && (await getProductCacheVersion()) === generation) {
      try {
        await getAuthRedis().set(key, JSON.stringify(data), 'EX', 3600);
      } catch {
        console.error('Public catalog cache write failed');
      }
    }
    return NextResponse.json(
      { success: true, ...data },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    return catalogFailure(error);
  }
}
