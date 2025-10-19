const { MongoClient } = require('mongodb')
const { performance } = require('perf_hooks')
require('dotenv').config()

const uri = process.env.MONGOS_URI || process.env.MONGODB_URI || 'mongodb://localhost:27017'

class Benchmark {
  constructor() {
    this.results = []
  }

  async run(name, fn, iterations = 100) {
    console.log(`\n🔄 Running: ${name} (${iterations} iterations)`)
    
    const times = []
    
    for (let i = 0; i < iterations; i++) {
      const start = performance.now()
      await fn()
      const end = performance.now()
      times.push(end - start)
      
      if ((i + 1) % 10 === 0) {
        process.stdout.write(`\r  Progress: ${i + 1}/${iterations}`)
      }
    }
    
    console.log(`\r  Progress: ${iterations}/${iterations}`)
    
    // Calculate statistics
    times.sort((a, b) => a - b)
    const sum = times.reduce((a, b) => a + b, 0)
    const mean = sum / times.length
    const p50 = times[Math.floor(times.length * 0.5)]
    const p95 = times[Math.floor(times.length * 0.95)]
    const p99 = times[Math.floor(times.length * 0.99)]
    const min = times[0]
    const max = times[times.length - 1]
    
    const result = {
      name,
      iterations,
      mean: mean.toFixed(2),
      p50: p50.toFixed(2),
      p95: p95.toFixed(2),
      p99: p99.toFixed(2),
      min: min.toFixed(2),
      max: max.toFixed(2)
    }
    
    this.results.push(result)
    
    console.log(`  ✅ Mean: ${result.mean}ms | p95: ${result.p95}ms | p99: ${result.p99}ms`)
    
    return result
  }

  printSummary() {
    console.log('\n' + '='.repeat(80))
    console.log('📊 Benchmark Summary')
    console.log('='.repeat(80))
    console.log(
      'Test'.padEnd(40) +
      'Mean'.padEnd(10) +
      'p50'.padEnd(10) +
      'p95'.padEnd(10) +
      'p99'.padEnd(10)
    )
    console.log('-'.repeat(80))
    
    for (const result of this.results) {
      console.log(
        result.name.padEnd(40) +
        `${result.mean}ms`.padEnd(10) +
        `${result.p50}ms`.padEnd(10) +
        `${result.p95}ms`.padEnd(10) +
        `${result.p99}ms`.padEnd(10)
      )
    }
    
    console.log('='.repeat(80))
  }
}

