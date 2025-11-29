import { basicUsageExample } from './basic-usage';
import { expressExample } from './express-middleware';
import { nextJsExample } from './nextjs-api';

async function runAllExamples() {
  console.log('🚀 Running Rate Limiter Examples\n');
  
  console.log('1. Basic Usage Example');
  console.log('='.repeat(40));
  await basicUsageExample();
  
  console.log('\n2. Next.js API Example');
  console.log('='.repeat(40));
  await nextJsExample();
  
  console.log('\n✅ All examples completed!');
  console.log('\nTo run Express server:');
  console.log('npm run dev:express');
}

runAllExamples().catch(console.error);