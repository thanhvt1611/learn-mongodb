const { MongoClient } = require('mongodb')
const Redis = require('ioredis')
const axios = require('axios')
require('dotenv').config()

const MONGODB_URI = process.env.MONGOS_URI || 'mongodb://localhost:27017'
const REDIS_HOST = process.env.REDIS_HOST || 'localhost'
const REDIS_PORT = process.env.REDIS_PORT || 6379
const API_URL = process.env.API_URL || 'http://localhost:3000'
const MONITOR_INTERVAL = parseInt(process.env.MONITOR_INTERVAL) || 10000 // 10 seconds

class SystemMonitor {
  constructor() {
    this.mongoClient = null
    this.redisClient = null
    this.stats = {
      api: {},
      mongodb: {},
      redis: {},
      system: {}
    }
  }

  async connect() {
    // Connect to MongoDB
    this.mongoClient = new MongoClient(MONGODB_URI)
    await this.mongoClient.connect()
    console.log('✅ Connected to MongoDB')

    // Connect to Redis
    this.redisClient = new Redis({
      host: REDIS_HOST,
      port: REDIS_PORT,
      retryStrategy: (times) => Math.min(times * 50, 2000)
    })
    console.log('✅ Connected to Redis')
  }

  async checkAPIHealth() {
    try {
      const start = Date.now()
      const response = await axios.get(`${API_URL}/health`, { timeout: 5000 })
      const duration = Date.now() - start

      this.stats.api = {
        status: response.status === 200 ? 'healthy' : 'unhealthy',
        responseTime: duration,
        uptime: response.data.uptime,
        timestamp: new Date()
      }

      return true
    } catch (error) {
      this.stats.api = {
        status: 'down',
        error: error.message,
        timestamp: new Date()
      }
      return false
    }
  }

  async checkMongoDBHealth() {
    try {
      const db = this.mongoClient.db('ecommerce')
      const admin = this.mongoClient.db('admin')

      // Ping database
      const start = Date.now()
      await admin.command({ ping: 1 })
      const pingTime = Date.now() - start

      // Get server status
      const serverStatus = await admin.command({ serverStatus: 1 })

      // Get database stats
      const dbStats = await db.stats()

      // Get collection counts
      const collections = await db.listCollections().toArray()
      const collectionStats = {}

      for (const collection of collections) {
        const count = await db.collection(collection.name).countDocuments()
        collectionStats[collection.name] = count
      }

      // Get sharding status
      let shardingStatus = null
      try {
        shardingStatus = await admin.command({ listShards: 1 })
      } catch (error) {
        // Not a sharded cluster
      }

      this.stats.mongodb = {
        status: 'healthy',
        pingTime,
        connections: {
          current: serverStatus.connections.current,
          available: serverStatus.connections.available,
          totalCreated: serverStatus.connections.totalCreated
        },
        operations: {
          insert: serverStatus.opcounters.insert,
          query: serverStatus.opcounters.query,
          update: serverStatus.opcounters.update,
          delete: serverStatus.opcounters.delete
        },
        memory: {
          resident: serverStatus.mem.resident,
          virtual: serverStatus.mem.virtual
        },
        database: {
          collections: collections.length,
          dataSize: dbStats.dataSize,
          storageSize: dbStats.storageSize,
          indexes: dbStats.indexes,
          indexSize: dbStats.indexSize
        },
        collectionCounts: collectionStats,
        sharding: shardingStatus ? {
          enabled: true,
          shards: shardingStatus.shards.length
        } : { enabled: false },
        timestamp: new Date()
      }

      return true
    } catch (error) {
      this.stats.mongodb = {
        status: 'down',
        error: error.message,
        timestamp: new Date()
      }
      return false
    }
  }

  async checkRedisHealth() {
    try {
      // Ping Redis
      const start = Date.now()
      await this.redisClient.ping()
      const pingTime = Date.now() - start

      // Get Redis info
      const info = await this.redisClient.info()
      const infoObj = this.parseRedisInfo(info)

      // Get key count
      const dbSize = await this.redisClient.dbsize()

      // Get memory stats
      const memoryStats = await this.redisClient.info('memory')
      const memoryObj = this.parseRedisInfo(memoryStats)

      this.stats.redis = {
        status: 'healthy',
        pingTime,
        version: infoObj.redis_version,
        uptime: parseInt(infoObj.uptime_in_seconds),
        connections: {
          connected: parseInt(infoObj.connected_clients),
          blocked: parseInt(infoObj.blocked_clients)
        },
        memory: {
          used: parseInt(memoryObj.used_memory),
          peak: parseInt(memoryObj.used_memory_peak),
          rss: parseInt(memoryObj.used_memory_rss)
        },
        stats: {
          totalKeys: dbSize,
          totalCommands: parseInt(infoObj.total_commands_processed),
          opsPerSec: parseFloat(infoObj.instantaneous_ops_per_sec)
        },
        timestamp: new Date()
      }

      return true
    } catch (error) {
      this.stats.redis = {
        status: 'down',
        error: error.message,
        timestamp: new Date()
      }
      return false
    }
  }

  parseRedisInfo(info) {
    const lines = info.split('\r\n')
    const result = {}

    for (const line of lines) {
      if (line && !line.startsWith('#')) {
        const [key, value] = line.split(':')
        if (key && value) {
          result[key] = value
        }
      }
    }

    return result
  }