async function runBenchmarks() {
  const client = new MongoClient(uri)
  const benchmark = new Benchmark()

  try {
    await client.connect()
    console.log('✅ Connected to MongoDB')

    const db = client.db('hightraffic')

    // Get sample data
    const sampleUser = await db.collection('users').findOne({ status: 'active' })
    const samplePost = await db.collection('posts').findOne({ status: 'published' })

    console.log('\n🚀 Starting benchmarks...')

    // 1. Simple query with index
    await benchmark.run(
      'Find user by userId (indexed)',
      async () => {
        await db.collection('users').findOne({ userId: sampleUser.userId })
      }
    )

    // 2. Query with projection
    await benchmark.run(
      'Find user with projection',
      async () => {
        await db.collection('users').findOne(
          { userId: sampleUser.userId },
          { projection: { username: 1, 'profile.displayName': 1, 'profile.avatar': 1 } }
        )
      }
    )

    // 3. Compound index query
    await benchmark.run(
      'Find posts by userId + sort (compound index)',
      async () => {
        await db.collection('posts')
          .find({ userId: sampleUser.userId, status: 'published' })
          .sort({ publishedAt: -1 })
          .limit(20)
          .toArray()
      }
    )

    // 4. Aggregation pipeline
    await benchmark.run(
      'Aggregation: User post stats',
      async () => {
        await db.collection('posts').aggregate([
          { $match: { userId: sampleUser.userId, status: 'published' } },
          {
            $group: {
              _id: '$userId',
              totalPosts: { $sum: 1 },
              totalLikes: { $sum: '$engagement.likes' },
              totalViews: { $sum: '$engagement.views' }
            }
          }
        ]).toArray()
      }
    )

    // 5. Trending posts query
    await benchmark.run(
      'Find trending posts (last 24h)',
      async () => {
        const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000)
        await db.collection('posts')
          .find({
            status: 'published',
            publishedAt: { $gte: yesterday }
          })
          .sort({ 'engagement.likes': -1, 'engagement.views': -1 })
          .limit(20)
          .toArray()
      }
    )

    // 6. Hashtag search
    await benchmark.run(
      'Find posts by hashtag',
      async () => {
        await db.collection('posts')
          .find({
            status: 'published',
            'content.hashtags': 'tech'
          })
          .sort({ publishedAt: -1 })
          .limit(20)
          .toArray()
      }
    )

    // 7. Count query
    await benchmark.run(
      'Count active users',
      async () => {
        await db.collection('users').countDocuments({ status: 'active' })
      }
    )

    // 8. Insert operation
    await benchmark.run(
      'Insert interaction',
      async () => {
        await db.collection('interactions').insertOne({
          userId: sampleUser.userId,
          targetType: 'post',
          targetId: samplePost.postId,
          action: 'view',
          metadata: {},
          createdAt: new Date()
        })
      },
      50 // Fewer iterations for write operations
    )

    // 9. Update operation
    await benchmark.run(
      'Update post engagement',
      async () => {
        await db.collection('posts').updateOne(
          { postId: samplePost.postId },
          { $inc: { 'engagement.views': 1 } }
        )
      },
      50
    )

    // 10. Bulk write operation
    await benchmark.run(
      'Bulk update (10 posts)',
      async () => {
        const posts = await db.collection('posts')
          .find({ status: 'published' })
          .limit(10)
          .toArray()

        const bulkOps = posts.map(post => ({
          updateOne: {
            filter: { postId: post.postId },
            update: { $inc: { 'engagement.views': 1 } }
          }
        }))

        await db.collection('posts').bulkWrite(bulkOps)
      },
      20
    )

    // 11. Complex aggregation
    await benchmark.run(
      'Aggregation: Top users by engagement',
      async () => {
        await db.collection('posts').aggregate([
          { $match: { status: 'published' } },
          {
            $group: {
              _id: '$userId',
              totalPosts: { $sum: 1 },
              totalLikes: { $sum: '$engagement.likes' },
              totalComments: { $sum: '$engagement.comments' },
              totalShares: { $sum: '$engagement.shares' }
            }
          },
          {
            $addFields: {
              engagementScore: {
                $add: [
                  '$totalLikes',
                  { $multiply: ['$totalComments', 2] },
                  { $multiply: ['$totalShares', 3] }
                ]
              }
            }
          },
          { $sort: { engagementScore: -1 } },
          { $limit: 10 }
        ]).toArray()
      }
    )

    // 12. Text search (if text index exists)
    try {
      await benchmark.run(
        'Text search in posts',
        async () => {
          await db.collection('posts')
            .find({ $text: { $search: 'mongodb' } })
            .limit(20)
            .toArray()
        }
      )
    } catch (error) {
      console.log('  ⚠️  Text search skipped (no text index)')
    }

    // Print summary
    benchmark.printSummary()

    // Performance recommendations
    console.log('\n💡 Performance Recommendations:')
    
    const slowQueries = benchmark.results.filter(r => parseFloat(r.p95) > 100)
    if (slowQueries.length > 0) {
      console.log('\n⚠️  Slow queries detected (p95 > 100ms):')
      slowQueries.forEach(q => {
        console.log(`  - ${q.name}: ${q.p95}ms`)
      })
      console.log('\nConsider:')
      console.log('  1. Adding or optimizing indexes')
      console.log('  2. Using projections to reduce data transfer')
      console.log('  3. Implementing caching for frequently accessed data')
      console.log('  4. Using aggregation pipeline optimization')
    } else {
      console.log('✅ All queries performing well!')
    }

    console.log('\n✅ Benchmark complete!')

  } catch (error) {
    console.error('❌ Benchmark error:', error)
    process.exit(1)
  } finally {
    await client.close()
  }
}

runBenchmarks()

