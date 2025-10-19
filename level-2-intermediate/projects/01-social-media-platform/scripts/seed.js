const { MongoClient, ObjectId } = require('mongodb');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017';
const dbName = process.env.DB_NAME || 'social_media';

async function seed() {
  const client = new MongoClient(uri);
  
  try {
    await client.connect();
    console.log('✅ Connected to MongoDB');
    
    const db = client.db(dbName);
    
    // Clear existing data
    console.log('\n🗑️  Clearing existing data...');
    await db.collection('users').deleteMany({});
    await db.collection('posts').deleteMany({});
    await db.collection('comments').deleteMany({});
    await db.collection('likes').deleteMany({});
    await db.collection('follows').deleteMany({});
    
    // Create users
    console.log('\n👥 Creating users...');
    const passwordHash = await bcrypt.hash('password123', 10);
    
    const users = [
      {
        _id: new ObjectId(),
        username: 'john_doe',
        email: 'john@example.com',
        passwordHash,
        profile: {
          firstName: 'John',
          lastName: 'Doe',
          bio: 'Software engineer passionate about MongoDB',
          avatar: 'https://i.pravatar.cc/150?img=1',
          location: {
            type: 'Point',
            coordinates: [-73.97, 40.77]  // New York
          }
        },
        followerIds: [],
        followingIds: [],
        stats: {
          postsCount: 0,
          followersCount: 0,
          followingCount: 0
        },
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        _id: new ObjectId(),
        username: 'jane_smith',
        email: 'jane@example.com',
        passwordHash,
        profile: {
          firstName: 'Jane',
          lastName: 'Smith',
          bio: 'Full-stack developer | Tech enthusiast',
          avatar: 'https://i.pravatar.cc/150?img=2',
          location: {
            type: 'Point',
            coordinates: [-118.24, 34.05]  // Los Angeles
          }
        },
        followerIds: [],
        followingIds: [],
        stats: {
          postsCount: 0,
          followersCount: 0,
          followingCount: 0
        },
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        _id: new ObjectId(),
        username: 'bob_wilson',
        email: 'bob@example.com',
        passwordHash,
        profile: {
          firstName: 'Bob',
          lastName: 'Wilson',
          bio: 'Database architect | MongoDB expert',
          avatar: 'https://i.pravatar.cc/150?img=3',
          location: {
            type: 'Point',
            coordinates: [-122.42, 37.77]  // San Francisco
          }
        },
        followerIds: [],
        followingIds: [],
        stats: {
          postsCount: 0,
          followersCount: 0,
          followingCount: 0
        },
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];
    
    await db.collection('users').insertMany(users);
    console.log(`   ✅ Created ${users.length} users`);
    
    // Create follows
    console.log('\n🔗 Creating follows...');
    const follows = [
      {
        _id: new ObjectId(),
        followerId: users[0]._id,
        followingId: users[1]._id,
        createdAt: new Date()
      },
      {
        _id: new ObjectId(),
        followerId: users[0]._id,
        followingId: users[2]._id,
        createdAt: new Date()
      },
      {
        _id: new ObjectId(),
        followerId: users[1]._id,
        followingId: users[0]._id,
        createdAt: new Date()
      }
    ];
    
    await db.collection('follows').insertMany(follows);
    console.log(`   ✅ Created ${follows.length} follows`);
    
    // Create posts
    console.log('\n📝 Creating posts...');
    const posts = [
      {
        _id: new ObjectId(),
        userId: users[0]._id,
        content: 'Just learned about MongoDB aggregation pipelines! 🚀 #mongodb #database',
        images: ['https://picsum.photos/800/600?random=1'],
        tags: ['mongodb', 'database'],
        location: {
          type: 'Point',
          coordinates: [-73.97, 40.77]
        },
        stats: {
          likesCount: 0,
          commentsCount: 0,
          sharesCount: 0
        },
        createdAt: new Date(Date.now() - 3600000),
        updatedAt: new Date(Date.now() - 3600000)
      },
      {
        _id: new ObjectId(),
        userId: users[1]._id,
        content: 'Building a social media platform with Node.js and MongoDB 💻 #nodejs #webdev',
        images: ['https://picsum.photos/800/600?random=2'],
        tags: ['nodejs', 'webdev'],
        location: {
          type: 'Point',
          coordinates: [-118.24, 34.05]
        },
        stats: {
          likesCount: 0,
          commentsCount: 0,
          sharesCount: 0
        },
        createdAt: new Date(Date.now() - 7200000),
        updatedAt: new Date(Date.now() - 7200000)
      },
      {
        _id: new ObjectId(),
        userId: users[2]._id,
        content: 'Schema design patterns in MongoDB are fascinating! 📊 #mongodb #architecture',
        images: [],
        tags: ['mongodb', 'architecture'],
        location: {
          type: 'Point',
          coordinates: [-122.42, 37.77]
        },
        stats: {
          likesCount: 0,
          commentsCount: 0,
          sharesCount: 0
        },
        createdAt: new Date(Date.now() - 10800000),
        updatedAt: new Date(Date.now() - 10800000)
      }
    ];
    
    await db.collection('posts').insertMany(posts);
    console.log(`   ✅ Created ${posts.length} posts`);
    
    // Create comments
    console.log('\n💬 Creating comments...');
    const comments = [
      {
        _id: new ObjectId(),
        postId: posts[0]._id,
        userId: users[1]._id,
        content: 'Great post! I love aggregation pipelines too!',
        parentCommentId: null,
        likesCount: 0,
        createdAt: new Date(Date.now() - 3000000),
        updatedAt: new Date(Date.now() - 3000000)
      },
      {
        _id: new ObjectId(),
        postId: posts[0]._id,
        userId: users[2]._id,
        content: 'Thanks for sharing!',
        parentCommentId: null,
        likesCount: 0,
        createdAt: new Date(Date.now() - 2400000),
        updatedAt: new Date(Date.now() - 2400000)
      }
    ];
    
    await db.collection('comments').insertMany(comments);
    console.log(`   ✅ Created ${comments.length} comments`);
    
    // Create likes
    console.log('\n❤️  Creating likes...');
    const likes = [
      {
        _id: new ObjectId(),
        userId: users[1]._id,
        targetId: posts[0]._id,
        targetType: 'post',
        createdAt: new Date(Date.now() - 2000000)
      },
      {
        _id: new ObjectId(),
        userId: users[2]._id,
        targetId: posts[0]._id,
        targetType: 'post',
        createdAt: new Date(Date.now() - 1800000)
      }
    ];
    
    await db.collection('likes').insertMany(likes);
    console.log(`   ✅ Created ${likes.length} likes`);
    
    // Update stats
    console.log('\n📊 Updating stats...');
    for (const post of posts) {
      const likesCount = await db.collection('likes').countDocuments({ targetId: post._id });
      const commentsCount = await db.collection('comments').countDocuments({ postId: post._id });
      
      await db.collection('posts').updateOne(
        { _id: post._id },
        { $set: { 'stats.likesCount': likesCount, 'stats.commentsCount': commentsCount } }
      );
    }
    
    for (const user of users) {
      const postsCount = await db.collection('posts').countDocuments({ userId: user._id });
      const followersCount = await db.collection('follows').countDocuments({ followingId: user._id });
      const followingCount = await db.collection('follows').countDocuments({ followerId: user._id });
      
      await db.collection('users').updateOne(
        { _id: user._id },
        { $set: { 'stats.postsCount': postsCount, 'stats.followersCount': followersCount, 'stats.followingCount': followingCount } }
      );
    }
    console.log('   ✅ Stats updated');
    
    console.log('\n✅ Seed completed successfully!');
    console.log('\n📝 Sample data:');
    console.log(`   Users: ${users.length}`);
    console.log(`   Posts: ${posts.length}`);
    console.log(`   Comments: ${comments.length}`);
    console.log(`   Likes: ${likes.length}`);
    console.log(`   Follows: ${follows.length}`);
    console.log('\n🔐 Login credentials:');
    console.log('   Email: john@example.com');
    console.log('   Password: password123');
    
  } catch (error) {
    console.error('❌ Seed error:', error);
    process.exit(1);
  } finally {
    await client.close();
  }
}

seed();

