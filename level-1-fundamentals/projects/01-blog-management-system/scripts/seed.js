const { connect, disconnect, getCollection } = require('../src/config/database');
const UserService = require('../src/services/UserService');
const PostService = require('../src/services/PostService');
const CommentService = require('../src/services/CommentService');

async function seed() {
  try {
    console.log('🌱 Seeding database...\n');

    // Connect to database
    await connect();

    // Clear existing data
    console.log('🗑️  Clearing existing data...');
    await getCollection('users').deleteMany({});
    await getCollection('posts').deleteMany({});
    await getCollection('comments').deleteMany({});

    // Create users
    console.log('👥 Creating users...');
    const user1 = await UserService.createUser({
      username: 'john_doe',
      email: 'john@example.com',
      password: 'password123',
      profile: {
        firstName: 'John',
        lastName: 'Doe',
        bio: 'Tech enthusiast'
      }
    });

    const user2 = await UserService.createUser({
      username: 'jane_smith',
      email: 'jane@example.com',
      password: 'password123',
      profile: {
        firstName: 'Jane',
        lastName: 'Smith',
        bio: 'Lifestyle blogger'
      }
    });

    console.log(`✅ Created 2 users`);

    // Create posts
    console.log('📝 Creating posts...');
    const post1 = await PostService.createPost({
      title: 'Getting Started with MongoDB',
      content: 'MongoDB is a popular NoSQL database. In this post, we will explore the basics of MongoDB and how to use it with Node.js. MongoDB stores data in JSON-like documents, which makes it very flexible and easy to work with.',
      excerpt: 'Learn the basics of MongoDB',
      author: user1._id,
      category: 'technology',
      tags: ['mongodb', 'nodejs', 'database'],
      status: 'published'
    });

    const post2 = await PostService.createPost({
      title: 'Advanced MongoDB Queries',
      content: 'In this advanced tutorial, we will explore complex MongoDB queries including aggregation pipelines, text search, and geospatial queries. These techniques will help you build more powerful applications.',
      excerpt: 'Master advanced MongoDB techniques',
      author: user1._id,
      category: 'technology',
      tags: ['mongodb', 'advanced', 'queries'],
      status: 'published'
    });

    const post3 = await PostService.createPost({
      title: 'Healthy Lifestyle Tips',
      content: 'Living a healthy lifestyle requires dedication and consistency. In this post, we share practical tips for maintaining a balanced diet, regular exercise, and mental wellness.',
      excerpt: 'Tips for a healthier you',
      author: user2._id,
      category: 'lifestyle',
      tags: ['health', 'wellness', 'lifestyle'],
      status: 'published'
    });

    console.log(`✅ Created 3 posts`);

    // Create comments
    console.log('💬 Creating comments...');
    await CommentService.addComment({
      content: 'Great post! Very helpful for beginners.',
      author: user2._id,
      post: post1._id
    });

    await CommentService.addComment({
      content: 'Thanks for sharing this knowledge!',
      author: user1._id,
      post: post3._id
    });

    console.log(`✅ Created 2 comments`);

    // Update post views
    console.log('👁️  Updating post views...');
    await PostService.incrementViews(post1._id);
    await PostService.incrementViews(post1._id);
    await PostService.incrementViews(post2._id);

    console.log(`✅ Updated post views`);

    console.log('\n✅ Database seeding completed successfully!');
  } catch (error) {
    console.error('❌ Seed error:', error.message);
    process.exit(1);
  } finally {
    await disconnect();
  }
}

seed();

