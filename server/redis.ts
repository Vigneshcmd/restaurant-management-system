// AI-Powered Kitchen & Analytics SaaS — Production Redis Caching Layer
// Location: /server/redis.ts

import Redis from "ioredis";

const REDIS_URL = process.env.REDIS_URL;
let redisClient: Redis | null = null;
let isRedisConnected = false;

// Safe In-Memory Caching fallback if Redis is unavailable or unconfigured
const memoryCacheStore = new Map<string, { value: string; expiry: number | null }>();

if (REDIS_URL) {
  try {
    redisClient = new Redis(REDIS_URL, {
      maxRetriesPerRequest: 3,
      connectTimeout: 5000,
      retryStrategy(times) {
        if (times > 3) {
          console.warn("Redis connection failed. Defaulting to In-Memory RAM Caching.");
          isRedisConnected = false;
          return null; // Stop retrying
        }
        return Math.min(times * 100, 2000);
      }
    });

    redisClient.on("connect", () => {
      console.log("Redis cache engine connected successfully.");
      isRedisConnected = true;
    });

    redisClient.on("error", (err) => {
      console.warn("Redis connection warning. Proceeding with MemoryCache fallback:", err.message);
      isRedisConnected = false;
    });
  } catch (err) {
    console.error("Failed to construct Redis client instance:", err);
  }
} else {
  console.log("Redis backend host is unconfigured (REDIS_URL omission). RAM Cache active.");
}

// Global cached wrappers supporting flexible custom objects
export const cache = {
  async get<T = any>(key: string): Promise<T | null> {
    if (redisClient && isRedisConnected) {
      try {
        const raw = await redisClient.get(key);
        return raw ? JSON.parse(raw) as T : null;
      } catch (err) {
        console.warn(`Error reading key ${key} from Redis:`, err);
      }
    }

    // In-Memory cache processing
    const cachedItem = memoryCacheStore.get(key);
    if (cachedItem) {
      if (cachedItem.expiry && cachedItem.expiry < Date.now()) {
        memoryCacheStore.delete(key); // TTL expired
        return null;
      }
      return JSON.parse(cachedItem.value) as T;
    }
    return null;
  },

  async set(key: string, value: any, ttlSeconds?: number): Promise<void> {
    const stringified = JSON.stringify(value);
    
    if (redisClient && isRedisConnected) {
      try {
        if (ttlSeconds) {
          await redisClient.set(key, stringified, "EX", ttlSeconds);
        } else {
          await redisClient.set(key, stringified);
        }
        return;
      } catch (err) {
        console.warn(`Error setting key ${key} inside Redis cache:`, err);
      }
    }

    // Fallback to local memory dictionary
    const expiry = ttlSeconds ? (Date.now() + ttlSeconds * 1000) : null;
    memoryCacheStore.set(key, { value: stringified, expiry });
  },

  async del(key: string): Promise<void> {
    if (redisClient && isRedisConnected) {
      try {
        await redisClient.del(key);
        return;
      } catch (err) {
        console.warn(`Error removing key ${key} from Redis cache:`, err);
      }
    }
    memoryCacheStore.delete(key);
  },

  async flush(): Promise<void> {
    if (redisClient && isRedisConnected) {
      try {
        await redisClient.flushall();
        return;
      } catch (err) {
        console.warn("Error running flushall in Redis:", err);
      }
    }
    memoryCacheStore.clear();
  },

  isLive(): boolean {
    return isRedisConnected;
  }
};
