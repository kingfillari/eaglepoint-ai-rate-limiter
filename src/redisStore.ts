import { Redis } from 'ioredis';
import { RateLimitStore } from './types';

export class RedisStore implements RateLimitStore {
  private client: Redis;

  constructor(redisClient?: Redis) {
    this.client = redisClient || new Redis(process.env.REDIS_URL || 'redis://localhost:6379');
  }

  async increment(key: string, windowMs: number): Promise<{ count: number; resetTime: Date }> {
    const now = Date.now();
    const windowKey = `rate_limit:${key}`;
    const resetTime = new Date(now + windowMs);

    // Use Redis transactions to ensure atomicity
    const multi = this.client.multi();
    
    // Remove expired entries (cleanup)
    multi.zremrangebyscore(windowKey, 0, now - windowMs);
    
    // Add current request
    multi.zadd(windowKey, now.toString(), now.toString());
    
    // Set expiration
    multi.expire(windowKey, Math.ceil(windowMs / 1000));
    
    // Get count
    multi.zcard(windowKey);
    
    const results = await multi.exec();
    const count = results?.[3]?.[1] as number || 0;

    return { count, resetTime };
  }

  async reset(key: string): Promise<void> {
    await this.client.del(`rate_limit:${key}`);
  }

  disconnect(): void {
    this.client.disconnect();
  }
}