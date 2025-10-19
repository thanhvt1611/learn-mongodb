const { MongoClient } = require('mongodb');
require('dotenv').config();

const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017';
const dbName = process.env.DB_NAME || 'analytics_system';

let client;
let db;

async function connect() {
  try {
    client = new MongoClient(uri, {
      maxPoolSize: 100,
      minPoolSize: 20,
      maxIdleTimeMS: 30000,
      serverSelectionTimeoutMS: 5000
    });

    await client.connect();
    db = client.db(dbName);

    console.log('✅ Connected to MongoDB');
    
    // Create indexes
    await createIndexes();
    
    return db;
  } catch (error) {
    console.error('❌ MongoDB connection error:', error);
    process.exit(1);
  }
}

async function createIndexes() {
  try {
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

    // Users indexes
    await db.collection('users').createIndex({ email: 1 }, { unique: true });
    await db.collection('users').createIndex({ signupDate: -1 });
    await db.collection('users').createIndex({ lastActiveAt: -1 });
    await db.collection('users').createIndex({ 'profile.country': 1 });
    await db.collection('users').createIndex({ 'stats.totalRevenue': -1 });

    // Products indexes
    await db.collection('products').createIndex({ category: 1 });
    await db.collection('products').createIndex({ 'stats.views': -1 });
    await db.collection('products').createIndex({ 'stats.purchases': -1 });
    await db.collection('products').createIndex({ 'stats.revenue': -1 });

    // Purchases indexes
    await db.collection('purchases').createIndex({ userId: 1, purchasedAt: -1 });
    await db.collection('purchases').createIndex({ productId: 1, status: 1 });
    await db.collection('purchases').createIndex({ status: 1, purchasedAt: -1 });
    await db.collection('purchases').createIndex({ purchasedAt: -1 });

    // DailyStats indexes
    await db.collection('dailyStats').createIndex({ date: -1 }, { unique: true });

    console.log('✅ Indexes created');
  } catch (error) {
    console.error('❌ Error creating indexes:', error);
  }
}

function getDb() {
  if (!db) {
    throw new Error('Database not connected');
  }
  return db;
}

function getClient() {
  if (!client) {
    throw new Error('Database client not connected');
  }
  return client;
}

async function close() {
  if (client) {
    await client.close();
    console.log('✅ MongoDB connection closed');
  }
}

module.exports = {
  connect,
  getDb,
  getClient,
  close
};

