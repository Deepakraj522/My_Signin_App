/**
 * Test Redis connection
 * Exports as "redis" so route/middleware files work unchanged via Jest moduleNameMapper
 */

import IORedis from 'ioredis';

const RedisConstructor = (IORedis as any).default || IORedis;

export const redis = new RedisConstructor({
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  lazyConnect: false,
}) as InstanceType<typeof IORedis.Redis>;
