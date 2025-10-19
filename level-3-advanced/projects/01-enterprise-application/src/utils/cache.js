const { LRUCache } = require('lru-cache')

// In-memory LRU cache for frequently accessed data
const memoryCache = new LRUCache({
  max: 500,  // Maximum items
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

  // Get from cache
  get(key) {
    const value = memoryCache.get(key)
    if (value !== undefined) {
      this.stats.hits++
      return value
    }
    this.stats.misses++
    return null
  }

  // Set in cache
  set(key, value, ttl = null) {
    this.stats.sets++
    memoryCache.set(key, value, { ttl: ttl ? ttl * 1000 : undefined })
    return true
  }

  // Delete from cache
  del(key) {
    this.stats.deletes++
    memoryCache.delete(key)
    return true
  }

  // Check if key exists
  has(key) {
    return memoryCache.has(key)
  }

  // Cache-aside pattern
  getOrSet(key, fetchFn, ttl = null) {
    // Try to get from cache
    const cached = this.get(key)
    if (cached !== null) {
      return cached
    }

    // Fetch from source
    const data = fetchFn()
    
    // Set in cache
    if (data !== null && data !== undefined) {
      this.set(key, data, ttl)
    }

    return data
  }

  // Organization cache
  getOrganization(orgId, fetchFn) {
    const key = `org:${orgId}`
    return this.getOrSet(key, fetchFn, 300) // 5 minutes
  }

  invalidateOrganization(orgId) {
    return this.del(`org:${orgId}`)
  }

  // User cache
  getUser(orgId, userId, fetchFn) {
    const key = `user:${orgId}:${userId}`
    return this.getOrSet(key, fetchFn, 300) // 5 minutes
  }

  invalidateUser(orgId, userId) {
    return this.del(`user:${orgId}:${userId}`)
  }

  // Project cache
  getProject(orgId, projectId, fetchFn) {
    const key = `project:${orgId}:${projectId}`
    return this.getOrSet(key, fetchFn, 300) // 5 minutes
  }

  invalidateProject(orgId, projectId) {
    return this.del(`project:${orgId}:${projectId}`)
  }

  // Task cache
  getTask(orgId, taskId, fetchFn) {
    const key = `task:${orgId}:${taskId}`
    return this.getOrSet(key, fetchFn, 180) // 3 minutes
  }

  invalidateTask(orgId, taskId) {
    return this.del(`task:${orgId}:${taskId}`)
  }

  // Batch invalidation
  invalidateOrganizationData(orgId) {
    // Clear all cache entries for an organization
    const keys = Array.from(memoryCache.keys())
    const orgKeys = keys.filter(key => key.includes(`:${orgId}:`))
    orgKeys.forEach(key => memoryCache.delete(key))
    return orgKeys.length
  }

  // Clear all caches
  clearAll() {
    memoryCache.clear()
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
      size: memoryCache.size,
      max: memoryCache.max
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

