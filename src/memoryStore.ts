import { RateLimitStore } from './types';

interface MemoryEntry {
  count: number;
  resetTime: Date;
}

export class MemoryStore implements RateLimitStore {
  private store: Map<string, MemoryEntry> = new Map();
  private cleanupInterval: NodeJS.Timeout;

  constructor(cleanupIntervalMs: number = 60000) {
    // Clean up expired entries every minute
    this.cleanupInterval = setInterval(() => {
      this.cleanup();
    }, cleanupIntervalMs);
  }

  async increment(key: string, windowMs: number): Promise<{ count: number; resetTime: Date }> {
    const now = Date.now();
    const entry = this.store.get(key);

    if (entry && entry.resetTime.getTime() <= now) {
      // Window expired, reset
      this.store.delete(key);
      return this.createNewEntry(key, windowMs);
    }

    if (entry) {
      // Existing valid window
      entry.count += 1;
      return { count: entry.count, resetTime: entry.resetTime };
    }

    // New entry
    return this.createNewEntry(key, windowMs);
  }

  private createNewEntry(key: string, windowMs: number): { count: number; resetTime: Date } {
    const resetTime = new Date(Date.now() + windowMs);
    const entry: MemoryEntry = {
      count: 1,
      resetTime
    };
    this.store.set(key, entry);
    return { count: 1, resetTime };
  }

  async reset(key: string): Promise<void> {
    this.store.delete(key);
  }

  private cleanup(): void {
    const now = Date.now();
    for (const [key, entry] of this.store.entries()) {
      if (entry.resetTime.getTime() <= now) {
        this.store.delete(key);
      }
    }
  }

  destroy(): void {
    clearInterval(this.cleanupInterval);
    this.store.clear();
  }
}