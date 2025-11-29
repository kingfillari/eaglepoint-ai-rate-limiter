// This would be in: pages/api/rate-limited.ts (for Next.js)
// Since we're in examples, we'll create a standalone version

import { RateLimiter } from '../src';

// Global rate limiter instance (reuses across requests)
const rateLimiter = new RateLimiter({
  windowMs: 60000, // 60 seconds
  maxRequests: 5
});

// Simulating Next.js API route handler
async function handleRequest(req: any, res: any) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Get user identifier (in real app, use authentication)
  const userId = (req.headers['user-id'] as string) || 
                 (req.headers['x-forwarded-for'] as string) || 
                 'anonymous';

  try {
    const rateLimitResult = await rateLimiter.check(userId);

    // Set rate limit headers
    res.setHeader('X-RateLimit-Limit', '5');
    res.setHeader('X-RateLimit-Remaining', rateLimitResult.remaining.toString());
    res.setHeader('X-RateLimit-Reset', Math.ceil(rateLimitResult.resetTime.getTime() / 1000).toString());

    if (!rateLimitResult.allowed) {
      res.setHeader('Retry-After', rateLimitResult.retryAfter?.toString() || '60');
      return res.status(429).json({
        error: 'Too Many Requests',
        message: `Rate limit exceeded. Try again in ${rateLimitResult.retryAfter} seconds.`,
        retryAfter: rateLimitResult.retryAfter
      });
    }

    // Process the actual request
    res.status(200).json({
      message: 'Success!',
      userId,
      remainingRequests: rateLimitResult.remaining,
      resetTime: rateLimitResult.resetTime.toISOString(),
      data: { 
        feature: 'rate-limited-api',
        accessedAt: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('Rate limit error:', error);
    // On error, allow the request (fail open)
    res.status(200).json({
      message: 'Success (rate limit not enforced due to error)',
      userId,
      data: { 
        feature: 'rate-limited-api',
        accessedAt: new Date().toISOString()
      }
    });
  }
}

// Test the Next.js example
async function testNextJsExample() {
  console.log('Testing Next.js API route simulation...');
  
  // Simulate multiple requests
  for (let i = 1; i <= 7; i++) {
    console.log(`\n--- Request ${i} ---`);
    
    // Create mock request and response objects
    const mockReq = {
      method: 'GET',
      headers: {
        'user-id': 'nextjs-user'
      }
    };

    const mockRes = {
      statusCode: 200,
      headers: {},
      body: '',
      status: function(code: number) {
        this.statusCode = code;
        return this;
      },
      json: function(data: any) {
        this.body = JSON.stringify(data);
        console.log('Response:', {
          status: this.statusCode,
          headers: this.headers,
          body: data
        });
        return this;
      },
      setHeader: function(name: string, value: string) {
        this.headers[name] = value;
      }
    };

    await handleRequest(mockReq, mockRes as any);
    
    // Small delay between requests
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  rateLimiter.destroy();
}

// Run the test if this file is executed directly
if (require.main === module) {
  testNextJsExample().catch(console.error);
}

export { handleRequest };