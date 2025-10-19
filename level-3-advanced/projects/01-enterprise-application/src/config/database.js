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
        maxPoolSize: parseInt(process.env.CONNECTION_POOL_SIZE) || 50,
        minPoolSize: 10,
        maxIdleTimeMS: 30000,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: parseInt(process.env.QUERY_TIMEOUT_MS) || 30000,
        retryWrites: true,
        retryReads: true,
        w: 'majority',
        journal: true
      })

      await this.client.connect()
      
      // Test connection
      await this.client.db('admin').command({ ping: 1 })
      
      this.db = this.client.db('enterprise')
      
      console.log('✅ Connected to MongoDB')
      
      // Setup indexes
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

      // Organizations indexes
      await this.db.collection('organizations').createIndexes([
        { key: { orgId: 1 }, unique: true },
        { key: { status: 1 } },
        { key: { plan: 1 } },
        { key: { createdAt: -1 } }
      ])

      // Users indexes
      await this.db.collection('users').createIndexes([
        { key: { orgId: 1, email: 1 }, unique: true },
        { key: { orgId: 1, userId: 1 }, unique: true },
        { key: { orgId: 1, role: 1 } },
        { key: { orgId: 1, status: 1 } },
        { key: { orgId: 1, createdAt: -1 } }
      ])

      // Projects indexes
      await this.db.collection('projects').createIndexes([
        { key: { orgId: 1, projectId: 1 }, unique: true },
        { key: { orgId: 1, status: 1 } },
        { key: { orgId: 1, createdAt: -1 } },
        { key: { orgId: 1, 'team': 1 } },
        { 
          key: { orgId: 1, status: 1 },
          partialFilterExpression: { status: { $in: ['active', 'planning'] } }
        }
      ])

      // Tasks indexes
      await this.db.collection('tasks').createIndexes([
        { key: { orgId: 1, taskId: 1 }, unique: true },
        { key: { orgId: 1, projectId: 1 } },
        { key: { orgId: 1, assignedTo: 1, status: 1 } },
        { key: { orgId: 1, status: 1 } },
        { key: { orgId: 1, dueDate: 1 } },
        { key: { orgId: 1, priority: 1 } }
      ])

      // Audit logs indexes
      await this.db.collection('auditLogs').createIndexes([
        { key: { orgId: 1, timestamp: -1 } },
        { key: { orgId: 1, userId: 1 } },
        { key: { orgId: 1, action: 1 } },
        { 
          key: { timestamp: 1 },
          expireAfterSeconds: 7776000  // 90 days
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
      await admin.command({ enableSharding: 'enterprise' })

      // Shard collections
      const collections = ['users', 'projects', 'tasks', 'auditLogs']

      for (const collection of collections) {
        try {
          await admin.command({
            shardCollection: `enterprise.${collection}`,
            key: { orgId: 'hashed' }
          })
          console.log(`✅ Sharded collection: ${collection}`)
        } catch (error) {
          if (error.codeName === 'AlreadyInitialized') {
            console.log(`⚠️  Collection ${collection} already sharded`)
          } else {
            throw error
          }
        }
      }

      console.log('✅ Sharding enabled successfully')
    } catch (error) {
      console.error('❌ Error enabling sharding:', error)
      // Don't throw - sharding might not be available in dev
    }
  }

  async checkShardingStatus() {
    try {
      const admin = this.client.db('admin')
      const status = await admin.command({ listShards: 1 })
      
      console.log('\n📊 Sharding Status:')
      console.log(`Shards: ${status.shards.length}`)
      status.shards.forEach(shard => {
        console.log(`  - ${shard._id}: ${shard.host}`)
      })

      // Check collection distribution
      const config = this.client.db('config')
      const chunks = await config.collection('chunks').aggregate([
        { $match: { ns: /^enterprise\./ } },
        { $group: { _id: '$ns', count: { $sum: 1 } } }
      ]).toArray()

      console.log('\n📦 Chunk Distribution:')
      chunks.forEach(chunk => {
        console.log(`  ${chunk._id}: ${chunk.count} chunks`)
      })
    } catch (error) {
      console.log('⚠️  Sharding not available or not configured')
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
      // Ping database
      await this.client.db('admin').command({ ping: 1 })

      // Check replica set status
      let replicaSetStatus = 'unknown'
      try {
        const status = await this.client.db('admin').command({ replSetGetStatus: 1 })
        const primary = status.members.find(m => m.stateStr === 'PRIMARY')
        replicaSetStatus = primary ? 'healthy' : 'no_primary'
      } catch (error) {
        replicaSetStatus = 'not_replica_set'
      }

      // Check sharding status
      let shardingStatus = 'unknown'
      try {
        const shards = await this.client.db('admin').command({ listShards: 1 })
        shardingStatus = `${shards.shards.length} shards`
      } catch (error) {
        shardingStatus = 'not_sharded'
      }

      return {
        status: 'healthy',
        replicaSet: replicaSetStatus,
        sharding: shardingStatus,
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

// Singleton instance
const database = new Database()

module.exports = database

