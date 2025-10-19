const { MongoClient } = require('mongodb');
require('dotenv').config();

const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017';
const dbName = process.env.DB_NAME || 'realtime_chat';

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
    await db.collection('users').createIndex({ 'profile.status': 1 });
    await db.collection('users').createIndex({ lastSeen: -1 });

    // Rooms indexes
    await db.collection('rooms').createIndex({ memberIds: 1 });
    await db.collection('rooms').createIndex({ type: 1 });
    await db.collection('rooms').createIndex({ lastMessageAt: -1 });
    await db.collection('rooms').createIndex({ name: 'text' });

    // Messages indexes
    await db.collection('messages').createIndex({ roomId: 1, createdAt: -1 });
    await db.collection('messages').createIndex({ userId: 1 });
    await db.collection('messages').createIndex({ content: 'text' });
    await db.collection('messages').createIndex({ isDeleted: 1, roomId: 1 });

    // RoomMembers indexes
    await db.collection('roomMembers').createIndex({ roomId: 1, userId: 1 }, { unique: true });
    await db.collection('roomMembers').createIndex({ userId: 1 });
    await db.collection('roomMembers').createIndex({ roomId: 1, unreadCount: 1 });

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

