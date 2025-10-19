const redis = require('redis')
const logger = require('../utils/logger')

const config = {
  socket: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT) || 6379,
    reconnectStrategy: (retries) => {
      if (retries > 10) {
        logger.error('Redis reconnection failed after 10 attempts')
        return new Error('Redis reconnection failed')
      }
      return Math.min(retries * 100, 3000)
    }
  },
  password: process.env.REDIS_PASSWORD || undefined,
  database: parseInt(process.env.REDIS_DB) || 0
}

class RedisClient {
  constructor() {
    this.client = null
    this.isConnected = false
  }

  async connect() {
    try {
      this.client = redis.createClient(config)

      this.client.on('error', (error) => {
        logger.error('Redis error:', error)
      })

      this.client.on('connect', () => {
        logger.info('Redis connecting...')
      })

      this.client.on('ready', () => {
        this.isConnected = true
        logger.info('✅ Redis connected and ready')
      })

      this.client.on('reconnecting', () => {
        logger.warn('Redis reconnecting...')
      })

      this.client.on('end', () => {
        this.isConnected = false
        logger.info('Redis connection closed')
      })

      await this.client.connect()
      return this.client
    } catch (error) {
      logger.error('Redis connection error:', error)
      throw error
    }
  }

  async disconnect() {
    try {
      if (this.client) {
        await this.client.quit()
        this.isConnected = false
        logger.info('Redis disconnected')
      }
    } catch (error) {
      logger.error('Redis disconnect error:', error)
      throw error
    }
  }

  async healthCheck() {
    try {
      if (!this.isConnected || !this.client) {
        return {
          status: 'unhealthy',
          message: 'Not connected to Redis'
        }
      }

      const pong = await this.client.ping()
      const info = await this.client.info()

      return {
        status: 'healthy',
        ping: pong,
        info: this.parseInfo(info)
      }
    } catch (error) {
      logger.error('Redis health check failed:', error)
      return {
        status: 'unhealthy',
        error: error.message
      }
    }
  }

  async isReady() {
    try {
      if (!this.isConnected || !this.client) {
        return false
      }
      await this.client.ping()
      return true
    } catch (error) {
      return false
    }
  }

  parseInfo(info) {
    const lines = info.split('\r\n')
    const parsed = {}
    
    for (const line of lines) {
      if (line && !line.startsWith('#')) {
        const [key, value] = line.split(':')
        if (key && value) {
          parsed[key] = value
        }
      }
    }
    
    return {
      version: parsed.redis_version,
      uptime: parsed.uptime_in_seconds,
      connectedClients: parsed.connected_clients,
      usedMemory: parsed.used_memory_human,
      totalKeys: parsed.db0?.split(',')[0]?.split('=')[1] || '0'
    }
  }

  // Cache operations
  async get(key) {
    try {
      return await this.client.get(key)
    } catch (error) {
      logger.error(`Redis GET error for key ${key}:`, error)
      return null
    }
  }

  async set(key, value, ttl = null) {
    try {
      if (ttl) {
        return await this.client.setEx(key, ttl, value)
      }
      return await this.client.set(key, value)
    } catch (error) {
      logger.error(`Redis SET error for key ${key}:`, error)
      throw error
    }
  }

  async del(key) {
    try {
      return await this.client.del(key)
    } catch (error) {
      logger.error(`Redis DEL error for key ${key}:`, error)
      throw error
    }
  }

  async exists(key) {
    try {
      return await this.client.exists(key)
    } catch (error) {
      logger.error(`Redis EXISTS error for key ${key}:`, error)
      return false
    }
  }

  async expire(key, seconds) {
    try {
      return await this.client.expire(key, seconds)
    } catch (error) {
      logger.error(`Redis EXPIRE error for key ${key}:`, error)
      throw error
    }
  }

  async ttl(key) {
    try {
      return await this.client.ttl(key)
    } catch (error) {
      logger.error(`Redis TTL error for key ${key}:`, error)
      return -1
    }
  }

  // Hash operations
  async hGet(key, field) {
    try {
      return await this.client.hGet(key, field)
    } catch (error) {
      logger.error(`Redis HGET error for key ${key}, field ${field}:`, error)
      return null
    }
  }

  async hSet(key, field, value) {
    try {
      return await this.client.hSet(key, field, value)
    } catch (error) {
      logger.error(`Redis HSET error for key ${key}, field ${field}:`, error)
      throw error
    }
  }

  async hGetAll(key) {
    try {
      return await this.client.hGetAll(key)
    } catch (error) {
      logger.error(`Redis HGETALL error for key ${key}:`, error)
      return {}
    }
  }

  async hDel(key, field) {
    try {
      return await this.client.hDel(key, field)
    } catch (error) {
      logger.error(`Redis HDEL error for key ${key}, field ${field}:`, error)
      throw error
    }
  }

  // List operations
  async lPush(key, ...values) {
    try {
      return await this.client.lPush(key, values)
    } catch (error) {
      logger.error(`Redis LPUSH error for key ${key}:`, error)
      throw error
    }
  }

  async rPush(key, ...values) {
    try {
      return await this.client.rPush(key, values)
    } catch (error) {
      logger.error(`Redis RPUSH error for key ${key}:`, error)
      throw error
    }
  }

  async lRange(key, start, stop) {
    try {
      return await this.client.lRange(key, start, stop)
    } catch (error) {
      logger.error(`Redis LRANGE error for key ${key}:`, error)
      return []
    }
  }

  // Set operations
  async sAdd(key, ...members) {
    try {
      return await this.client.sAdd(key, members)
    } catch (error) {
      logger.error(`Redis SADD error for key ${key}:`, error)
      throw error
    }
  }

  async sMembers(key) {
    try {
      return await this.client.sMembers(key)
    } catch (error) {
      logger.error(`Redis SMEMBERS error for key ${key}:`, error)
      return []
    }
  }

  async sIsMember(key, member) {
    try {
      return await this.client.sIsMember(key, member)
    } catch (error) {
      logger.error(`Redis SISMEMBER error for key ${key}:`, error)
      return false
    }
  }

  // Increment/Decrement
  async incr(key) {
    try {
      return await this.client.incr(key)
    } catch (error) {
      logger.error(`Redis INCR error for key ${key}:`, error)
      throw error
    }
  }

  async decr(key) {
    try {
      return await this.client.decr(key)
    } catch (error) {
      logger.error(`Redis DECR error for key ${key}:`, error)
      throw error
    }
  }

  async incrBy(key, increment) {
    try {
      return await this.client.incrBy(key, increment)
    } catch (error) {
      logger.error(`Redis INCRBY error for key ${key}:`, error)
      throw error
    }
  }

  getClient() {
    if (!this.client) {
      throw new Error('Redis client not initialized')
    }
    return this.client
  }
}

// Create singleton instance
const redisClient = new RedisClient()

module.exports = redisClient

