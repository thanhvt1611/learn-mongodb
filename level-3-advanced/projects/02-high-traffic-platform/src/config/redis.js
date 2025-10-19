const redis = require('redis')
require('dotenv').config()

class RedisClient {
  constructor() {
    this.client = null
    this.isConnected = false
  }

  async connect() {
    try {
      this.client = redis.createClient({
        socket: {
          host: process.env.REDIS_HOST || 'localhost',
          port: parseInt(process.env.REDIS_PORT) || 6379
        },
        password: process.env.REDIS_PASSWORD || undefined,
        database: parseInt(process.env.REDIS_DB) || 0
      })

      this.client.on('error', (err) => {
        console.error('❌ Redis Client Error:', err)
        this.isConnected = false
      })

      this.client.on('connect', () => {
        console.log('🔄 Connecting to Redis...')
      })

      this.client.on('ready', () => {
        console.log('✅ Redis connected and ready')
        this.isConnected = true
      })

      this.client.on('end', () => {
        console.log('⚠️  Redis connection closed')
        this.isConnected = false
      })

      await this.client.connect()

      return this.client
    } catch (error) {
      console.error('❌ Redis connection error:', error)
      throw error
    }
  }

  getClient() {
    if (!this.client || !this.isConnected) {
      throw new Error('Redis not connected')
    }
    return this.client
  }

  // Cache operations with key prefix
  getKey(key) {
    const prefix = process.env.REDIS_KEY_PREFIX || 'hightraffic:'
    return `${prefix}${key}`
  }

  async get(key) {
    try {
      const data = await this.client.get(this.getKey(key))
      return data ? JSON.parse(data) : null
    } catch (error) {
      console.error(`Error getting key ${key}:`, error)
      return null
    }
  }

  async set(key, value, ttl = null) {
    try {
      const serialized = JSON.stringify(value)
      if (ttl) {
        await this.client.setEx(this.getKey(key), ttl, serialized)
      } else {
        await this.client.set(this.getKey(key), serialized)
      }
      return true
    } catch (error) {
      console.error(`Error setting key ${key}:`, error)
      return false
    }
  }

  async del(key) {
    try {
      await this.client.del(this.getKey(key))
      return true
    } catch (error) {
      console.error(`Error deleting key ${key}:`, error)
      return false
    }
  }

  async exists(key) {
    try {
      return await this.client.exists(this.getKey(key))
    } catch (error) {
      console.error(`Error checking key ${key}:`, error)
      return false
    }
  }

  async expire(key, seconds) {
    try {
      await this.client.expire(this.getKey(key), seconds)
      return true
    } catch (error) {
      console.error(`Error setting expiry for key ${key}:`, error)
      return false
    }
  }

  async ttl(key) {
    try {
      return await this.client.ttl(this.getKey(key))
    } catch (error) {
      console.error(`Error getting TTL for key ${key}:`, error)
      return -1
    }
  }

  // Increment operations (for counters)
  async incr(key) {
    try {
      return await this.client.incr(this.getKey(key))
    } catch (error) {
      console.error(`Error incrementing key ${key}:`, error)
      return null
    }
  }

  async incrBy(key, amount) {
    try {
      return await this.client.incrBy(this.getKey(key), amount)
    } catch (error) {
      console.error(`Error incrementing key ${key}:`, error)
      return null
    }
  }

  async decr(key) {
    try {
      return await this.client.decr(this.getKey(key))
    } catch (error) {
      console.error(`Error decrementing key ${key}:`, error)
      return null
    }
  }

  // Hash operations
  async hSet(key, field, value) {
    try {
      await this.client.hSet(this.getKey(key), field, JSON.stringify(value))
      return true
    } catch (error) {
      console.error(`Error setting hash field ${key}:${field}:`, error)
      return false
    }
  }

  async hGet(key, field) {
    try {
      const data = await this.client.hGet(this.getKey(key), field)
      return data ? JSON.parse(data) : null
    } catch (error) {
      console.error(`Error getting hash field ${key}:${field}:`, error)
      return null
    }
  }

  async hGetAll(key) {
    try {
      const data = await this.client.hGetAll(this.getKey(key))
      const parsed = {}
      for (const [field, value] of Object.entries(data)) {
        parsed[field] = JSON.parse(value)
      }
      return parsed
    } catch (error) {
      console.error(`Error getting hash ${key}:`, error)
      return null
    }
  }

  async hDel(key, field) {
    try {
      await this.client.hDel(this.getKey(key), field)
      return true
    } catch (error) {
      console.error(`Error deleting hash field ${key}:${field}:`, error)
      return false
    }
  }

  // List operations
  async lPush(key, ...values) {
    try {
      const serialized = values.map(v => JSON.stringify(v))
      return await this.client.lPush(this.getKey(key), serialized)
    } catch (error) {
      console.error(`Error pushing to list ${key}:`, error)
      return null
    }
  }

  async lRange(key, start, stop) {
    try {
      const data = await this.client.lRange(this.getKey(key), start, stop)
      return data.map(item => JSON.parse(item))
    } catch (error) {
      console.error(`Error getting list range ${key}:`, error)
      return []
    }
  }

  async lTrim(key, start, stop) {
    try {
      await this.client.lTrim(this.getKey(key), start, stop)
      return true
    } catch (error) {
      console.error(`Error trimming list ${key}:`, error)
      return false
    }
  }

  // Set operations
  async sAdd(key, ...members) {
    try {
      const serialized = members.map(m => JSON.stringify(m))
      return await this.client.sAdd(this.getKey(key), serialized)
    } catch (error) {
      console.error(`Error adding to set ${key}:`, error)
      return null
    }
  }

  async sMembers(key) {
    try {
      const data = await this.client.sMembers(this.getKey(key))
      return data.map(item => JSON.parse(item))
    } catch (error) {
      console.error(`Error getting set members ${key}:`, error)
      return []
    }
  }

  async sIsMember(key, member) {
    try {
      return await this.client.sIsMember(this.getKey(key), JSON.stringify(member))
    } catch (error) {
      console.error(`Error checking set membership ${key}:`, error)
      return false
    }
  }

  // Pattern operations
  async keys(pattern) {
    try {
      return await this.client.keys(this.getKey(pattern))
    } catch (error) {
      console.error(`Error getting keys with pattern ${pattern}:`, error)
      return []
    }
  }

  async deletePattern(pattern) {
    try {
      const keys = await this.keys(pattern)
      if (keys.length > 0) {
        await this.client.del(keys)
      }
      return keys.length
    } catch (error) {
      console.error(`Error deleting pattern ${pattern}:`, error)
      return 0
    }
  }

  // Cache statistics
  async getStats() {
    try {
      const info = await this.client.info()
      const dbSize = await this.client.dbSize()
      
      return {
        connected: this.isConnected,
        dbSize: dbSize,
        info: info
      }
    } catch (error) {
      console.error('Error getting Redis stats:', error)
      return null
    }
  }

  async flushDb() {
    try {
      await this.client.flushDb()
      console.log('✅ Redis database flushed')
      return true
    } catch (error) {
      console.error('Error flushing Redis:', error)
      return false
    }
  }

  async close() {
    if (this.client) {
      await this.client.quit()
      console.log('✅ Redis connection closed')
    }
  }

  async healthCheck() {
    try {
      await this.client.ping()
      return {
        status: 'healthy',
        connected: this.isConnected,
        timestamp: new Date()
      }
    } catch (error) {
      return {
        status: 'unhealthy',
        error: error.message,
        timestamp: new Date()
      }
    }
  }
}

const redisClient = new RedisClient()

module.exports = redisClient

