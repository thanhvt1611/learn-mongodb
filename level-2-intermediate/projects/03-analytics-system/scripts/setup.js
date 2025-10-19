const { MongoClient } = require('mongodb');
require('dotenv').config();

const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017';
const dbName = process.env.DB_NAME || 'analytics_system';

async function setup() {
  const client = new MongoClient(uri);
  
  try {
    await client.connect();
    console.log('✅ Connected to MongoDB');
    
    const db = client.db(dbName);
    
    // Drop existing collections
    console.log('\n🗑️  Dropping existing collections...');
    const collections = await db.listCollections().toArray();
    for (const collection of collections) {
      await db.collection(collection.name).drop();
      console.log(`   Dropped: ${collection.name}`);
    }
    
    // Create collections
    console.log('\n📦 Creating collections...');
    await db.createCollection('events');
    await db.createCollection('users');
    await db.createCollection('products');
    await db.createCollection('purchases');
    await db.createCollection('dailyStats');
    console.log('   ✅ Collections created');
    
    // Create indexes
    console.log('\n🔍 Creating indexes...');
    
    // Events indexes (Time-series)
    await db.collection('events').createIndex({ timestamp: -1 });
    await db.collection('events').createIndex({ eventType: 1, timestamp: -1 });
    await db.collection('events').createIndex({ userId: 1, timestamp: -1 });
    await db.collection('events').createIndex({ sessionId: 1 });
    await db.collection('events').createIndex({ 'properties.country': 1, timestamp: -1 });
    await db.collection('events').createIndex({ 'properties.device': 1, timestamp: -1 });
    await db.collection('events').createIndex({ 'properties.page': 1, timestamp: -1 });
    
    // TTL index for auto-deletion (1 year)
    const retentionDays = parseInt(process.env.EVENT_RETENTION_DAYS) || 365;
    await db.collection('events').createIndex(
      { createdAt: 1 },
      { expireAfterSeconds: retentionDays * 24 * 60 * 60 }
    );
    console.log('   ✅ Events indexes created');
    
    // Users indexes
    await db.collection('users').createIndex({ email: 1 }, { unique: true });
    await db.collection('users').createIndex({ signupDate: -1 });
    await db.collection('users').createIndex({ lastActiveAt: -1 });
    await db.collection('users').createIndex({ 'profile.country': 1 });
    await db.collection('users').createIndex({ 'stats.totalRevenue': -1 });
    console.log('   ✅ Users indexes created');
    
    // Products indexes
    await db.collection('products').createIndex({ category: 1 });
    await db.collection('products').createIndex({ 'stats.views': -1 });
    await db.collection('products').createIndex({ 'stats.purchases': -1 });
    await db.collection('products').createIndex({ 'stats.revenue': -1 });
    console.log('   ✅ Products indexes created');
    
    // Purchases indexes
    await db.collection('purchases').createIndex({ userId: 1, purchasedAt: -1 });
    await db.collection('purchases').createIndex({ productId: 1, status: 1 });
    await db.collection('purchases').createIndex({ status: 1, purchasedAt: -1 });
    await db.collection('purchases').createIndex({ purchasedAt: -1 });
    console.log('   ✅ Purchases indexes created');
    
    // DailyStats indexes
    await db.collection('dailyStats').createIndex({ date: -1 }, { unique: true });
    console.log('   ✅ DailyStats indexes created');
    
    // Create schema validation
    console.log('\n📋 Creating schema validation...');
    
    await db.command({
      collMod: 'events',
      validator: {
        $jsonSchema: {
          bsonType: 'object',
          required: ['eventType', 'userId', 'timestamp'],
          properties: {
            eventType: {
              enum: ['page_view', 'click', 'purchase', 'signup']
            },
            userId: {
              bsonType: 'objectId'
            },
            timestamp: {
              bsonType: 'date'
            }
          }
        }
      }
    });
    console.log('   ✅ Events validation created');
    
    await db.command({
      collMod: 'users',
      validator: {
        $jsonSchema: {
          bsonType: 'object',
          required: ['email', 'signupDate'],
          properties: {
            email: {
              bsonType: 'string',
              pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$'
            },
            signupDate: {
              bsonType: 'date'
            }
          }
        }
      }
    });
    console.log('   ✅ Users validation created');
    
    await db.command({
      collMod: 'purchases',
      validator: {
        $jsonSchema: {
          bsonType: 'object',
          required: ['userId', 'productId', 'total', 'status'],
          properties: {
            userId: {
              bsonType: 'objectId'
            },
            productId: {
              bsonType: 'objectId'
            },
            total: {
              bsonType: 'number',
              minimum: 0
            },
            status: {
              enum: ['pending', 'completed', 'cancelled']
            }
          }
        }
      }
    });
    console.log('   ✅ Purchases validation created');
    
    console.log('\n✅ Setup completed successfully!');
    console.log('\n📝 Next steps:');
    console.log('   1. Run: npm run seed (to add sample data)');
    console.log('   2. Run: npm start (to start the server)');
    
  } catch (error) {
    console.error('❌ Setup error:', error);
    process.exit(1);
  } finally {
    await client.close();
  }
}

setup();

