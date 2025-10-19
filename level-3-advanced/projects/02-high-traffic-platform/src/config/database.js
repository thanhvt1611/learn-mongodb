const { MongoClient } = require('mongodb')
require('dotenv').config()

class Database {
  constructor() {
    this.client = null
    this.db = null
  }

  async connect() {
    try {
      const uri = process.env.MONGOS_URI || process.env.MONGODB_URI
      
      this.client = new MongoClient(uri, {
        maxPoolSize: parseInt(process.env.CONNECTION_POOL_SIZE) || 100,
        minPoolSize: parseInt(process.env.MIN_POOL_SIZE) || 20,
        maxIdleTimeMS: parseInt(process.env.MAX_IDLE_TIME_MS) || 30000,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: parseInt(process.env.QUERY_TIMEOUT_MS) || 30000,
        retryWrites: true,
        retryReads: true,
        w: 'majority',
        journal: true,
        readPreference: 'primaryPreferred'
      })

      await this.client.connect()
      await this.client.db('admin').command({ ping: 1 })
      
      this.db = this.client.db('hightraffic')
      
      console.log('✅ Connected to MongoDB')
      
      await this.setupIndexes()
      
      return this.db
    } catch (error) {
      console.error('❌ MongoDB connection error:', error)
      throw error
    }
  }

  async setupIndexes() {
    try {
      console.log('Setting up indexes...')

      // Users indexes
      await this.db.collection('users').createIndexes([
        { key: { userId: 1 }, unique: true },
        { key: { username: 1 }, unique: true },
        { key: { email: 1 }, unique: true },
        { key: { status: 1 } },
        { 
          key: { lastActive: -1 },
          partialFilterExpression: { status: 'active' }
        },
        // Covering index for profile queries
        { 
          key: { 
            userId: 1, 
            username: 1, 
            'profile.displayName': 1,
            'profile.avatar': 1 
          }
        }
      ])

      // Posts indexes (will be sharded)
      await this.db.collection('posts').createIndexes([
        { key: { postId: 1 }, unique: true },
        { key: { userId: 1, publishedAt: -1 } },
        { key: { status: 1, publishedAt: -1 } },
        { key: { 'content.hashtags': 1, publishedAt: -1 } },
        { key: { publishedAt: -1 } },
        // Partial index for published posts
        {
          key: { publishedAt: -1, 'engagement.likes': -1 },
          partialFilterExpression: { status: 'published' }
        }
      ])

      // Interactions indexes (will be sharded)
      await this.db.collection('interactions').createIndexes([
        { key: { userId: 1, createdAt: -1 } },
        { key: { targetId: 1, action: 1 } },
        { key: { userId: 1, targetId: 1, action: 1 }, unique: true },
        // TTL index for old interactions
        {
          key: { createdAt: 1 },
          expireAfterSeconds: 7776000  // 90 days
        }
      ])

      // Feed cache indexes
      await this.db.collection('feedCache').createIndexes([
        { key: { userId: 1 }, unique: true },
        { key: { lastUpdated: -1 } },
        // TTL index
        {
          key: { expiresAt: 1 },
          expireAfterSeconds: 0
        }
      ])

      // Sessions indexes
      await this.db.collection('sessions').createIndexes([
        { key: { sessionId: 1 }, unique: true },
        { key: { userId: 1 } },
        { key: { lastActivity: -1 } },
        // TTL index
        {
          key: { expiresAt: 1 },
          expireAfterSeconds: 0
        }
      ])

      console.log('✅ Indexes created successfully')
    } catch (error) {
      console.error('❌ Error creating indexes:', error)
      throw error
    }
  }

  async enableSharding() {
    try {
      console.log('Enabling sharding...')

      const admin = this.client.db('admin')

      // Enable sharding on database
      await admin.command({ enableSharding: 'hightraffic' })

      // Shard posts by userId (hashed for even distribution)
      await admin.command({
        shardCollection: 'hightraffic.posts',
        key: { userId: 'hashed' }
      })

      // Shard interactions by userId
      await admin.command({
        shardCollection: 'hightraffic.interactions',
        key: { userId: 'hashed' }
      })

      console.log('✅ Sharding enabled successfully')
    } catch (error) {
      if (error.codeName === 'AlreadyInitialized') {
        console.log('⚠️  Sharding already enabled')
      } else {
        console.log('⚠️  Sharding not available:', error.message)
      }
    }
  }

  async enableProfiling(level = 1, slowMs = 100) {
    try {
      await this.db.command({
        profile: level,
        slowms: slowMs
      })
      console.log(`✅ Profiling enabled (level: ${level}, slowMs: ${slowMs})`)
    } catch (error) {
      console.error('❌ Error enabling profiling:', error)
    }
  }

  async getSlowQueries(limit = 10) {
    try {
      return await this.db.collection('system.profile')
        .find({ millis: { $gt: 100 } })
        .sort({ ts: -1 })
        .limit(limit)
        .toArray()
    } catch (error) {
      console.error('Error fetching slow queries:', error)
      return []
    }
  }

  async getStats() {
    try {
      const stats = await this.db.stats()
      const serverStatus = await this.client.db('admin').command({ serverStatus: 1 })

      return {
        database: {
          collections: stats.collections,
          dataSize: stats.dataSize,
          indexSize: stats.indexSize,
          storageSize: stats.storageSize
        },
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
        }
      }
    } catch (error) {
      console.error('Error fetching stats:', error)
      return null
    }
  }

  getDb() {
    if (!this.db) {
      throw new Error('Database not connected')
    }
    return this.db
  }

  getClient() {
    if (!this.client) {
      throw new Error('Database not connected')
    }
    return this.client
  }

  async close() {
    if (this.client) {
      await this.client.close()
      console.log('✅ Database connection closed')
    }
  }

  async healthCheck() {
    try {
      await this.client.db('admin').command({ ping: 1 })

      let replicaSetStatus = 'unknown'
      try {
        const status = await this.client.db('admin').command({ replSetGetStatus: 1 })
        const primary = status.members.find(m => m.stateStr === 'PRIMARY')
        replicaSetStatus = primary ? 'healthy' : 'no_primary'
      } catch (error) {
        replicaSetStatus = 'not_replica_set'
      }

      return {
        status: 'healthy',
        replicaSet: replicaSetStatus,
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

const database = new Database()

module.exports = database

