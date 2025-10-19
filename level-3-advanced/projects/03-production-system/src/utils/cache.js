const { LRUCache } = require('lru-cache')
const redis = require('../config/redis')
const logger = require('./logger')

// In-memory LRU cache configuration
const lruOptions = {
  max: parseInt(process.env.CACHE_SIZE) || 1000,
  ttl: parseInt(process.env.CACHE_TTL) || 300000, // 5 minutes
  updateAgeOnGet: true,
  updateAgeOnHas: false
}

class CacheManager {
  constructor() {
    this.lruCache = new LRUCache(lruOptions)
    this.stats = {
      hits: 0,
      misses: 0,
      sets: 0,
      deletes: 0
    }
  }

  // Generate cache key
  generateKey(prefix, ...parts) {
    return `${prefix}:${parts.join(':')}`
  }

  // Get from cache (L1: LRU, L2: Redis)
  async get(key) {
    try {
      // Try L1 cache (LRU)
      const lruValue = this.lruCache.get(key)
      if (lruValue !== undefined) {
        this.stats.hits++
        logger.debug(`Cache hit (LRU): ${key}`)
        return JSON.parse(lruValue)
      }

      // Try L2 cache (Redis)
      const redisValue = await redis.get(key)
      if (redisValue) {
        this.stats.hits++
        logger.debug(`Cache hit (Redis): ${key}`)
        
        // Populate L1 cache
        this.lruCache.set(key, redisValue)
        
        return JSON.parse(redisValue)
      }

      this.stats.misses++
      logger.debug(`Cache miss: ${key}`)
      return null
    } catch (error) {
      logger.error(`Cache get error for key ${key}:`, error)
      return null
    }
  }

  // Set to cache (both L1 and L2)
  async set(key, value, ttl = null) {
    try {
      const stringValue = JSON.stringify(value)
      
      // Set in L1 cache (LRU)
      this.lruCache.set(key, stringValue)
      
      // Set in L2 cache (Redis)
      if (ttl) {
        await redis.set(key, stringValue, ttl)
      } else {
        await redis.set(key, stringValue)
      }
      
      this.stats.sets++
      logger.debug(`Cache set: ${key}`)
    } catch (error) {
      logger.error(`Cache set error for key ${key}:`, error)
      throw error
    }
  }

  // Delete from cache (both L1 and L2)
  async del(key) {
    try {
      // Delete from L1 cache
      this.lruCache.delete(key)
      
      // Delete from L2 cache
      await redis.del(key)
      
      this.stats.deletes++
      logger.debug(`Cache delete: ${key}`)
    } catch (error) {
      logger.error(`Cache delete error for key ${key}:`, error)
      throw error
    }
  }

  // Delete multiple keys
  async delPattern(pattern) {
    try {
      // Clear L1 cache (simple approach: clear all)
      this.lruCache.clear()
      
      // For Redis, we need to scan and delete
      // Note: This is a simplified version
      logger.debug(`Cache delete pattern: ${pattern}`)
    } catch (error) {
      logger.error(`Cache delete pattern error for ${pattern}:`, error)
      throw error
    }
  }

  // Cache-aside pattern helper
  async getOrSet(key, fetchFn, ttl = null) {
    try {
      // Try to get from cache
      const cached = await this.get(key)
      if (cached !== null) {
        return cached
      }

      // Fetch from source
      const value = await fetchFn()
      
      // Set in cache
      if (value !== null && value !== undefined) {
        await this.set(key, value, ttl)
      }
      
      return value
    } catch (error) {
      logger.error(`Cache getOrSet error for key ${key}:`, error)
      throw error
    }
  }

  // Product cache methods
  async getProduct(productId, fetchFn) {
    const key = this.generateKey('product', productId)
    return await this.getOrSet(key, fetchFn, 3600) // 1 hour
  }

  async setProduct(productId, product) {
    const key = this.generateKey('product', productId)
    await this.set(key, product, 3600)
  }

  async invalidateProduct(productId) {
    const key = this.generateKey('product', productId)
    await this.del(key)
  }

  // User cache methods
  async getUser(userId, fetchFn) {
    const key = this.generateKey('user', userId)
    return await this.getOrSet(key, fetchFn, 1800) // 30 minutes
  }

  async setUser(userId, user) {
    const key = this.generateKey('user', userId)
    await this.set(key, user, 1800)
  }

  async invalidateUser(userId) {
    const key = this.generateKey('user', userId)
    await this.del(key)
  }

  // Cart cache methods
  async getCart(userId, fetchFn) {
    const key = this.generateKey('cart', userId)
    return await this.getOrSet(key, fetchFn, 600) // 10 minutes
  }

  async setCart(userId, cart) {
    const key = this.generateKey('cart', userId)
    await this.set(key, cart, 600)
  }

  async invalidateCart(userId) {
    const key = this.generateKey('cart', userId)
    await this.del(key)
  }

  // Order cache methods
  async getOrder(orderId, fetchFn) {
    const key = this.generateKey('order', orderId)
    return await this.getOrSet(key, fetchFn, 1800) // 30 minutes
  }

  async setOrder(orderId, order) {
    const key = this.generateKey('order', orderId)
    await this.set(key, order, 1800)
  }

  async invalidateOrder(orderId) {
    const key = this.generateKey('order', orderId)
    await this.del(key)
  }

  // Session cache methods
  async getSession(token) {
    const key = this.generateKey('session', token)
    return await this.get(key)
  }

  async setSession(token, session, ttl = 86400) {
    const key = this.generateKey('session', token)
    await this.set(key, session, ttl) // 24 hours default
  }

  async invalidateSession(token) {
    const key = this.generateKey('session', token)
    await this.del(key)
  }

  // Product list cache (for category pages)
  async getProductList(categoryId, page, filters, fetchFn) {
    const filterKey = JSON.stringify(filters)
    const key = this.generateKey('products', categoryId, page, filterKey)
    return await this.getOrSet(key, fetchFn, 300) // 5 minutes
  }

  async invalidateProductList(categoryId) {
    // Invalidate all product list caches for this category
    await this.delPattern(`products:${categoryId}:*`)
  }

  // Statistics
  getStats() {
    const hitRate = this.stats.hits + this.stats.misses > 0
      ? (this.stats.hits / (this.stats.hits + this.stats.misses) * 100).toFixed(2)
      : 0

    return {
      ...this.stats,
      hitRate: `${hitRate}%`,
      lruSize: this.lruCache.size,
      lruMax: this.lruCache.max
    }
  }

  // Reset statistics
  resetStats() {
    this.stats = {
      hits: 0,
      misses: 0,
      sets: 0,
      deletes: 0
    }
  }

  // Clear all caches
  async clear() {
    this.lruCache.clear()
    logger.info('Cache cleared')
  }
}

// Create singleton instance
const cacheManager = new CacheManager()

module.exports = cacheManager

