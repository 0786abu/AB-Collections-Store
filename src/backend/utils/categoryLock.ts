import { randomUUID } from 'node:crypto';
import { getAuthRedis, redisPrefix } from '../config/redis';
const key = redisPrefix + ':catalog:category-write-lock';
export async function lockCategoryWrite() {
  const token = randomUUID();
  return (await getAuthRedis().set(key, token, 'EX', 120, 'NX')) === 'OK' ? token : null;
}
export async function unlockCategoryWrite(token: string) {
  try {
    await getAuthRedis().eval(
      "if redis.call('GET', KEYS[1]) == ARGV[1] then return redis.call('DEL', KEYS[1]) else return 0 end",
      1,
      key,
      token,
    );
  } catch {
    console.error('Category write lock will expire automatically');
  }
}
