/**
 * Redis connection
 * Like data-source.ts is for MySQL, this is for Redis.
 */

import IORedis from 'ioredis';
import dotenv from 'dotenv';

dotenv.config();

const RedisConstructor = (IORedis as any).default || IORedis;

export const redis = new RedisConstructor({
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  maxRetriesPerRequest: 3,
  lazyConnect: true,
}) as InstanceType<typeof IORedis.Redis>;

redis.on('error', (err: Error) => {
  console.error('Redis connection error:', err);
});

redis.on('connect', () => {
  console.log('Redis connected');
});
