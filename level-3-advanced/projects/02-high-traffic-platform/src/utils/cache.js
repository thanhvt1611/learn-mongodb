const redisClient = require('../config/redis')
const { LRUCache } = require('lru-cache')

// In-memory LRU cache (Level 1)
const memoryCache = new LRUCache({
  max: 1000,  // Maximum items
  ttl: 1000 * 60 * 5,  // 5 minutes
  updateAgeOnGet: true,
  updateAgeOnHas: true
})

class CacheManager {
  constructor() {
    this.stats = {
      hits: 0,
      misses: 0,
      sets: 0,
      deletes: 0
    }
  }

  // Multi-level cache get
  async get(key, options = {}) {
    const { skipMemory = false, skipRedis = false } = options

    // Level 1: Memory cache
    if (!skipMemory) {
      const memData = memoryCache.get(key)
      if (memData !== undefined) {
        this.stats.hits++
        return memData
      }
    }

    // Level 2: Redis cache
    if (!skipRedis && process.env.ENABLE_CACHE === 'true') {
      try {
        const redisData = await redisClient.get(key)
        if (redisData !== null) {
          // Populate memory cache
          memoryCache.set(key, redisData)
          this.stats.hits++
          return redisData
        }
      } catch (error) {
        console.error('Redis get error:', error)
      }
    }

    this.stats.misses++
    return null
  }

  // Multi-level cache set
  async set(key, value, ttl = null, options = {}) {
    const { skipMemory = false, skipRedis = false } = options

    this.stats.sets++

    // Level 1: Memory cache
    if (!skipMemory) {
      memoryCache.set(key, value, { ttl: ttl ? ttl * 1000 : undefined })
    }

    // Level 2: Redis cache
    if (!skipRedis && process.env.ENABLE_CACHE === 'true') {
      try {
        await redisClient.set(key, value, ttl)
      } catch (error) {
        console.error('Redis set error:', error)
      }
    }

    return true
  }

  // Delete from all cache levels
  async del(key) {
    this.stats.deletes++

    // Delete from memory
    memoryCache.delete(key)

    // Delete from Redis
    if (process.env.ENABLE_CACHE === 'true') {
      try {
        await redisClient.del(key)
      } catch (error) {
        console.error('Redis delete error:', error)
      }
    }

    return true
  }

  // Cache-aside pattern
  async getOrSet(key, fetchFn, ttl = null, options = {}) {
    // Try to get from cache
    const cached = await this.get(key, options)
    if (cached !== null) {
      return cached
    }

    // Fetch from source
    const data = await fetchFn()
    
    // Set in cache
    if (data !== null && data !== undefined) {
      await this.set(key, data, ttl, options)
    }

    return data
  }

  // User profile cache
  async getUserProfile(userId, fetchFn) {
    const key = `user:${userId}:profile`
    const ttl = parseInt(process.env.CACHE_USER_PROFILE_TTL) || 300
    return await this.getOrSet(key, fetchFn, ttl)
  }

  async invalidateUserProfile(userId) {
    const key = `user:${userId}:profile`
    return await this.del(key)
  }

  // Post cache
  async getPost(postId, fetchFn) {
    const key = `post:${postId}:data`
    const ttl = parseInt(process.env.CACHE_POST_TTL) || 600
    return await this.getOrSet(key, fetchFn, ttl)
  }

  async invalidatePost(postId) {
    const key = `post:${postId}:data`
    return await this.del(key)
  }

  // Post engagement cache (shorter TTL)
  async getPostEngagement(postId, fetchFn) {
    const key = `post:${postId}:engagement`
    const ttl = parseInt(process.env.CACHE_ENGAGEMENT_TTL) || 60
    return await this.getOrSet(key, fetchFn, ttl)
  }

  async invalidatePostEngagement(postId) {
    const key = `post:${postId}:engagement`
    return await this.del(key)
  }

  // Feed cache
  async getUserFeed(userId, fetchFn) {
    const key = `feed:${userId}:timeline`
    const ttl = parseInt(process.env.CACHE_FEED_TTL) || 120
    return await this.getOrSet(key, fetchFn, ttl)
  }

  async invalidateUserFeed(userId) {
    const key = `feed:${userId}:timeline`
    return await this.del(key)
  }

  // Trending posts cache
  async getTrendingPosts(fetchFn) {
    const key = 'trending:posts'
    const ttl = parseInt(process.env.CACHE_TRENDING_TTL) || 300
    return await this.getOrSet(key, fetchFn, ttl)
  }

  async invalidateTrendingPosts() {
    const key = 'trending:posts'
    return await this.del(key)
  }

  // Batch invalidation
  async invalidateUserData(userId) {
    await Promise.all([
      this.invalidateUserProfile(userId),
      this.invalidateUserFeed(userId)
    ])
  }

  async invalidatePostData(postId) {
    await Promise.all([
      this.invalidatePost(postId),
      this.invalidatePostEngagement(postId)
    ])
  }

  // Pattern-based invalidation
  async invalidatePattern(pattern) {
    if (process.env.ENABLE_CACHE === 'true') {
      try {
        const count = await redisClient.deletePattern(pattern)
        console.log(`Invalidated ${count} keys matching pattern: ${pattern}`)
        return count
      } catch (error) {
        console.error('Error invalidating pattern:', error)
        return 0
      }
    }
    return 0
  }

  // Cache warming
  async warmCache(items, type) {
    console.log(`Warming cache for ${items.length} ${type}...`)
    
    const promises = items.map(async (item) => {
      try {
        if (type === 'users') {
          await this.set(`user:${item.userId}:profile`, item, 
            parseInt(process.env.CACHE_USER_PROFILE_TTL) || 300)
        } else if (type === 'posts') {
          await this.set(`post:${item.postId}:data`, item,
            parseInt(process.env.CACHE_POST_TTL) || 600)
        }
      } catch (error) {
        console.error(`Error warming cache for ${type}:`, error)
      }
    })

    await Promise.all(promises)
    console.log(`✅ Cache warmed for ${items.length} ${type}`)
  }

  // Clear all caches
  async clearAll() {
    // Clear memory cache
    memoryCache.clear()

    // Clear Redis cache
    if (process.env.ENABLE_CACHE === 'true') {
      try {
        await redisClient.flushDb()
      } catch (error) {
        console.error('Error clearing Redis:', error)
      }
    }

    // Reset stats
    this.stats = {
      hits: 0,
      misses: 0,
      sets: 0,
      deletes: 0
    }

    console.log('✅ All caches cleared')
  }

  // Get cache statistics
  getStats() {
    const hitRate = this.stats.hits + this.stats.misses > 0
      ? (this.stats.hits / (this.stats.hits + this.stats.misses) * 100).toFixed(2)
      : 0

    return {
      ...this.stats,
      hitRate: `${hitRate}%`,
      memoryCache: {
        size: memoryCache.size,
        max: memoryCache.max
      }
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
}

const cacheManager = new CacheManager()

module.exports = cacheManager

