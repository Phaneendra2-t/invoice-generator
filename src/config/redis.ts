import Redis from 'ioredis';
import { logger } from '../utils/logger';

let redisClient: Redis;

export const connectRedis = async (): Promise<Redis> => {
  try {
    redisClient = new Redis({
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379'),
      password: process.env.REDIS_PASSWORD || undefined,
      retryStrategy: (times) => {
        const delay = Math.min(times * 50, 2000);
        return delay;
      },
      maxRetriesPerRequest: 3,
    });

    redisClient.on('connect', () => {
      logger.info('Redis client connected');
    });

    redisClient.on('error', (error) => {
      logger.error('Redis connection error:', error);
    });

    redisClient.on('reconnecting', () => {
      logger.warn('Redis client reconnecting...');
    });

    return redisClient;
  } catch (error) {
    logger.error('Failed to connect to Redis:', error);
    throw error;
  }
};

export const getRedisClient = (): Redis => {
  if (!redisClient) {
    throw new Error('Redis client not initialized. Call connectRedis() first.');
  }
  return redisClient;
};

export const disconnectRedis = async (): Promise<void> => {
  if (redisClient) {
    await redisClient.quit();
    logger.info('Redis connection closed');
  }
};

// Cache utility functions
export const cacheGet = async (key: string): Promise<string | null> => {
  return await redisClient.get(key);
};

export const cacheSet = async (key: string, value: string, expirySeconds?: number): Promise<void> => {
  if (expirySeconds) {
    await redisClient.setex(key, expirySeconds, value);
  } else {
    await redisClient.set(key, value);
  }
};

export const cacheDelete = async (key: string): Promise<void> => {
  await redisClient.del(key);
};

export const cacheExists = async (key: string): Promise<boolean> => {
  const result = await redisClient.exists(key);
  return result === 1;
};
