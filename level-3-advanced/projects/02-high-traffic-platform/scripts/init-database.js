const { MongoClient } = require('mongodb')
require('dotenv').config()

const uri = process.env.MONGOS_URI || process.env.MONGODB_URI || 'mongodb://localhost:27017'

async function initDatabase() {
  const client = new MongoClient(uri)

  try {
    await client.connect()
    console.log('✅ Connected to MongoDB')

    const admin = client.db('admin')
    const db = client.db('hightraffic')

    // 1. Enable sharding on database
    console.log('\n📊 Enabling sharding...')
    try {
      await admin.command({ enableSharding: 'hightraffic' })
      console.log('✅ Sharding enabled')
    } catch (error) {
      if (error.codeName === 'AlreadyInitialized') {
        console.log('⚠️  Database already sharded')
      } else {
        console.log('⚠️  Sharding not available:', error.message)
      }
    }

    // 2. Create collections
    console.log('\n📦 Creating collections...')
    const collections = ['users', 'posts', 'interactions', 'feedCache', 'sessions']
    
    for (const collName of collections) {
      try {
        await db.createCollection(collName)
        console.log(`✅ Created collection: ${collName}`)
      } catch (error) {
        if (error.codeName === 'NamespaceExists') {
          console.log(`⚠️  Collection ${collName} already exists`)
        }
      }
    }

    // 3. Create indexes
    console.log('\n🔍 Creating indexes...')

    // Users indexes
    await db.collection('users').createIndexes([
      { key: { userId: 1 }, unique: true, name: 'userId_unique' },
      { key: { username: 1 }, unique: true, name: 'username_unique' },
      { key: { email: 1 }, unique: true, name: 'email_unique' },
      { key: { status: 1 }, name: 'status_1' },
      { 
        key: { lastActive: -1 },
        partialFilterExpression: { status: 'active' },
        name: 'lastActive_active_partial'
      },
      // Covering index
      { 
        key: { 
          userId: 1, 
          username: 1, 
          'profile.displayName': 1,
          'profile.avatar': 1 
        },
        name: 'profile_covering'
      }
    ])
    console.log('✅ Users indexes created')

    // Posts indexes
    await db.collection('posts').createIndexes([
      { key: { postId: 1 }, unique: true, name: 'postId_unique' },
      { key: { userId: 1, publishedAt: -1 }, name: 'userId_publishedAt' },
      { key: { status: 1, publishedAt: -1 }, name: 'status_publishedAt' },
      { key: { 'content.hashtags': 1, publishedAt: -1 }, name: 'hashtags_publishedAt' },
      { key: { publishedAt: -1 }, name: 'publishedAt_-1' },
      {
        key: { publishedAt: -1, 'engagement.likes': -1 },
        partialFilterExpression: { status: 'published' },
        name: 'trending_partial'
      }
    ])
    console.log('✅ Posts indexes created')

    // Interactions indexes
    await db.collection('interactions').createIndexes([
      { key: { userId: 1, createdAt: -1 }, name: 'userId_createdAt' },
      { key: { targetId: 1, action: 1 }, name: 'targetId_action' },
      { key: { userId: 1, targetId: 1, action: 1 }, unique: true, name: 'unique_interaction' },
      {
        key: { createdAt: 1 },
        expireAfterSeconds: 7776000,  // 90 days
        name: 'createdAt_ttl'
      }
    ])
    console.log('✅ Interactions indexes created')

    // Feed cache indexes
    await db.collection('feedCache').createIndexes([
      { key: { userId: 1 }, unique: true, name: 'userId_unique' },
      { key: { lastUpdated: -1 }, name: 'lastUpdated_-1' },
      {
        key: { expiresAt: 1 },
        expireAfterSeconds: 0,
        name: 'expiresAt_ttl'
      }
    ])
    console.log('✅ Feed cache indexes created')

    // Sessions indexes
    await db.collection('sessions').createIndexes([
      { key: { sessionId: 1 }, unique: true, name: 'sessionId_unique' },
      { key: { userId: 1 }, name: 'userId_1' },
      { key: { lastActivity: -1 }, name: 'lastActivity_-1' },
      {
        key: { expiresAt: 1 },
        expireAfterSeconds: 0,
        name: 'expiresAt_ttl'
      }
    ])
    console.log('✅ Sessions indexes created')

    // 4. Shard collections
    console.log('\n🔀 Sharding collections...')
    const shardedCollections = [
      { name: 'posts', key: { userId: 'hashed' } },
      { name: 'interactions', key: { userId: 'hashed' } }
    ]

    for (const { name, key } of shardedCollections) {
      try {
        await admin.command({
          shardCollection: `hightraffic.${name}`,
          key: key
        })
        console.log(`✅ Sharded collection: ${name}`)
      } catch (error) {
        if (error.codeName === 'AlreadyInitialized') {
          console.log(`⚠️  Collection ${name} already sharded`)
        } else {
          console.log(`⚠️  Could not shard ${name}:`, error.message)
        }
      }
    }

    // 5. Verify setup
    console.log('\n📊 Database Setup Summary:')
    const stats = await db.stats()
    console.log(`Collections: ${stats.collections}`)
    console.log(`Data Size: ${(stats.dataSize / 1024 / 1024).toFixed(2)} MB`)
    console.log(`Index Size: ${(stats.indexSize / 1024 / 1024).toFixed(2)} MB`)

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

initDatabase()

