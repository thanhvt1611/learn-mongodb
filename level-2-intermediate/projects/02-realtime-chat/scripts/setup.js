const { MongoClient } = require('mongodb');
require('dotenv').config();

const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017';
const dbName = process.env.DB_NAME || 'realtime_chat';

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
    await db.createCollection('users');
    await db.createCollection('rooms');
    await db.createCollection('messages');
    await db.createCollection('roomMembers');
    console.log('   ✅ Collections created');
    
    // Create indexes
    console.log('\n🔍 Creating indexes...');
    
    // Users indexes
    await db.collection('users').createIndex({ username: 1 }, { unique: true });
    await db.collection('users').createIndex({ email: 1 }, { unique: true });
    await db.collection('users').createIndex({ 'profile.status': 1 });
    await db.collection('users').createIndex({ lastSeen: -1 });
    console.log('   ✅ Users indexes created');
    
    // Rooms indexes
    await db.collection('rooms').createIndex({ memberIds: 1 });
    await db.collection('rooms').createIndex({ type: 1 });
    await db.collection('rooms').createIndex({ lastMessageAt: -1 });
    await db.collection('rooms').createIndex({ name: 'text' });
    console.log('   ✅ Rooms indexes created');
    
    // Messages indexes
    await db.collection('messages').createIndex({ roomId: 1, createdAt: -1 });
    await db.collection('messages').createIndex({ userId: 1 });
    await db.collection('messages').createIndex({ content: 'text' });
    await db.collection('messages').createIndex({ isDeleted: 1, roomId: 1 });
    console.log('   ✅ Messages indexes created');
    
    // RoomMembers indexes
    await db.collection('roomMembers').createIndex({ roomId: 1, userId: 1 }, { unique: true });
    await db.collection('roomMembers').createIndex({ userId: 1 });
    await db.collection('roomMembers').createIndex({ roomId: 1, unreadCount: 1 });
    console.log('   ✅ RoomMembers indexes created');
    
    // Create schema validation
    console.log('\n📋 Creating schema validation...');
    
    await db.command({
      collMod: 'users',
      validator: {
        $jsonSchema: {
          bsonType: 'object',
          required: ['username', 'email', 'passwordHash'],
          properties: {
            username: {
              bsonType: 'string',
              minLength: 3,
              maxLength: 30
            },
            email: {
              bsonType: 'string',
              pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$'
            },
            passwordHash: {
              bsonType: 'string'
            },
            profile: {
              bsonType: 'object',
              properties: {
                status: {
                  enum: ['online', 'offline', 'away']
                }
              }
            }
          }
        }
      }
    });
    console.log('   ✅ Users validation created');
    
    await db.command({
      collMod: 'rooms',
      validator: {
        $jsonSchema: {
          bsonType: 'object',
          required: ['type', 'memberIds'],
          properties: {
            type: {
              enum: ['group', 'direct']
            },
            memberIds: {
              bsonType: 'array',
              minItems: 1
            }
          }
        }
      }
    });
    console.log('   ✅ Rooms validation created');
    
    await db.command({
      collMod: 'messages',
      validator: {
        $jsonSchema: {
          bsonType: 'object',
          required: ['roomId', 'userId', 'content', 'type'],
          properties: {
            roomId: {
              bsonType: 'objectId'
            },
            userId: {
              bsonType: 'objectId'
            },
            content: {
              bsonType: 'string',
              minLength: 1,
              maxLength: 5000
            },
            type: {
              enum: ['text', 'image', 'file']
            }
          }
        }
      }
    });
    console.log('   ✅ Messages validation created');
    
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

