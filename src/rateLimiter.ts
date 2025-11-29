import { RateLimitConfig, RateLimitResult, RateLimitStore } from './types';
import { MemoryStore } from './memoryStore';

export class RateLimiter {
  private store: RateLimitStore;
  private config: RateLimitConfig;

  constructor(config: RateLimitConfig, store?: RateLimitStore) {
    this.config = config;
    this.store = store || new MemoryStore();
  }

  async check(userId: string): Promise<RateLimitResult> {
    const { count, resetTime } = await this.store.increment(
      userId, 
      this.config.windowMs
    );

    const remaining = Math.max(0, this.config.maxRequests - count);
    const allowed = count <= this.config.maxRequests;

    const result: RateLimitResult = {
      allowed,
      remaining,
      resetTime
    };

    if (!allowed) {
      const retryAfter = Math.ceil((resetTime.getTime() - Date.now()) / 1000);
      result.retryAfter = retryAfter;
    }

    return result;
  }

  async reset(userId: string): Promise<void> {
    await this.store.reset(userId);
  }

  // For testing and cleanup
  destroy(): void {
    if ('destroy' in this.store) {
      (this.store as any).destroy();
    }
    if ('disconnect' in this.store) {
      (this.store as any).disconnect();
    }
  }
}