const { MongoClient } = require('mongodb')
const logger = require('../utils/logger')

const uri = process.env.MONGOS_URI || process.env.MONGODB_URI || 'mongodb://localhost:27017/ecommerce'

const options = {
  maxPoolSize: parseInt(process.env.CONNECTION_POOL_SIZE) || 100,
  minPoolSize: parseInt(process.env.CONNECTION_POOL_MIN) || 10,
  maxIdleTimeMS: 30000,
  serverSelectionTimeoutMS: 5000,
  socketTimeoutMS: 45000,
  retryWrites: true,
  retryReads: true,
  w: 'majority',
  readPreference: 'primaryPreferred',
  compressors: ['zlib']
}

class Database {
  constructor() {
    this.client = null
    this.db = null
    this.isConnected = false
  }

  async connect() {
    try {
      this.client = new MongoClient(uri, options)
      await this.client.connect()
      
      this.db = this.client.db()
      this.isConnected = true

      logger.info('MongoDB connected successfully')
      logger.info(`Database: ${this.db.databaseName}`)

      // Setup indexes
      await this.setupIndexes()

      // Setup change streams (if needed)
      // await this.setupChangeStreams()

      return this.db
    } catch (error) {
      logger.error('MongoDB connection error:', error)
      throw error
    }
  }

  async disconnect() {
    try {
      if (this.client) {
        await this.client.close()
        this.isConnected = false
        logger.info('MongoDB disconnected')
      }
    } catch (error) {
      logger.error('MongoDB disconnect error:', error)
      throw error
    }
  }

  async setupIndexes() {
    try {
      logger.info('Setting up indexes...')

      // Users collection indexes
      await this.db.collection('users').createIndexes([
        { key: { userId: 1 }, unique: true },
        { key: { email: 1 }, unique: true },
        { key: { status: 1, createdAt: -1 } },
        { key: { role: 1 } },
        { 
          key: { email: 1 },
          partialFilterExpression: { status: 'active' }
        }
      ])

      // Products collection indexes
      await this.db.collection('products').createIndexes([
        { key: { productId: 1 }, unique: true },
        { key: { categoryId: 1, status: 1 } },
        { key: { categoryId: 1, price: 1 } },
        { key: { 'rating.average': -1 } },
        { key: { tags: 1 } },
        { key: { status: 1, createdAt: -1 } },
        {
          key: { name: 'text', description: 'text' },
          weights: { name: 10, description: 5 }
        }
      ])

      // Orders collection indexes
      await this.db.collection('orders').createIndexes([
        { key: { orderId: 1 }, unique: true },
        { key: { userId: 1, createdAt: -1 } },
        { key: { status: 1, createdAt: -1 } },
        { key: { createdAt: -1 } },
        { key: { 'payment.status': 1 } }
      ])

      // Carts collection indexes
      await this.db.collection('carts').createIndexes([
        { key: { userId: 1 }, unique: true },
        {
          key: { expiresAt: 1 },
          expireAfterSeconds: 0
        }
      ])

      // Reviews collection indexes
      await this.db.collection('reviews').createIndexes([
        { key: { reviewId: 1 }, unique: true },
        { key: { productId: 1, createdAt: -1 } },
        { key: { userId: 1 } },
        { key: { status: 1 } }
      ])

      logger.info('✅ Indexes created successfully')
    } catch (error) {
      logger.error('Error creating indexes:', error)
      throw error
    }
  }

  async healthCheck() {
    try {
      if (!this.isConnected || !this.client) {
        return {
          status: 'unhealthy',
          message: 'Not connected to database'
        }
      }

      // Ping database
      await this.client.db('admin').command({ ping: 1 })

      // Get server status
      const serverStatus = await this.client.db('admin').command({ serverStatus: 1 })

      return {
        status: 'healthy',
        connections: {
          current: serverStatus.connections.current,
          available: serverStatus.connections.available
        },
        uptime: serverStatus.uptime,
        version: serverStatus.version
      }
    } catch (error) {
      logger.error('Health check failed:', error)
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
      await this.client.db('admin').command({ ping: 1 })
      return true
    } catch (error) {
      return false
    }
  }

  async getStats() {
    try {
      const dbStats = await this.db.stats()
      const serverStatus = await this.client.db('admin').command({ serverStatus: 1 })

      return {
        database: {
          name: this.db.databaseName,
          collections: dbStats.collections,
          dataSize: dbStats.dataSize,
          indexSize: dbStats.indexSize,
          storageSize: dbStats.storageSize,
          objects: dbStats.objects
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
          delete: serverStatus.opcounters.delete,
          command: serverStatus.opcounters.command
        },
        memory: {
          resident: serverStatus.mem.resident,
          virtual: serverStatus.mem.virtual
        }
      }
    } catch (error) {
      logger.error('Error getting database stats:', error)
      throw error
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
      throw new Error('Database client not initialized')
    }
    return this.client
  }
}

// Create singleton instance
const database = new Database()

module.exports = database

