const { MongoClient } = require('mongodb');
require('dotenv').config();

const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017';
const dbName = process.env.DB_NAME || 'social_media';

let client;
let db;

async function connect() {
  try {
    client = new MongoClient(uri, {
      maxPoolSize: 50,
      minPoolSize: 10,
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
    // Users indexes
    await db.collection('users').createIndex({ username: 1 }, { unique: true });
    await db.collection('users').createIndex({ email: 1 }, { unique: true });
    await db.collection('users').createIndex({ 'profile.location': '2dsphere' });
    await db.collection('users').createIndex({ createdAt: -1 });

    // Posts indexes
    await db.collection('posts').createIndex({ userId: 1, createdAt: -1 });
    await db.collection('posts').createIndex({ tags: 1 });
    await db.collection('posts').createIndex({ content: 'text' });
    await db.collection('posts').createIndex({ location: '2dsphere' });
    await db.collection('posts').createIndex({ createdAt: -1 });
    await db.collection('posts').createIndex({ 'stats.likesCount': -1 });

    // Comments indexes
    await db.collection('comments').createIndex({ postId: 1, createdAt: -1 });
    await db.collection('comments').createIndex({ userId: 1 });
    await db.collection('comments').createIndex({ parentCommentId: 1 });

    // Likes indexes
    await db.collection('likes').createIndex({ targetId: 1, targetType: 1 });
    await db.collection('likes').createIndex({ userId: 1, targetId: 1 }, { unique: true });
    await db.collection('likes').createIndex({ userId: 1 });

    // Follows indexes
    await db.collection('follows').createIndex({ followerId: 1 });
    await db.collection('follows').createIndex({ followingId: 1 });
    await db.collection('follows').createIndex({ followerId: 1, followingId: 1 }, { unique: true });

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

async function close() {
  if (client) {
    await client.close();
    console.log('✅ MongoDB connection closed');
  }
}

module.exports = {
  connect,
  getDb,
  close
};

