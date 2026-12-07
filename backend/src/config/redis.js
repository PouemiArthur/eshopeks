import { createClient } from 'redis';
import 'dotenv/config';

export const redisClient = createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379',
});

redisClient.on('error', (err) => console.error('Redis client error:', err));
redisClient.on('connect', () => console.log('Redis connected'));

let connecting;
export async function ensureRedisConnected() {
  if (redisClient.isOpen) return redisClient;
  if (!connecting) connecting = redisClient.connect();
  await connecting;
  return redisClient;
}

export async function cacheGet(key) {
  try {
    await ensureRedisConnected();
    const raw = await redisClient.get(key);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    console.error(`Redis GET failed for key "${key}":`, err.message);
    return null;
  }
}

export async function cacheSet(key, value, ttlSeconds = 60) {
  try {
    await ensureRedisConnected();
    await redisClient.set(key, JSON.stringify(value), { EX: ttlSeconds });
  } catch (err) {
    console.error(`Redis SET failed for key "${key}":`, err.message);
  }
}

export async function cacheDelByPrefix(prefix) {
  try {
    await ensureRedisConnected();
    let cursor = 0;
    do {
      const res = await redisClient.scan(cursor, { MATCH: `${prefix}*`, COUNT: 100 });
      cursor = res.cursor;
      if (res.keys.length) await redisClient.del(res.keys);
    } while (cursor !== 0);
  } catch (err) {
    console.error(`Redis cache invalidation failed for prefix "${prefix}":`, err.message);
  }
}

export default redisClient;
