const { MongoClient } = require('mongodb');
require('dotenv').config();

const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017';
const dbName = process.env.DB_NAME || 'social_media';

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
    await db.createCollection('posts');
    await db.createCollection('comments');
    await db.createCollection('likes');
    await db.createCollection('follows');
    console.log('   ✅ Collections created');
    
    // Create indexes
    console.log('\n🔍 Creating indexes...');
    
    // Users indexes
    await db.collection('users').createIndex({ username: 1 }, { unique: true });
    await db.collection('users').createIndex({ email: 1 }, { unique: true });
    await db.collection('users').createIndex({ 'profile.location': '2dsphere' });
    await db.collection('users').createIndex({ createdAt: -1 });
    console.log('   ✅ Users indexes created');
    
    // Posts indexes
    await db.collection('posts').createIndex({ userId: 1, createdAt: -1 });
    await db.collection('posts').createIndex({ tags: 1 });
    await db.collection('posts').createIndex({ content: 'text' });
    await db.collection('posts').createIndex({ location: '2dsphere' });
    await db.collection('posts').createIndex({ createdAt: -1 });
    await db.collection('posts').createIndex({ 'stats.likesCount': -1 });
    console.log('   ✅ Posts indexes created');
    
    // Comments indexes
    await db.collection('comments').createIndex({ postId: 1, createdAt: -1 });
    await db.collection('comments').createIndex({ userId: 1 });
    await db.collection('comments').createIndex({ parentCommentId: 1 });
    console.log('   ✅ Comments indexes created');
    
    // Likes indexes
    await db.collection('likes').createIndex({ targetId: 1, targetType: 1 });
    await db.collection('likes').createIndex({ userId: 1, targetId: 1 }, { unique: true });
    await db.collection('likes').createIndex({ userId: 1 });
    console.log('   ✅ Likes indexes created');
    
    // Follows indexes
    await db.collection('follows').createIndex({ followerId: 1 });
    await db.collection('follows').createIndex({ followingId: 1 });
    await db.collection('follows').createIndex({ followerId: 1, followingId: 1 }, { unique: true });
    console.log('   ✅ Follows indexes created');
    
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
            }
          }
        }
      }
    });
    console.log('   ✅ Users validation created');
    
    await db.command({
      collMod: 'posts',
      validator: {
        $jsonSchema: {
          bsonType: 'object',
          required: ['userId', 'content'],
          properties: {
            userId: {
              bsonType: 'objectId'
            },
            content: {
              bsonType: 'string',
              minLength: 1,
              maxLength: 5000
            }
          }
        }
      }
    });
    console.log('   ✅ Posts validation created');
    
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

