import { createHash } from 'node:crypto';
import { isIP } from 'node:net';
import { getAuthRedis, redisPrefix } from '../config/redis';
import { sendError } from './response';

export function clientIp(request: Request) {
  if (process.env.TRUST_PROXY !== 'true') return 'untrusted-client';
  const ip = request.headers.get('x-real-ip') || '';
  return isIP(ip) ? ip : 'unknown-client';
}

export async function rateLimit(scope: string, identity: string, maximum: number, seconds: number) {
  const identityHash = createHash('sha256').update(identity).digest('hex');
  const key = `${redisPrefix}:limit:${scope}:${identityHash}`;
  const results: unknown = await getAuthRedis().eval(
    `
    local count = redis.call('INCR', KEYS[1])
    local ttl = redis.call('TTL', KEYS[1])
    if ttl < 0 then
      redis.call('EXPIRE', KEYS[1], ARGV[1])
      ttl = tonumber(ARGV[1])
    end
    return {count, ttl}
  `,
    1,
    key,
    seconds,
  );
  if (!Array.isArray(results)) throw new Error('Rate limiter unavailable');
  const [count, ttl] = results;
  if (typeof count !== 'number' || typeof ttl !== 'number')
    throw new Error('Invalid rate-limit response');
  if (count <= maximum) return null;
  const response = sendError(429, 'Too many attempts. Please try again later.');
  response.headers.set('Retry-After', String(Math.max(ttl, 1)));
  return response;
}
