import { randomUUID } from 'node:crypto';
import { getAuthRedis, redisPrefix } from '../config/redis';

export const PRODUCT_CACHE_TTL = 3600;
export const productCachePrefix = `${redisPrefix}:products:cache:v1`;
const controlKey = `${productCachePrefix}:control`;

export async function getProductCacheVersion() {
  try {
    const redis = getAuthRedis();
    let control = await redis.hgetall(controlKey);
    if (!control.generation) {
      await redis.hsetnx(controlKey, 'generation', randomUUID());
      control = await redis.hgetall(controlKey);
    }
    if (!control.generation || Object.keys(control).length !== 1) return null;
    return control.generation;
  } catch {
    console.error('Product cache unavailable; using database');
    return null;
  }
}

export async function beginProductWrite() {
  const token = `write:${randomUUID()}`;
  const results = await getAuthRedis()
    .multi()
    .hsetnx(controlKey, 'generation', randomUUID())
    .hset(controlKey, token, String(Date.now()))
    .exec();
  if (!results || results.some(([error]) => error))
    throw new Error('Product cache write guard unavailable');
  return token;
}

export async function finishProductWrite(token: string) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const result = await getAuthRedis().eval(
        "redis.call('HSET', KEYS[1], 'generation', ARGV[1]); redis.call('HDEL', KEYS[1], ARGV[2]); return 1",
        1,
        controlKey,
        randomUUID(),
        token,
      );
      if (result === 1) return;
    } catch {}
  }
  console.error('Product cache remains bypassed: unfinished write guard', { token });
}
