// examples/basic-usage.ts
import { RateLimiter } from '../src';

async function demonstrateBasicUsage() {
  console.log('Testing rate limiter...');
  
  // Create rate limiter: 5 requests per 60 seconds
  const rateLimiter = new RateLimiter({
    windowMs: 60000, // 60 seconds
    maxRequests: 5
  });

  const userId = 'user-123';

  console.log('Testing rate limiter with user:', userId);
  console.log('Limit: 5 requests per 60 seconds\n');
  
  // Simulate 7 requests to see when it gets blocked
  for (let i = 1; i <= 7; i++) {
    const result = await rateLimiter.check(userId);
    
    console.log(`Request ${i}:`, {
      allowed: result.allowed,
      remaining: result.remaining
    });

    if (!result.allowed) {
      console.log('⛔ RATE LIMIT EXCEEDED! Try again in', result.retryAfter, 'seconds');
    } else {
      console.log('✅ Request allowed');
    }

    // Small delay between requests to see them sequentially
    await new Promise(resolve => setTimeout(resolve, 500));
  }

  console.log('\n🎯 Test completed!');
  console.log('Summary: First 5 requests allowed, last 2 blocked due to rate limiting');
  rateLimiter.destroy();
}

demonstrateBasicUsage().catch(console.error);