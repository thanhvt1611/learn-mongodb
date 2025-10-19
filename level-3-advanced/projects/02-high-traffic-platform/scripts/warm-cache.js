const { MongoClient } = require('mongodb')
const redisClient = require('../src/config/redis')
const cacheManager = require('../src/utils/cache')
require('dotenv').config()

const uri = process.env.MONGOS_URI || process.env.MONGODB_URI || 'mongodb://localhost:27017'

async function warmCache() {
  const client = new MongoClient(uri)

  try {
    console.log('🔥 Starting cache warming...\n')

    // Connect to MongoDB
    await client.connect()
    console.log('✅ Connected to MongoDB')

    // Connect to Redis
    await redisClient.connect()
    console.log('✅ Connected to Redis')

    const db = client.db('hightraffic')

    // 1. Warm user profiles cache
    console.log('\n👥 Warming user profiles cache...')
    const activeUsers = await db.collection('users')
      .find({ status: 'active' })
      .sort({ lastActive: -1 })
      .limit(1000)
      .project({
        userId: 1,
        username: 1,
        'profile.displayName': 1,
        'profile.avatar': 1,
        'profile.bio': 1,
        'stats': 1
      })
      .toArray()

    await cacheManager.warmCache(activeUsers, 'users')
    console.log(`✅ Cached ${activeUsers.length} user profiles`)

    // 2. Warm popular posts cache
    console.log('\n📝 Warming popular posts cache...')
    const popularPosts = await db.collection('posts')
      .find({ status: 'published' })
      .sort({ 'engagement.likes': -1, publishedAt: -1 })
      .limit(1000)
      .toArray()

    await cacheManager.warmCache(popularPosts, 'posts')
    console.log(`✅ Cached ${popularPosts.length} popular posts`)

    // 3. Warm recent posts cache
    console.log('\n🆕 Warming recent posts cache...')
    const recentPosts = await db.collection('posts')
      .find({ status: 'published' })
      .sort({ publishedAt: -1 })
      .limit(500)
      .toArray()

    for (const post of recentPosts) {
      await cacheManager.set(
        `post:${post.postId}:data`,
        post,
        parseInt(process.env.CACHE_POST_TTL) || 600
      )
    }
    console.log(`✅ Cached ${recentPosts.length} recent posts`)

    // 4. Warm trending posts
    console.log('\n🔥 Warming trending posts cache...')
    const now = new Date()
    const last24Hours = new Date(now.getTime() - 24 * 60 * 60 * 1000)

    const trendingPosts = await db.collection('posts')
      .find({
        status: 'published',
        publishedAt: { $gte: last24Hours }
      })
      .sort({ 'engagement.views': -1, 'engagement.likes': -1 })
      .limit(100)
      .project({
        postId: 1,
        userId: 1,
        'content.text': 1,
        'content.hashtags': 1,
        engagement: 1,
        publishedAt: 1
      })
      .toArray()

    await cacheManager.set(
      'trending:posts',
      trendingPosts,
      parseInt(process.env.CACHE_TRENDING_TTL) || 300
    )
    console.log(`✅ Cached ${trendingPosts.length} trending posts`)

    // 5. Warm hashtag posts
    console.log('\n#️⃣  Warming hashtag posts cache...')
    const topHashtags = ['tech', 'coding', 'mongodb', 'nodejs', 'javascript']
    
    for (const hashtag of topHashtags) {
      const hashtagPosts = await db.collection('posts')
        .find({
          status: 'published',
          'content.hashtags': hashtag
        })
        .sort({ publishedAt: -1 })
        .limit(50)
        .toArray()

      await cacheManager.set(
        `hashtag:${hashtag}:posts`,
        hashtagPosts,
        300
      )
      console.log(`  ✅ Cached ${hashtagPosts.length} posts for #${hashtag}`)
    }

    // 6. Warm user feeds for active users
    console.log('\n📰 Warming user feeds cache...')
    const topActiveUsers = activeUsers.slice(0, 100)

    for (const user of topActiveUsers) {
      // Get posts from other users (simulated feed)
      const feedPosts = await db.collection('posts')
        .find({
          status: 'published',
          userId: { $ne: user.userId }
        })
        .sort({ publishedAt: -1 })
        .limit(20)
        .project({
          postId: 1,
          userId: 1,
          'content.text': 1,
          engagement: 1,
          publishedAt: 1
        })
        .toArray()

      await cacheManager.set(
        `feed:${user.userId}:timeline`,
        feedPosts,
        parseInt(process.env.CACHE_FEED_TTL) || 120
      )
    }
    console.log(`✅ Cached feeds for ${topActiveUsers.length} users`)

    // 7. Warm engagement counters
    console.log('\n❤️  Warming engagement counters...')
    const postsWithEngagement = popularPosts.slice(0, 500)

    for (const post of postsWithEngagement) {
      await cacheManager.set(
        `post:${post.postId}:engagement`,
        {
          likes: post.engagement.likes,
          comments: post.engagement.comments,
          shares: post.engagement.shares,
          views: post.engagement.views
        },
        parseInt(process.env.CACHE_ENGAGEMENT_TTL) || 60
      )
    }
    console.log(`✅ Cached engagement for ${postsWithEngagement.length} posts`)

    // 8. Cache statistics
    console.log('\n📊 Caching statistics...')
    
    const totalUsers = await db.collection('users').countDocuments()
    const totalPosts = await db.collection('posts').countDocuments()
    const totalInteractions = await db.collection('interactions').countDocuments()
    const activeUsersCount = await db.collection('users').countDocuments({ status: 'active' })

    const stats = {
      totalUsers,
      totalPosts,
      totalInteractions,
      activeUsers: activeUsersCount,
      timestamp: new Date()
    }

    await cacheManager.set('platform:stats', stats, 300)
    console.log('✅ Platform statistics cached')

    // Summary
    console.log('\n' + '='.repeat(60))
    console.log('📊 Cache Warming Summary')
    console.log('='.repeat(60))
    console.log(`User profiles: ${activeUsers.length}`)
    console.log(`Popular posts: ${popularPosts.length}`)
    console.log(`Recent posts: ${recentPosts.length}`)
    console.log(`Trending posts: ${trendingPosts.length}`)
    console.log(`Hashtag caches: ${topHashtags.length}`)
    console.log(`User feeds: ${topActiveUsers.length}`)
    console.log(`Engagement counters: ${postsWithEngagement.length}`)
    console.log('='.repeat(60))

    // Cache stats
    const cacheStats = cacheManager.getStats()
    console.log('\n📈 Cache Statistics:')
    console.log(`Total sets: ${cacheStats.sets}`)
    console.log(`Memory cache size: ${cacheStats.memoryCache.size}/${cacheStats.memoryCache.max}`)

    console.log('\n✅ Cache warming complete!')
    console.log('\nCache is now ready for high-traffic requests 🚀')

  } catch (error) {
    console.error('❌ Error warming cache:', error)
    process.exit(1)
  } finally {
    await client.close()
    await redisClient.close()
  }
}

warmCache()

