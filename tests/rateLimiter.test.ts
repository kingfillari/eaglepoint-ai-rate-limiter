import { RateLimiter, MemoryStore } from '../src';

describe('RateLimiter', () => {
  let rateLimiter: RateLimiter;

  beforeEach(() => {
    rateLimiter = new RateLimiter({
      windowMs: 60000, // 60 seconds
      maxRequests: 5
    });
  });

  afterEach(() => {
    rateLimiter.destroy();
  });

  it('should allow requests under limit', async () => {
    const userId = 'test-user-1';
    
    for (let i = 0; i < 5; i++) {
      const result = await rateLimiter.check(userId);
      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(5 - (i + 1));
    }
  });

  it('should block requests over limit', async () => {
    const userId = 'test-user-2';
    
    // Use up all requests
    for (let i = 0; i < 5; i++) {
      await rateLimiter.check(userId);
    }

    // 6th request should be blocked
    const result = await rateLimiter.check(userId);
    expect(result.allowed).toBe(false);
    expect(result.remaining).toBe(0);
    expect(result.retryAfter).toBeDefined();
    expect(result.retryAfter).toBeGreaterThan(0);
  });

  it('should reset after time window', async () => {
    const userId = 'test-user-3';
    const store = new MemoryStore();
    const shortWindowLimiter = new RateLimiter({
      windowMs: 100, // Very short window for testing
      maxRequests: 2
    }, store);

    // Use up requests
    await shortWindowLimiter.check(userId);
    await shortWindowLimiter.check(userId);
    
    const blockedResult = await shortWindowLimiter.check(userId);
    expect(blockedResult.allowed).toBe(false);

    // Wait for window to reset
    await new Promise(resolve => setTimeout(resolve, 150));

    const resetResult = await shortWindowLimiter.check(userId);
    expect(resetResult.allowed).toBe(true);
    expect(resetResult.remaining).toBe(1);

    shortWindowLimiter.destroy();
  });

  it('should handle multiple users independently', async () => {
    const user1 = 'user-a';
    const user2 = 'user-b';

    // User 1 uses all requests
    for (let i = 0; i < 5; i++) {
      await rateLimiter.check(user1);
    }

    // User 2 should still have all requests available
    const user2Result = await rateLimiter.check(user2);
    expect(user2Result.allowed).toBe(true);
    expect(user2Result.remaining).toBe(4);

    // User 1 should be blocked
    const user1Result = await rateLimiter.check(user1);
    expect(user1Result.allowed).toBe(false);
  });

  it('should provide correct remaining count', async () => {
    const userId = 'test-user-4';
    
    const result1 = await rateLimiter.check(userId);
    expect(result1.remaining).toBe(4);
    
    const result2 = await rateLimiter.check(userId);
    expect(result2.remaining).toBe(3);
    
    const result3 = await rateLimiter.check(userId);
    expect(result3.remaining).toBe(2);
  });

  it('should reset user counter when reset is called', async () => {
    const userId = 'test-user-5';
    
    // Use some requests
    await rateLimiter.check(userId);
    await rateLimiter.check(userId);
    
    const beforeReset = await rateLimiter.check(userId);
    expect(beforeReset.remaining).toBe(2);
    
    // Reset the user
    await rateLimiter.reset(userId);
    
    const afterReset = await rateLimiter.check(userId);
    expect(afterReset.remaining).toBe(4); // Back to (max - 1)
  });
});