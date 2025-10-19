const { MongoClient } = require('mongodb')
const bcrypt = require('bcrypt')
require('dotenv').config()

const uri = process.env.MONGOS_URI || process.env.MONGODB_URI || 'mongodb://localhost:27017'

// Configuration
const CONFIG = {
  users: 10000,
  postsPerUser: { min: 5, max: 50 },
  interactionsPerUser: { min: 10, max: 100 }
}

// Helper functions
function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function randomElement(array) {
  return array[Math.floor(Math.random() * array.length)]
}

function randomDate(start, end) {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()))
}

const SAMPLE_NAMES = [
  'John', 'Jane', 'Mike', 'Sarah', 'David', 'Emily', 'Chris', 'Lisa',
  'Tom', 'Anna', 'James', 'Mary', 'Robert', 'Linda', 'Michael', 'Patricia'
]

const SAMPLE_CONTENT = [
  'Just finished an amazing project! 🚀',
  'Learning something new every day 📚',
  'Beautiful sunset today 🌅',
  'Coffee time ☕',
  'Working on exciting features 💻',
  'Great meeting with the team today!',
  'Feeling productive 💪',
  'Weekend vibes 🎉',
  'New blog post coming soon!',
  'Grateful for this community ❤️'
]

const HASHTAGS = [
  'tech', 'coding', 'mongodb', 'nodejs', 'javascript', 'webdev',
  'programming', 'developer', 'software', 'learning', 'productivity',
  'motivation', 'inspiration', 'lifestyle', 'travel', 'food'
]

