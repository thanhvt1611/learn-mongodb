const { MongoClient } = require('mongodb')
require('dotenv').config()

const uri = process.env.MONGOS_URI || 'mongodb://localhost:27017'
const dbName = 'ecommerce'

async function initDatabase() {
  const client = new MongoClient(uri)

  try {
    await client.connect()
    console.log('✅ Connected to MongoDB')

    const admin = client.db('admin')
    const db = client.db(dbName)

    // Enable sharding for database
    console.log('\n📊 Enabling sharding for database...')
    await admin.command({ enableSharding: dbName })
    console.log('✅ Sharding enabled for database')

    // Shard collections
    console.log('\n📊 Sharding collections...')

    // Shard users collection (hashed userId)
    await admin.command({
      shardCollection: `${dbName}.users`,
      key: { userId: 'hashed' }
    })
    console.log('✅ users collection sharded')

    // Shard products collection (hashed categoryId)
    await admin.command({
      shardCollection: `${dbName}.products`,
      key: { categoryId: 'hashed' }
    })
    console.log('✅ products collection sharded')

    // Shard orders collection (hashed userId)
    await admin.command({
      shardCollection: `${dbName}.orders`,
      key: { userId: 'hashed' }
    })
    console.log('✅ orders collection sharded')

    // Shard carts collection (hashed userId)
    await admin.command({
      shardCollection: `${dbName}.carts`,
      key: { userId: 'hashed' }
    })
    console.log('✅ carts collection sharded')

    // Create indexes
    console.log('\n📑 Creating indexes...')

    // Users indexes
    await db.collection('users').createIndexes([
      { key: { userId: 1 }, unique: true, name: 'userId_unique' },
      { key: { email: 1 }, unique: true, name: 'email_unique' },
      { key: { status: 1, createdAt: -1 }, name: 'status_createdAt' },
      { key: { role: 1 }, name: 'role' },
      {
        key: { email: 1 },
        partialFilterExpression: { status: 'active' },
        name: 'active_users_email'
      }
    ])
    console.log('✅ Users indexes created')

    // Products indexes
    await db.collection('products').createIndexes([
      { key: { productId: 1 }, unique: true, name: 'productId_unique' },
      { key: { categoryId: 1, status: 1 }, name: 'category_status' },
      { key: { categoryId: 1, price: 1 }, name: 'category_price' },
      { key: { 'rating.average': -1 }, name: 'rating' },
      { key: { tags: 1 }, name: 'tags' },
      { key: { status: 1, createdAt: -1 }, name: 'status_createdAt' },
      {
        key: { name: 'text', description: 'text' },
        weights: { name: 10, description: 5 },
        name: 'text_search'
      }
    ])
    console.log('✅ Products indexes created')

    // Orders indexes
    await db.collection('orders').createIndexes([
      { key: { orderId: 1 }, unique: true, name: 'orderId_unique' },
      { key: { userId: 1, createdAt: -1 }, name: 'user_orders' },
      { key: { status: 1, createdAt: -1 }, name: 'status_createdAt' },
      { key: { createdAt: -1 }, name: 'createdAt' },
      { key: { 'payment.status': 1 }, name: 'payment_status' }
    ])
    console.log('✅ Orders indexes created')

    // Carts indexes
    await db.collection('carts').createIndexes([
      { key: { userId: 1 }, unique: true, name: 'userId_unique' },
      {
        key: { expiresAt: 1 },
        expireAfterSeconds: 0,
        name: 'ttl_expiration'
      }
    ])
    console.log('✅ Carts indexes created')

    // Reviews indexes
    await db.collection('reviews').createIndexes([
      { key: { reviewId: 1 }, unique: true, name: 'reviewId_unique' },
      { key: { productId: 1, createdAt: -1 }, name: 'product_reviews' },
      { key: { userId: 1 }, name: 'user_reviews' },
      { key: { status: 1 }, name: 'status' }
    ])
    console.log('✅ Reviews indexes created')

    // Create categories collection (reference data, not sharded)
    console.log('\n📁 Creating categories...')
    const categories = [
      { categoryId: 'electronics', name: 'Electronics', slug: 'electronics' },
      { categoryId: 'clothing', name: 'Clothing', slug: 'clothing' },
      { categoryId: 'books', name: 'Books', slug: 'books' },
      { categoryId: 'home', name: 'Home & Garden', slug: 'home-garden' },
      { categoryId: 'sports', name: 'Sports & Outdoors', slug: 'sports-outdoors' },
      { categoryId: 'toys', name: 'Toys & Games', slug: 'toys-games' },
      { categoryId: 'beauty', name: 'Beauty & Personal Care', slug: 'beauty' },
      { categoryId: 'food', name: 'Food & Grocery', slug: 'food-grocery' }
    ]

    await db.collection('categories').insertMany(categories)
    await db.collection('categories').createIndex({ categoryId: 1 }, { unique: true })
    console.log('✅ Categories created')

    // Verify sharding status
    console.log('\n📊 Verifying sharding status...')
    const shardStatus = await admin.command({ listShards: 1 })
    console.log(`✅ Shards: ${shardStatus.shards.length}`)

    // Get collection stats
    console.log('\n📈 Collection stats:')
    const collections = ['users', 'products', 'orders', 'carts', 'reviews']
    for (const collName of collections) {
      const stats = await db.collection(collName).stats()
      console.log(`  ${collName}: ${stats.count} documents, ${stats.nindexes} indexes`)
    }

    console.log('\n✅ Database initialization complete!')
    console.log('\nNext steps:')
    console.log('  1. Run: node scripts/seed-data.js')
    console.log('  2. Run: npm start')

  } catch (error) {
    console.error('❌ Error initializing database:', error)
    process.exit(1)
  } finally {
    await client.close()
  }
}

initDatabase()

