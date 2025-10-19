const { MongoClient } = require('mongodb');
require('dotenv').config();

let client = null;
let db = null;

/**
 * Connect to MongoDB
 */
async function connect() {
  try {
    const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017';
    const dbName = process.env.DB_NAME || 'blog_db';

    client = new MongoClient(uri, {
      maxPoolSize: 10,
      minPoolSize: 2,
      maxIdleTimeMS: 30000
    });

    await client.connect();
    db = client.db(dbName);

    console.log('✅ Connected to MongoDB');
    return db;
  } catch (error) {
    console.error('❌ MongoDB connection error:', error.message);
    throw error;
  }
}

/**
 * Get database instance
 */
function getDb() {
  if (!db) {
    throw new Error('Database not connected. Call connect() first.');
  }
  return db;
}

/**
 * Get collection
 */
function getCollection(name) {
  return getDb().collection(name);
}

/**
 * Disconnect from MongoDB
 */
async function disconnect() {
  try {
    if (client) {
      await client.close();
      console.log('✅ Disconnected from MongoDB');
    }
  } catch (error) {
    console.error('❌ Disconnect error:', error.message);
    throw error;
  }
}

/**
 * Create indexes
 */
async function createIndexes() {
  try {
    const db = getDb();

    // Users indexes
    await db.collection('users').createIndex({ username: 1 }, { unique: true });
    await db.collection('users').createIndex({ email: 1 }, { unique: true });
    await db.collection('users').createIndex({ status: 1 });

    // Posts indexes
    await db.collection('posts').createIndex({ slug: 1 }, { unique: true });
    await db.collection('posts').createIndex({ author: 1 });
    await db.collection('posts').createIndex({ category: 1 });
    await db.collection('posts').createIndex({ status: 1, createdAt: -1 });
    await db.collection('posts').createIndex({ tags: 1 });

    // Comments indexes
    await db.collection('comments').createIndex({ post: 1 });
    await db.collection('comments').createIndex({ author: 1 });

    console.log('✅ Indexes created successfully');
  } catch (error) {
    console.error('❌ Index creation error:', error.message);
    throw error;
  }
}

module.exports = {
  connect,
  disconnect,
  getDb,
  getCollection,
  createIndexes
};

