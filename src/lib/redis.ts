import Redis from 'ioredis';

const redisClientSingleton = () => {
  const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
  const client = new Redis(redisUrl);
  
  client.on('error', (err) => {
    console.error('Redis Client Error', err);
  });

  return client;
};

declare global {
  var redisGlobal: undefined | ReturnType<typeof redisClientSingleton>
}

const redis = globalThis.redisGlobal ?? redisClientSingleton();

export default redis;

if (process.env.NODE_ENV !== 'production') globalThis.redisGlobal = redis;

// Cache utility functions
export async function getCachedData<T>(key: string): Promise<T | null> {
  try {
    const cachedData = await redis.get(key);
    if (cachedData) {
      return JSON.parse(cachedData) as T;
    }
  } catch (error) {
    console.error(`Error getting cached data for key ${key}:`, error);
  }
  return null;
}

export async function setCachedData(key: string, data: any, expirationInSeconds = 3600): Promise<void> {
  try {
    const serializedData = JSON.stringify(data);
    await redis.set(key, serializedData, 'EX', expirationInSeconds);
  } catch (error) {
    console.error(`Error setting cached data for key ${key}:`, error);
  }
}

export async function invalidateCache(key: string): Promise<void> {
  try {
    await redis.del(key);
  } catch (error) {
    console.error(`Error invalidating cache for key ${key}:`, error);
  }
}

export async function invalidateCachePattern(pattern: string): Promise<void> {
  try {
    const keys = await redis.keys(pattern);
    if (keys.length > 0) {
      await redis.del(...keys);
    }
  } catch (error) {
    console.error(`Error invalidating cache pattern ${pattern}:`, error);
  }
}
