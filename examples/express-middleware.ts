import express from 'express';
import { RateLimiter } from '../src';

const app = express();
const rateLimiter = new RateLimiter({
  windowMs: 60000, // 60 seconds
  maxRequests: 5
});

app.use(express.json());

// Rate limiting middleware
function rateLimitMiddleware() {
  return async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    // Use IP address or user ID from auth
    const identifier = (req.headers['user-id'] as string) || req.ip || 'anonymous';
    
    try {
      const result = await rateLimiter.check(identifier);

      // Set rate limit headers (RFC 6585)
      res.set({
        'X-RateLimit-Limit': '5',
        'X-RateLimit-Remaining': result.remaining.toString(),
        'X-RateLimit-Reset': Math.ceil(result.resetTime.getTime() / 1000).toString()
      });

      if (!result.allowed) {
        res.set('Retry-After', result.retryAfter?.toString() || '60');
        return res.status(429).json({
          error: 'Too Many Requests',
          message: 'Rate limit exceeded',
          retryAfter: result.retryAfter
        });
      }

      next();
    } catch (error) {
      console.error('Rate limit error:', error);
      next(); // Fail open - allow request on error
    }
  };
}

app.use(rateLimitMiddleware());

app.get('/api/protected', (req, res) => {
  res.json({ 
    message: 'This is a rate-limited endpoint',
    timestamp: new Date().toISOString(),
    user: req.headers['user-id'] || 'anonymous'
  });
});

app.post('/api/data', (req, res) => {
  res.json({ 
    message: 'POST request successful',
    data: req.body,
    timestamp: new Date().toISOString()
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log('Test with:');
  console.log('curl -H "user-id: test-user" http://localhost:3000/api/protected');
  console.log('or');
  console.log('for /i in {1..6}; do curl -H "user-id: user-$i" http://localhost:3000/api/protected; done');
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('Shutting down gracefully...');
  rateLimiter.destroy();
  process.exit(0);
});