async function seedData() {
  const client = new MongoClient(uri)

  try {
    await client.connect()
    console.log('✅ Connected to MongoDB')

    const db = client.db('hightraffic')

    // Clear existing data
    console.log('\n🗑️  Clearing existing data...')
    await db.collection('users').deleteMany({})
    await db.collection('posts').deleteMany({})
    await db.collection('interactions').deleteMany({})
    await db.collection('feedCache').deleteMany({})
    await db.collection('sessions').deleteMany({})
    console.log('✅ Existing data cleared')

    // 1. Generate users
    console.log(`\n👥 Generating ${CONFIG.users} users...`)
    const users = []
    const hashedPassword = await bcrypt.hash('password123', 10)

    for (let i = 1; i <= CONFIG.users; i++) {
      const userId = `user_${i.toString().padStart(6, '0')}`
      const username = `${randomElement(SAMPLE_NAMES).toLowerCase()}${i}`
      
      users.push({
        userId,
        username,
        email: `${username}@example.com`,
        passwordHash: hashedPassword,
        profile: {
          displayName: `${randomElement(SAMPLE_NAMES)} ${i}`,
          avatar: `https://i.pravatar.cc/150?u=${userId}`,
          bio: `User ${i} - Tech enthusiast and developer`,
          location: randomElement(['New York', 'London', 'Tokyo', 'Paris', 'Berlin'])
        },
        stats: {
          postsCount: 0,
          followersCount: randomInt(10, 1000),
          followingCount: randomInt(10, 500),
          likesReceived: 0
        },
        preferences: {
          language: 'en',
          theme: randomElement(['light', 'dark']),
          notifications: true
        },
        status: 'active',
        lastActive: randomDate(new Date(2024, 0, 1), new Date()),
        createdAt: randomDate(new Date(2023, 0, 1), new Date(2024, 0, 1)),
        updatedAt: new Date()
      })

      if (i % 1000 === 0) {
        console.log(`  Generated ${i} users...`)
      }
    }

    await db.collection('users').insertMany(users)
    console.log(`✅ ${users.length} users created`)

    // 2. Generate posts
    console.log('\n📝 Generating posts...')
    const posts = []
    let postCounter = 1

    for (const user of users) {
      const numPosts = randomInt(CONFIG.postsPerUser.min, CONFIG.postsPerUser.max)
      
      for (let i = 0; i < numPosts; i++) {
        const postId = `post_${postCounter.toString().padStart(8, '0')}`
        const hashtags = []
        const numHashtags = randomInt(1, 4)
        
        for (let j = 0; j < numHashtags; j++) {
          hashtags.push(randomElement(HASHTAGS))
        }

        const likes = randomInt(0, 500)
        const comments = randomInt(0, 50)
        const shares = randomInt(0, 20)

        posts.push({
          postId,
          userId: user.userId,
          content: {
            text: randomElement(SAMPLE_CONTENT),
            media: Math.random() > 0.7 ? [`https://picsum.photos/800/600?random=${postCounter}`] : [],
            hashtags: [...new Set(hashtags)],
            mentions: []
          },
          engagement: {
            views: likes + comments + shares + randomInt(100, 1000),
            likes,
            comments,
            shares
          },
          visibility: randomElement(['public', 'public', 'public', 'followers']),
          status: 'published',
          publishedAt: randomDate(user.createdAt, new Date()),
          createdAt: randomDate(user.createdAt, new Date()),
          updatedAt: new Date()
        })

        postCounter++
      }

      if (users.indexOf(user) % 100 === 0) {
        console.log(`  Generated posts for ${users.indexOf(user)} users...`)
      }
    }

    // Insert posts in batches
    const batchSize = 1000
    for (let i = 0; i < posts.length; i += batchSize) {
      const batch = posts.slice(i, i + batchSize)
      await db.collection('posts').insertMany(batch)
      console.log(`  Inserted ${Math.min(i + batchSize, posts.length)}/${posts.length} posts...`)
    }
    console.log(`✅ ${posts.length} posts created`)

    // Update user post counts
    console.log('\n📊 Updating user statistics...')
    const userPostCounts = {}
    for (const post of posts) {
      userPostCounts[post.userId] = (userPostCounts[post.userId] || 0) + 1
    }

    const bulkOps = Object.entries(userPostCounts).map(([userId, count]) => ({
      updateOne: {
        filter: { userId },
        update: { $set: { 'stats.postsCount': count } }
      }
    }))

    await db.collection('users').bulkWrite(bulkOps)
    console.log('✅ User statistics updated')

    // 3. Generate interactions
    console.log('\n❤️  Generating interactions...')
    const interactions = []
    let interactionCounter = 0

    // Sample interactions for first 1000 users
    const sampleUsers = users.slice(0, 1000)
    const samplePosts = posts.slice(0, 10000)

    for (const user of sampleUsers) {
      const numInteractions = randomInt(CONFIG.interactionsPerUser.min, CONFIG.interactionsPerUser.max)
      
      for (let i = 0; i < numInteractions; i++) {
        const targetPost = randomElement(samplePosts)
        const action = randomElement(['like', 'like', 'like', 'comment', 'share'])

        // Avoid duplicate interactions
        const interactionKey = `${user.userId}_${targetPost.postId}_${action}`
        if (!interactions.find(int => 
          int.userId === user.userId && 
          int.targetId === targetPost.postId && 
          int.action === action
        )) {
          interactions.push({
            userId: user.userId,
            targetType: 'post',
            targetId: targetPost.postId,
            action,
            metadata: action === 'comment' ? { text: 'Great post!' } : {},
            createdAt: randomDate(targetPost.publishedAt, new Date())
          })
          interactionCounter++
        }
      }

      if (sampleUsers.indexOf(user) % 100 === 0) {
        console.log(`  Generated interactions for ${sampleUsers.indexOf(user)} users...`)
      }
    }

    // Insert interactions in batches
    for (let i = 0; i < interactions.length; i += batchSize) {
      const batch = interactions.slice(i, i + batchSize)
      await db.collection('interactions').insertMany(batch, { ordered: false })
      console.log(`  Inserted ${Math.min(i + batchSize, interactions.length)}/${interactions.length} interactions...`)
    }
    console.log(`✅ ${interactions.length} interactions created`)

    // 4. Generate sample sessions
    console.log('\n🔐 Generating sessions...')
    const sessions = []
    const activeSessions = 1000

    for (let i = 0; i < activeSessions; i++) {
      const user = randomElement(users)
      const sessionId = `session_${Date.now()}_${i}`
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours

      sessions.push({
        sessionId,
        userId: user.userId,
        token: `token_${sessionId}`,
        ipAddress: `192.168.${randomInt(1, 255)}.${randomInt(1, 255)}`,
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
        lastActivity: new Date(),
        expiresAt,
        createdAt: new Date()
      })
    }

    await db.collection('sessions').insertMany(sessions)
    console.log(`✅ ${sessions.length} sessions created`)

    // 5. Generate sample feed cache
    console.log('\n📰 Generating feed cache...')
    const feedCaches = []
    const cachedFeeds = 500

    for (let i = 0; i < cachedFeeds; i++) {
      const user = users[i]
      const userPosts = posts
        .filter(p => p.userId !== user.userId)
        .sort(() => Math.random() - 0.5)
        .slice(0, 20)
        .map(p => ({
          postId: p.postId,
          score: Math.random() * 100,
          timestamp: p.publishedAt
        }))

      feedCaches.push({
        userId: user.userId,
        posts: userPosts,
        lastUpdated: new Date(),
        expiresAt: new Date(Date.now() + 2 * 60 * 1000) // 2 minutes
      })
    }

    await db.collection('feedCache').insertMany(feedCaches)
    console.log(`✅ ${feedCaches.length} feed caches created`)

    // Summary
    console.log('\n' + '='.repeat(60))
    console.log('📊 Data Generation Summary')
    console.log('='.repeat(60))
    console.log(`Users: ${users.length}`)
    console.log(`Posts: ${posts.length}`)
    console.log(`Interactions: ${interactions.length}`)
    console.log(`Sessions: ${sessions.length}`)
    console.log(`Feed Caches: ${feedCaches.length}`)
    console.log('='.repeat(60))

    // Database stats
    const stats = await db.stats()
    console.log('\n📈 Database Statistics:')
    console.log(`Data Size: ${(stats.dataSize / 1024 / 1024).toFixed(2)} MB`)
    console.log(`Index Size: ${(stats.indexSize / 1024 / 1024).toFixed(2)} MB`)
    console.log(`Total Size: ${((stats.dataSize + stats.indexSize) / 1024 / 1024).toFixed(2)} MB`)

    console.log('\n✅ Data seeding complete!')
    console.log('\nSample credentials:')
    console.log('  Username: john1')
    console.log('  Email: john1@example.com')
    console.log('  Password: password123')

  } catch (error) {
    console.error('❌ Error seeding data:', error)
    process.exit(1)
  } finally {
    await client.close()
  }
}

seedData()

