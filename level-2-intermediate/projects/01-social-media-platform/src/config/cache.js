const redis = require('redis');
require('dotenv').config();

let client;

async function connect() {
  try {
    client = redis.createClient({
      host: process.env.REDIS_HOST || 'localhost',
      port: process.env.REDIS_PORT || 6379,
      password: process.env.REDIS_PASSWORD || undefined
    });

    client.on('error', (err) => {
      console.error('❌ Redis error:', err);
    });

    client.on('connect', () => {
      console.log('✅ Connected to Redis');
    });

    await client.connect();
    
    return client;
  } catch (error) {
    console.error('❌ Redis connection error:', error);
    // Continue without cache if Redis is not available
    return null;
  }
}

async function get(key) {
  if (!client) return null;
  
  try {
    const value = await client.get(key);
    return value ? JSON.parse(value) : null;
  } catch (error) {
    console.error('❌ Cache get error:', error);
    return null;
  }
}

async function set(key, value, ttl = 3600) {
  if (!client) return false;
  
  try {
    await client.setEx(key, ttl, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error('❌ Cache set error:', error);
    return false;
  }
}

async function del(key) {
  if (!client) return false;
  
  try {
    await client.del(key);
    return true;
  } catch (error) {
    console.error('❌ Cache delete error:', error);
    return false;
  }
}

async function delPattern(pattern) {
  if (!client) return false;
  
  try {
    const keys = await client.keys(pattern);
    if (keys.length > 0) {
      await client.del(keys);
    }
    return true;
  } catch (error) {
    console.error('❌ Cache delete pattern error:', error);
    return false;
  }
}

async function close() {
  if (client) {
    await client.quit();
    console.log('✅ Redis connection closed');
  }
}

module.exports = {
  connect,
  get,
  set,
  del,
  delPattern,
  close
};

