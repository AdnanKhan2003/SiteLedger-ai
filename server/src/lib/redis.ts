import Redis from 'ioredis';
import { REDIS_URL, NODE_ENV } from '../constants/env';
import logger from './logger';

const REDIS_CONNECT_TIMEOUT_MS = 5000;

let redis: Redis | null = null;
let isRedisConnected = false;

try {
    if (REDIS_URL && (REDIS_URL !== 'redis://localhost:6379' || NODE_ENV === 'development')) {
        redis = new Redis(REDIS_URL, {
            maxRetriesPerRequest: 1,
            enableReadyCheck: false,
            connectTimeout: REDIS_CONNECT_TIMEOUT_MS,
            retryStrategy: (times) => {
                if (times > 3) return null;
                return Math.min(times * 50, 2000);
            }
        });

        redis.on('connect', () => {
            isRedisConnected = true;
            logger.info('Redis connected successfully');
        });

        redis.on('error', (err) => {
            isRedisConnected = false;
            logger.error(`Redis connection error (Caching disabled): ${err.message}`);
        });
    } else {
    logger.warn('Redis URL not provided or in production without external Redis. Caching disabled.');
    }
} catch (err) {
    logger.error('Failed to initialize Redis:', err);
}

export const clearAnalyticsCache = async () => {
  if (!redis || !isRedisConnected) return;
  try {
    await redis.del(
      "dashboard:stats",
      "analytics:profitability",
      "analytics:costs:month",
      "analytics:costs:alltime"
    );
  } catch (err) {
    logger.error('Redis Cache Invalidation Error:', err);
  }
};

export const cached = async <T>(key: string, ttlSeconds: number, compute: () => Promise<T>): Promise<T> => {
  const client = redis && isRedisConnected ? redis : null;
  try {
    const hit = client ? await client.get(key) : null;
    if (hit) return JSON.parse(hit) as T;
  } catch (err) {
    logger.error('Redis read failed', { key, error: String(err) });
  }

  const value = await compute();
  if (client) {
    await client.setex(key, ttlSeconds, JSON.stringify(value)).catch((err) =>
      logger.error('Redis write failed', { key, error: String(err) })
    );
  }
  return value;
};

export { isRedisConnected };
export default redis;
