const { MongoClient } = require('mongodb')
require('dotenv').config()

const uri = process.env.MONGOS_URI || process.env.MONGODB_URI || 'mongodb://localhost:27017'

class Monitor {
  constructor() {
    this.client = null
    this.db = null
    this.interval = null
    this.previousStats = null
  }

  async connect() {
    this.client = new MongoClient(uri)
    await this.client.connect()
    this.db = this.client.db('enterprise')
  }

  async getMongoStats() {
    try {
      const serverStatus = await this.client.db('admin').command({ serverStatus: 1 })
      const dbStats = await this.db.stats()

      return {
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
          getmore: serverStatus.opcounters.getmore,
          command: serverStatus.opcounters.command
        },
        memory: {
          resident: serverStatus.mem.resident,
          virtual: serverStatus.mem.virtual,
          mapped: serverStatus.mem.mapped || 0
        },
        network: {
          bytesIn: serverStatus.network.bytesIn,
          bytesOut: serverStatus.network.bytesOut,
          numRequests: serverStatus.network.numRequests
        },
        database: {
          collections: dbStats.collections,
          dataSize: dbStats.dataSize,
          indexSize: dbStats.indexSize,
          storageSize: dbStats.storageSize
        }
      }
    } catch (error) {
      console.error('Error getting MongoDB stats:', error.message)
      return null
    }
  }

  async getOrganizationStats() {
    try {
      const totalOrgs = await this.db.collection('organizations').countDocuments()
      const activeOrgs = await this.db.collection('organizations').countDocuments({ status: 'active' })
      
      const orgsByPlan = await this.db.collection('organizations').aggregate([
        {
          $group: {
            _id: '$plan',
            count: { $sum: 1 }
          }
        }
      ]).toArray()

      return {
        total: totalOrgs,
        active: activeOrgs,
        byPlan: orgsByPlan.reduce((acc, item) => {
          acc[item._id] = item.count
          return acc
        }, {})
      }
    } catch (error) {
      console.error('Error getting organization stats:', error.message)
      return null
    }
  }

  async getUserStats() {
    try {
      const totalUsers = await this.db.collection('users').countDocuments()
      const activeUsers = await this.db.collection('users').countDocuments({ status: 'active' })
      
      const usersByRole = await this.db.collection('users').aggregate([
        {
          $group: {
            _id: '$role',
            count: { $sum: 1 }
          }
        }
      ]).toArray()

      return {
        total: totalUsers,
        active: activeUsers,
        byRole: usersByRole.reduce((acc, item) => {
          acc[item._id] = item.count
          return acc
        }, {})
      }
    } catch (error) {
      console.error('Error getting user stats:', error.message)
      return null
    }
  }

  async getProjectStats() {
    try {
      const totalProjects = await this.db.collection('projects').countDocuments()
      const activeProjects = await this.db.collection('projects').countDocuments({ status: 'active' })

      return {
        total: totalProjects,
        active: activeProjects
      }
    } catch (error) {
      console.error('Error getting project stats:', error.message)
      return null
    }
  }

  async getTaskStats() {
    try {
      const totalTasks = await this.db.collection('tasks').countDocuments()
      
      const tasksByStatus = await this.db.collection('tasks').aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 }
          }
        }
      ]).toArray()

      return {
        total: totalTasks,
        byStatus: tasksByStatus.reduce((acc, item) => {
          acc[item._id] = item.count
          return acc
        }, {})
      }
    } catch (error) {
      console.error('Error getting task stats:', error.message)
      return null
    }
  }

  async getSlowQueries() {
    try {
      return await this.db.collection('system.profile')
        .find({ millis: { $gt: 100 } })
        .sort({ ts: -1 })
        .limit(5)
        .toArray()
    } catch (error) {
      return []
    }
  }

  async getShardingStatus() {
    try {
      const admin = this.client.db('admin')
      const shardStatus = await admin.command({ listShards: 1 })
      
      return {
        enabled: true,
        shards: shardStatus.shards.length
      }
    } catch (error) {
      return {
        enabled: false,
        shards: 0
      }
    }
  }

  calculateRates(current, previous) {
    if (!previous) return null

    const timeDiff = (Date.now() - previous.timestamp) / 1000 // seconds

    return {
      operations: {
        insertRate: ((current.operations.insert - previous.operations.insert) / timeDiff).toFixed(2),
        queryRate: ((current.operations.query - previous.operations.query) / timeDiff).toFixed(2),
        updateRate: ((current.operations.update - previous.operations.update) / timeDiff).toFixed(2),
        deleteRate: ((current.operations.delete - previous.operations.delete) / timeDiff).toFixed(2)
      },
      network: {
        bytesInRate: ((current.network.bytesIn - previous.network.bytesIn) / timeDiff / 1024).toFixed(2),
        bytesOutRate: ((current.network.bytesOut - previous.network.bytesOut) / timeDiff / 1024).toFixed(2)
      }
    }
  }

  formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(2)} MB`
    return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`
  }

  async displayStats() {
    console.clear()
    
    const mongoStats = await this.getMongoStats()
    const orgStats = await this.getOrganizationStats()
    const userStats = await this.getUserStats()
    const projectStats = await this.getProjectStats()
    const taskStats = await this.getTaskStats()
    const slowQueries = await this.getSlowQueries()
    const shardingStatus = await this.getShardingStatus()

    const now = new Date()
    console.log('='.repeat(80))
    console.log(`📊 Enterprise Application Monitor - ${now.toLocaleString()}`)
    console.log('='.repeat(80))

    if (mongoStats) {
      console.log('\n🗄️  MongoDB Statistics:')
      console.log('-'.repeat(80))
      
      // Connections
      console.log('\nConnections:')
      console.log(`  Current: ${mongoStats.connections.current}`)
      console.log(`  Available: ${mongoStats.connections.available}`)
      console.log(`  Total Created: ${mongoStats.connections.totalCreated}`)

      // Operations
      console.log('\nOperations:')
      console.log(`  Insert: ${mongoStats.operations.insert}`)
      console.log(`  Query: ${mongoStats.operations.query}`)
      console.log(`  Update: ${mongoStats.operations.update}`)
      console.log(`  Delete: ${mongoStats.operations.delete}`)
      console.log(`  Command: ${mongoStats.operations.command}`)

      // Rates (if previous stats available)
      if (this.previousStats) {
        const rates = this.calculateRates(mongoStats, this.previousStats)
        if (rates) {
          console.log('\nOperation Rates (per second):')
          console.log(`  Insert: ${rates.operations.insertRate}/s`)
          console.log(`  Query: ${rates.operations.queryRate}/s`)
          console.log(`  Update: ${rates.operations.updateRate}/s`)
          console.log(`  Delete: ${rates.operations.deleteRate}/s`)

          console.log('\nNetwork Rates:')
          console.log(`  In: ${rates.network.bytesInRate} KB/s`)
          console.log(`  Out: ${rates.network.bytesOutRate} KB/s`)
        }
      }

      // Memory
      console.log('\nMemory:')
      console.log(`  Resident: ${mongoStats.memory.resident} MB`)
      console.log(`  Virtual: ${mongoStats.memory.virtual} MB`)

      // Database
      console.log('\nDatabase:')
      console.log(`  Collections: ${mongoStats.database.collections}`)
      console.log(`  Data Size: ${this.formatBytes(mongoStats.database.dataSize)}`)
      console.log(`  Index Size: ${this.formatBytes(mongoStats.database.indexSize)}`)
      console.log(`  Storage Size: ${this.formatBytes(mongoStats.database.storageSize)}`)

      // Store current stats for next iteration
      this.previousStats = {
        ...mongoStats,
        timestamp: Date.now()
      }
    }

    // Sharding status
    console.log('\n🔀 Sharding Status:')
    console.log('-'.repeat(80))
    console.log(`  Enabled: ${shardingStatus.enabled ? '✅ Yes' : '❌ No'}`)
    if (shardingStatus.enabled) {
      console.log(`  Shards: ${shardingStatus.shards}`)
    }

    // Organization statistics
    if (orgStats) {
      console.log('\n🏢 Organization Statistics:')
      console.log('-'.repeat(80))
      console.log(`  Total: ${orgStats.total}`)
      console.log(`  Active: ${orgStats.active}`)
      console.log('  By Plan:')
      Object.entries(orgStats.byPlan).forEach(([plan, count]) => {
        console.log(`    ${plan}: ${count}`)
      })
    }

    // User statistics
    if (userStats) {
      console.log('\n👥 User Statistics:')
      console.log('-'.repeat(80))
      console.log(`  Total: ${userStats.total}`)
      console.log(`  Active: ${userStats.active}`)
      console.log('  By Role:')
      Object.entries(userStats.byRole).forEach(([role, count]) => {
        console.log(`    ${role}: ${count}`)
      })
    }

    // Project statistics
    if (projectStats) {
      console.log('\n📁 Project Statistics:')
      console.log('-'.repeat(80))
      console.log(`  Total: ${projectStats.total}`)
      console.log(`  Active: ${projectStats.active}`)
    }

    // Task statistics
    if (taskStats) {
      console.log('\n✅ Task Statistics:')
      console.log('-'.repeat(80))
      console.log(`  Total: ${taskStats.total}`)
      console.log('  By Status:')
      Object.entries(taskStats.byStatus).forEach(([status, count]) => {
        console.log(`    ${status}: ${count}`)
      })
    }

    // Slow queries
    if (slowQueries.length > 0) {
      console.log('\n⚠️  Slow Queries (> 100ms):')
      console.log('-'.repeat(80))
      slowQueries.forEach((query, index) => {
        console.log(`\n${index + 1}. ${query.op} on ${query.ns}`)
        console.log(`   Duration: ${query.millis}ms`)
        console.log(`   Time: ${new Date(query.ts).toLocaleString()}`)
      })
    }

    // Health indicators
    console.log('\n🏥 Health Indicators:')
    console.log('-'.repeat(80))
    
    const warnings = []
    
    if (mongoStats) {
      if (mongoStats.connections.current / mongoStats.connections.available > 0.8) {
        warnings.push('⚠️  High connection usage (>80%)')
      }
      if (mongoStats.memory.resident > 1000) {
        warnings.push('⚠️  High memory usage (>1GB)')
      }
    }
    
    if (slowQueries.length > 0) {
      warnings.push(`⚠️  ${slowQueries.length} slow queries detected`)
    }

    if (warnings.length > 0) {
      warnings.forEach(w => console.log(`  ${w}`))
    } else {
      console.log('  ✅ All systems healthy')
    }

    console.log('\n' + '='.repeat(80))
    console.log('Press Ctrl+C to stop monitoring')
    console.log('='.repeat(80))
  }

  async start(intervalSeconds = 5) {
    await this.connect()
    console.log('✅ Monitor started\n')

    // Display immediately
    await this.displayStats()

    // Then display at intervals
    this.interval = setInterval(async () => {
      await this.displayStats()
    }, intervalSeconds * 1000)
  }

  async stop() {
    if (this.interval) {
      clearInterval(this.interval)
    }
    if (this.client) {
      await this.client.close()
    }
    console.log('\n✅ Monitor stopped')
  }
}

// Run monitor
if (require.main === module) {
  const monitor = new Monitor()
  
  monitor.start(5).catch(error => {
    console.error('❌ Monitor error:', error)
    process.exit(1)
  })

  // Handle graceful shutdown
  process.on('SIGINT', async () => {
    console.log('\n\nShutting down monitor...')
    await monitor.stop()
    process.exit(0)
  })
}

module.exports = Monitor

