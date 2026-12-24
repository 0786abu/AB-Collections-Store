import Redis from 'ioredis';

const connections = globalThis as typeof globalThis & { authRedis?: Redis; authRedisUrl?: string };

export function getAuthRedis() {
  const url = process.env.REDIS_AUTH_URL;
  if (!url) throw new Error('REDIS_AUTH_URL is required');

  if (connections.authRedis && connections.authRedisUrl !== url) {
    connections.authRedis.disconnect();
    connections.authRedis = undefined;
  }
  if (!connections.authRedis) {
    connections.authRedis = new Redis(url, {
      maxRetriesPerRequest: 1,
      connectTimeout: 3000,
      commandTimeout: 3000,
    });
    connections.authRedis.on('error', () => {
      console.error('Authentication Redis connection unavailable');
    });
    connections.authRedisUrl = url;
  }

  return connections.authRedis;
}

export function getQueueConnection() {
  if (!process.env.REDIS_QUEUE_URL) throw new Error('REDIS_QUEUE_URL is required');
  const url = new URL(process.env.REDIS_QUEUE_URL);
  if (!['redis:', 'rediss:'].includes(url.protocol)) throw new Error('Invalid Redis protocol');

  return {
    host: url.hostname,
    port: Number(url.port || 6379),
    username: url.username ? decodeURIComponent(url.username) : undefined,
    password: url.password ? decodeURIComponent(url.password) : undefined,
    db: Number(url.pathname.slice(1) || 0),
    tls: url.protocol === 'rediss:' ? {} : undefined,
    connectTimeout: 3000,
  };
}

export const redisPrefix = `ab:${process.env.APP_ENV || 'development'}`;
