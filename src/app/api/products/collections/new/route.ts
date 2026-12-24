import { NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import Product from '@/backend/models/Product';
import { connectDatabase } from '@/backend/config/database';
import { getAuthRedis, redisPrefix } from '@/backend/config/redis';
import { clientIp, rateLimit } from '@/backend/utils/rateLimit';
import { sendError } from '@/backend/utils/response';
import type { Product as PublicProduct } from '@/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const limited = await rateLimit('home-new-arrivals', clientIp(request), 300, 60);
    if (limited) return limited;

    const redis = getAuthRedis();
    const prefix = redisPrefix + ':products:cache:v1';
    const controlKey = prefix + ':control';
    let version: string | null = null;
    try {
      let control = await redis.hgetall(controlKey);
      if (!control.generation) {
        await redis.hsetnx(controlKey, 'generation', randomUUID());
        control = await redis.hgetall(controlKey);
      }
      if (control.generation && Object.keys(control).length === 1) version = control.generation;
    } catch {
      console.error('Homepage new-arrivals cache unavailable; using database');
    }
    const cacheKey = prefix + ':' + version + ':home:new';
    if (version) {
      try {
        const cached = await redis.get(cacheKey);
        if (cached) {
          const products = JSON.parse(cached) as PublicProduct[];
          if (Array.isArray(products) && products.length <= 4)
            return NextResponse.json(
              { success: true, products },
              { headers: { 'Cache-Control': 'no-store' } },
            );
        }
      } catch {
        console.error('Homepage new-arrivals cache read failed; using database');
      }
    }
    await connectDatabase();
    const query: Record<string, unknown> = {
      publication: 'Published',
      stock: { $gt: 0 },
      newArrival: true,
    };

    const rows = await Product.find(query).sort({ createdAt: -1, _id: -1 }).limit(4).lean();
    const products: PublicProduct[] = rows.map((product) => ({
      id: product.legacyId || product._id.toString(),
      name: product.name,
      shortName: product.shortName,
      slug: product.slug,
      brand: product.brand,
      category: product.category,
      description: product.description,
      price: product.price,
      originalPrice: product.originalPrice ?? undefined,
      images: [
        product.images[0]?.url || '',
        product.images[1]?.url || '',
        product.images[2]?.url || '',
        product.images[3]?.url || '',
        product.images[4]?.url || '',
      ],
      tags: product.tags,
      specs: product.specs instanceof Map ? Object.fromEntries(product.specs) : product.specs,
      condition: product.condition,
      stock: product.stock,
      bundleEligible: product.bundleEligible,
      newArrival: product.newArrival,
      bestSeller: product.bestSeller,
      premium: product.premium,
    }));
    if (version) {
      try {
        const current = await redis.hgetall(controlKey);
        if (current.generation === version && Object.keys(current).length === 1)
          await redis.set(cacheKey, JSON.stringify(products), 'EX', 3600);
      } catch {
        console.error('Homepage new-arrivals cache write failed');
      }
    }
    return NextResponse.json(
      { success: true, products },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    console.error('Homepage new-arrivals request failed', {
      type: error instanceof Error ? error.name : 'UnknownError',
    });
    return sendError(503, 'Products are temporarily unavailable. Please try again.');
  }
}
