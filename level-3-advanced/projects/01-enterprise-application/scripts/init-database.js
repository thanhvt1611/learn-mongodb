const { MongoClient } = require('mongodb')
require('dotenv').config()

const uri = process.env.MONGOS_URI || 'mongodb://localhost:27017'

async function initDatabase() {
  const client = new MongoClient(uri)

  try {
    await client.connect()
    console.log('✅ Connected to MongoDB')

    const admin = client.db('admin')
    const db = client.db('enterprise')

    // 1. Enable sharding on database
    console.log('\n📊 Enabling sharding on database...')
    try {
      await admin.command({ enableSharding: 'enterprise' })
      console.log('✅ Sharding enabled on enterprise database')
    } catch (error) {
      if (error.codeName === 'AlreadyInitialized') {
        console.log('⚠️  Database already sharded')
      } else {
        throw error
      }
    }

    // 2. Create collections
    console.log('\n📦 Creating collections...')
    const collections = ['organizations', 'users', 'projects', 'tasks', 'auditLogs']
    
    for (const collName of collections) {
      try {
        await db.createCollection(collName)
        console.log(`✅ Created collection: ${collName}`)
      } catch (error) {
        if (error.codeName === 'NamespaceExists') {
          console.log(`⚠️  Collection ${collName} already exists`)
        } else {
          throw error
        }
      }
    }

    // 3. Create indexes
    console.log('\n🔍 Creating indexes...')

    // Organizations indexes
    await db.collection('organizations').createIndexes([
      { key: { orgId: 1 }, unique: true, name: 'orgId_unique' },
      { key: { status: 1 }, name: 'status_1' },
      { key: { plan: 1 }, name: 'plan_1' },
      { key: { createdAt: -1 }, name: 'createdAt_-1' }
    ])
    console.log('✅ Organizations indexes created')

    // Users indexes
    await db.collection('users').createIndexes([
      { key: { orgId: 1, email: 1 }, unique: true, name: 'orgId_email_unique' },
      { key: { orgId: 1, userId: 1 }, unique: true, name: 'orgId_userId_unique' },
      { key: { orgId: 1, role: 1 }, name: 'orgId_role' },
      { key: { orgId: 1, status: 1 }, name: 'orgId_status' }
    ])
    console.log('✅ Users indexes created')

    // Projects indexes
    await db.collection('projects').createIndexes([
      { key: { orgId: 1, projectId: 1 }, unique: true, name: 'orgId_projectId_unique' },
      { key: { orgId: 1, status: 1 }, name: 'orgId_status' },
      { key: { orgId: 1, createdAt: -1 }, name: 'orgId_createdAt' },
      { 
        key: { orgId: 1, status: 1 },
        partialFilterExpression: { status: { $in: ['active', 'planning'] } },
        name: 'orgId_status_active_partial'
      }
    ])
    console.log('✅ Projects indexes created')

    // Tasks indexes
    await db.collection('tasks').createIndexes([
      { key: { orgId: 1, taskId: 1 }, unique: true, name: 'orgId_taskId_unique' },
      { key: { orgId: 1, projectId: 1 }, name: 'orgId_projectId' },
      { key: { orgId: 1, assignedTo: 1, status: 1 }, name: 'orgId_assignedTo_status' },
      { key: { orgId: 1, dueDate: 1 }, name: 'orgId_dueDate' }
    ])
    console.log('✅ Tasks indexes created')

    // Audit logs indexes
    await db.collection('auditLogs').createIndexes([
      { key: { orgId: 1, timestamp: -1 }, name: 'orgId_timestamp' },
      { key: { orgId: 1, userId: 1 }, name: 'orgId_userId' },
      { 
        key: { timestamp: 1 },
        expireAfterSeconds: 7776000,  // 90 days
        name: 'timestamp_ttl'
      }
    ])
    console.log('✅ Audit logs indexes created')

    // 4. Shard collections
    console.log('\n🔀 Sharding collections...')
    const shardeCollections = ['users', 'projects', 'tasks', 'auditLogs']

    for (const collName of shardeCollections) {
      try {
        await admin.command({
          shardCollection: `enterprise.${collName}`,
          key: { orgId: 'hashed' }
        })
        console.log(`✅ Sharded collection: ${collName}`)
      } catch (error) {
        if (error.codeName === 'AlreadyInitialized') {
          console.log(`⚠️  Collection ${collName} already sharded`)
        } else {
          throw error
        }
      }
    }

    // 5. Verify sharding status
    console.log('\n📊 Sharding Status:')
    const shardStatus = await admin.command({ listShards: 1 })
    console.log(`Shards: ${shardStatus.shards.length}`)
    shardStatus.shards.forEach(shard => {
      console.log(`  - ${shard._id}: ${shard.host}`)
    })

    // Check chunk distribution
    const config = client.db('config')
    const chunks = await config.collection('chunks').aggregate([
      { $match: { ns: /^enterprise\./ } },
      { $group: { _id: '$ns', count: { $sum: 1 } } }
    ]).toArray()

    console.log('\n📦 Chunk Distribution:')
    chunks.forEach(chunk => {
      console.log(`  ${chunk._id}: ${chunk.count} chunks`)
    })

    console.log('\n✅ Database initialization complete!')
    console.log('\nNext steps:')
    console.log('  1. Run: node scripts/seed-data.js (to add sample data)')
    console.log('  2. Run: npm start (to start the application)')

  } catch (error) {
    console.error('❌ Error initializing database:', error)
    process.exit(1)
  } finally {
    await client.close()
  }
}

// Run initialization
initDatabase()

