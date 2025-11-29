// server.ts
import express from 'express';
import { RateLimiter } from './src';

const app = express();
const port = process.env.PORT || 3000;

// Create rate limiter instance
const rateLimiter = new RateLimiter({
  windowMs: 60000,
  maxRequests: 5
});

// Middleware to extract user ID
app.use((req, res, next) => {
  // Use header, IP, or any other identifier
  const userId = req.headers['user-id'] as string || req.ip || 'anonymous';
  (req as any).userId = userId;
  next();
});

// Apply rate limiting middleware
app.use(async (req, res, next) => {
  try {
    const userId = (req as any).userId;
    const result = await rateLimiter.check(userId);
    
    if (!result.allowed) {
      res.setHeader('Retry-After', result.retryAfter?.toString() || '60');
      return res.status(429).json({
        error: 'Too Many Requests',
        message: `Rate limit exceeded. Try again in ${result.retryAfter} seconds.`
      });
    }
    
    next();
  } catch (error) {
    console.error('Rate limit error:', error);
    next(); // Fail open
  }
});

// Test endpoint
app.get('/api/test', (req, res) => {
  res.json({
    message: 'Hello from rate-limited server!',
    userId: (req as any).userId,
    timestamp: new Date().toISOString()
  });
});

app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
  console.log('Test with:');
  console.log(`curl -H "user-id: test-user" http://localhost:${port}/api/test`);
});