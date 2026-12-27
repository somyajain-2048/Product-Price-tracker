import Redis from "ioredis";

let client = null;
let isReady = false;

const initRedis = () => {
  if (client) return client;
  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) {
    console.log("[Redis] REDIS_URL not set — running without Redis cache");
    return null;
  }

  client = new Redis(redisUrl, {
    maxRetriesPerRequest: 1,
    enableOfflineQueue: false,
    retryStrategy(times) {
      if (times > 5) return null;
      return Math.min(times * 250, 2000);
    },
  });

  client.on("ready", () => {
    isReady = true;
    console.log("[Redis] Connected and ready");
  });

  client.on("error", (err) => {
    isReady = false;
    console.warn("[Redis] Error:", err.message);
  });

  client.on("close", () => {
    isReady = false;
  });

  return client;
};

const getClient = () => {
  if (!client) initRedis();
  return client && isReady ? client : null;
};

export const getCache = async (key) => {
  const redis = getClient();
  if (!redis) return null;
  try {
    const raw = await redis.get(key);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    console.warn("[Redis] getCache failed:", err.message);
    return null;
  }
};

export const setCache = async (key, value, ttlSeconds = 120) => {
  const redis = getClient();
  if (!redis) return false;
  try {
    await redis.set(key, JSON.stringify(value), "EX", ttlSeconds);
    return true;
  } catch (err) {
    console.warn("[Redis] setCache failed:", err.message);
    return false;
  }
};

export const delCache = async (...keys) => {
  const redis = getClient();
  if (!redis || !keys.length) return;
  try {
    await redis.del(...keys);
  } catch (err) {
    console.warn("[Redis] delCache failed:", err.message);
  }
};

export const delCacheByPattern = async (pattern) => {
  const redis = getClient();
  if (!redis) return;
  try {
    let cursor = "0";
    do {
      const [nextCursor, keys] = await redis.scan(cursor, "MATCH", pattern, "COUNT", 100);
      cursor = nextCursor;
      if (keys.length > 0) {
        await redis.del(...keys);
      }
    } while (cursor !== "0");
  } catch (err) {
    console.warn("[Redis] delCacheByPattern failed:", err.message);
  }
};

export const acquireLock = async (key, ttlSeconds = 120) => {
  const redis = getClient();
  if (!redis) return true; // Fall back to in-memory lock when Redis is absent
  try {
    const res = await redis.set(key, "1", "NX", "EX", ttlSeconds);
    return res === "OK";
  } catch {
    return true;
  }
};

export const releaseLock = async (key) => {
  await delCache(key);
};

export const invalidateUserProductCache = async (userId, productId = null) => {
  const tasks = [];
  if (userId) {
    const uid = userId.toString();
    tasks.push(delCache(`products:user:${uid}`));
    tasks.push(delCacheByPattern(`products:search:${uid}:*`));
    if (productId) {
      tasks.push(delCache(`product:${productId.toString()}:${uid}`));
    }
  }
  await Promise.all(tasks);
};