  async getSystemMetrics() {
    try {
      const response = await axios.get(`${API_URL}/metrics/json`, { timeout: 5000 })
      this.stats.system = {
        ...response.data,
        timestamp: new Date()
      }
    } catch (error) {
      this.stats.system = {
        error: error.message,
        timestamp: new Date()
      }
    }
  }

  printStats() {
    console.clear()
    console.log('='.repeat(80))
    console.log('📊 System Monitor Dashboard')
    console.log('='.repeat(80))
    console.log(`Updated: ${new Date().toLocaleString()}`)
    console.log('='.repeat(80))

    // API Status
    console.log('\n🌐 API Server:')
    console.log(`  Status: ${this.getStatusIcon(this.stats.api.status)} ${this.stats.api.status}`)
    if (this.stats.api.responseTime) {
      console.log(`  Response Time: ${this.stats.api.responseTime}ms`)
      console.log(`  Uptime: ${this.formatUptime(this.stats.api.uptime)}`)
    }

    // MongoDB Status
    console.log('\n🗄️  MongoDB:')
    console.log(`  Status: ${this.getStatusIcon(this.stats.mongodb.status)} ${this.stats.mongodb.status}`)
    if (this.stats.mongodb.connections) {
      console.log(`  Ping Time: ${this.stats.mongodb.pingTime}ms`)
      console.log(`  Connections: ${this.stats.mongodb.connections.current}/${this.stats.mongodb.connections.available}`)
      console.log(`  Collections: ${this.stats.mongodb.database.collections}`)
      console.log(`  Data Size: ${this.formatBytes(this.stats.mongodb.database.dataSize)}`)
      console.log(`  Storage Size: ${this.formatBytes(this.stats.mongodb.database.storageSize)}`)
      
      if (this.stats.mongodb.sharding.enabled) {
        console.log(`  Sharding: ✅ Enabled (${this.stats.mongodb.sharding.shards} shards)`)
      }

      console.log('\n  Collection Counts:')
      for (const [name, count] of Object.entries(this.stats.mongodb.collectionCounts)) {
        console.log(`    ${name}: ${count.toLocaleString()}`)
      }
    }

    // Redis Status
    console.log('\n💾 Redis:')
    console.log(`  Status: ${this.getStatusIcon(this.stats.redis.status)} ${this.stats.redis.status}`)
    if (this.stats.redis.connections) {
      console.log(`  Ping Time: ${this.stats.redis.pingTime}ms`)
      console.log(`  Version: ${this.stats.redis.version}`)
      console.log(`  Uptime: ${this.formatUptime(this.stats.redis.uptime)}`)
      console.log(`  Connections: ${this.stats.redis.connections.connected}`)
      console.log(`  Memory Used: ${this.formatBytes(this.stats.redis.memory.used)}`)
      console.log(`  Total Keys: ${this.stats.redis.stats.totalKeys.toLocaleString()}`)
      console.log(`  Ops/sec: ${this.stats.redis.stats.opsPerSec.toFixed(2)}`)
    }

    // System Metrics
    if (this.stats.system.http) {
      console.log('\n📈 System Metrics:')
      console.log(`  Total Requests: ${this.stats.system.http.requestsTotal.toLocaleString()}`)
      console.log(`  Requests/sec: ${this.stats.system.http.requestRate.toFixed(2)}`)
      console.log(`  Avg Response Time: ${this.stats.system.http.avgDuration.toFixed(2)}ms`)
      
      if (this.stats.system.cache) {
        const hitRate = (this.stats.system.cache.hits / (this.stats.system.cache.hits + this.stats.system.cache.misses) * 100).toFixed(2)
        console.log(`  Cache Hit Rate: ${hitRate}%`)
      }
    }

    console.log('\n' + '='.repeat(80))
    console.log('Press Ctrl+C to stop monitoring')
    console.log('='.repeat(80))
  }

  getStatusIcon(status) {
    const icons = {
      healthy: '✅',
      unhealthy: '⚠️',
      down: '❌'
    }
    return icons[status] || '❓'
  }

  formatBytes(bytes) {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  formatUptime(seconds) {
    const days = Math.floor(seconds / 86400)
    const hours = Math.floor((seconds % 86400) / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    return `${days}d ${hours}h ${minutes}m`
  }

  async monitor() {
    await this.checkAPIHealth()
    await this.checkMongoDBHealth()
    await this.checkRedisHealth()
    await this.getSystemMetrics()
    this.printStats()
  }

  async start() {
    console.log('🚀 Starting System Monitor...\n')
    
    await this.connect()
    
    // Initial check
    await this.monitor()
    
    // Periodic monitoring
    this.interval = setInterval(async () => {
      await this.monitor()
    }, MONITOR_INTERVAL)
  }

  async stop() {
    console.log('\n\n🛑 Stopping System Monitor...')
    
    if (this.interval) {
      clearInterval(this.interval)
    }
    
    if (this.mongoClient) {
      await this.mongoClient.close()
    }
    
    if (this.redisClient) {
      await this.redisClient.quit()
    }
    
    console.log('✅ Monitor stopped')
    process.exit(0)
  }
}

// Start monitoring
const monitor = new SystemMonitor()

monitor.start().catch(error => {
  console.error('❌ Monitor error:', error)
  process.exit(1)
})

// Handle graceful shutdown
process.on('SIGINT', () => monitor.stop())
process.on('SIGTERM', () => monitor.stop())

