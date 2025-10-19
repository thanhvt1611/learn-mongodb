const { MongoClient } = require('mongodb')
const { performance } = require('perf_hooks')
require('dotenv').config()

const uri = process.env.MONGOS_URI || 'mongodb://localhost:27017'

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
      'Test'.padEnd(50) +
      'Mean'.padEnd(10) +
      'p95'.padEnd(10) +
      'p99'.padEnd(10)
    )
    console.log('-'.repeat(80))
    
    for (const result of this.results) {
      console.log(
        result.name.padEnd(50) +
        `${result.mean}ms`.padEnd(10) +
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

    const db = client.db('ecommerce')

    // Get sample data
    const sampleUser = await db.collection('users').findOne({ status: 'active' })
    const sampleProduct = await db.collection('products').findOne({ status: 'active' })
    const sampleOrder = await db.collection('orders').findOne({ userId: sampleUser.userId })

    console.log('\n🚀 Starting benchmarks...')

    // 1. Find user by userId (indexed)
    await benchmark.run(
      'Find user by userId (indexed)',
      async () => {
        await db.collection('users').findOne({ userId: sampleUser.userId })
      }
    )

    // 2. Find user by email (indexed)
    await benchmark.run(
      'Find user by email (indexed)',
      async () => {
        await db.collection('users').findOne({ email: sampleUser.email })
      }
    )

    // 3. Find product by productId (indexed)
    await benchmark.run(
      'Find product by productId (indexed)',
      async () => {
        await db.collection('products').findOne({ productId: sampleProduct.productId })
      }
    )

    // 4. Find products by category (sharded key)
    await benchmark.run(
      'Find products by category (sharded)',
      async () => {
        await db.collection('products')
          .find({ categoryId: sampleProduct.categoryId, status: 'active' })
          .limit(20)
          .toArray()
      }
    )

    // 5. Text search products
    await benchmark.run(
      'Text search products',
      async () => {
        await db.collection('products')
          .find({ $text: { $search: 'laptop' } })
          .limit(20)
          .toArray()
      }
    )

    // 6. Find products with sort
    await benchmark.run(
      'Find products sorted by price',
      async () => {
        await db.collection('products')
          .find({ categoryId: sampleProduct.categoryId })
          .sort({ price: 1 })
          .limit(20)
          .toArray()
      }
    )

    // 7. Find user orders (sharded by userId)
    await benchmark.run(
      'Find user orders (sharded)',
      async () => {
        await db.collection('orders')
          .find({ userId: sampleUser.userId })
          .sort({ createdAt: -1 })
          .limit(10)
          .toArray()
      }
    )

    // 8. Aggregation: Product statistics
    await benchmark.run(
      'Aggregation: Product rating stats',
      async () => {
        await db.collection('products').aggregate([
          { $match: { categoryId: sampleProduct.categoryId } },
          {
            $group: {
              _id: null,
              avgRating: { $avg: '$rating.average' },
              totalProducts: { $sum: 1 },
              avgPrice: { $avg: '$price' }
            }
          }
        ]).toArray()
      }
    )

    // 9. Aggregation: Order statistics
    await benchmark.run(
      'Aggregation: User order statistics',
      async () => {
        await db.collection('orders').aggregate([
          { $match: { userId: sampleUser.userId } },
          {
            $group: {
              _id: '$status',
              count: { $sum: 1 },
              totalAmount: { $sum: '$pricing.total' }
            }
          }
        ]).toArray()
      }
    )

    // 10. Count query
    await benchmark.run(
      'Count active products',
      async () => {
        await db.collection('products').countDocuments({
          categoryId: sampleProduct.categoryId,
          status: 'active'
        })
      }
    )

    // 11. Insert product
    await benchmark.run(
      'Insert product',
      async () => {
        await db.collection('products').insertOne({
          productId: `bench_${Date.now()}`,
          categoryId: sampleProduct.categoryId,
          name: 'Benchmark Product',
          description: 'Test product',
          price: 99.99,
          stock: 100,
          status: 'active',
          createdAt: new Date()
        })
      },
      50
    )

    // 12. Update product
    await benchmark.run(
      'Update product stock',
      async () => {
        await db.collection('products').updateOne(
          { productId: sampleProduct.productId },
          { $inc: { stock: -1 }, $set: { updatedAt: new Date() } }
        )
      },
      50
    )

    // 13. Transaction: Create order
    await benchmark.run(
      'Transaction: Create order',
      async () => {
        const session = client.startSession()
        try {
          await session.withTransaction(async () => {
            const orderId = `bench_order_${Date.now()}`
            
            // Insert order
            await db.collection('orders').insertOne({
              orderId,
              userId: sampleUser.userId,
              items: [{
                productId: sampleProduct.productId,
                quantity: 1,
                price: sampleProduct.price
              }],
              pricing: {
                subtotal: sampleProduct.price,
                total: sampleProduct.price
              },
              status: 'pending',
              createdAt: new Date()
            }, { session })

            // Update product stock
            await db.collection('products').updateOne(
              { productId: sampleProduct.productId },
              { $inc: { stock: -1 } },
              { session }
            )
          })
        } finally {
          await session.endSession()
        }
      },
      20
    )

    // 14. Complex aggregation: Top products
    await benchmark.run(
      'Aggregation: Top rated products',
      async () => {
        await db.collection('products').aggregate([
          { $match: { status: 'active' } },
          { $sort: { 'rating.average': -1 } },
          { $limit: 10 },
          {
            $project: {
              productId: 1,
              name: 1,
              price: 1,
              rating: 1
            }
          }
        ]).toArray()
      }
    )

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
      console.log('  4. Reviewing aggregation pipeline stages')
    } else {
      console.log('✅ All queries performing well!')
    }

    // Sharding performance
    console.log('\n🔀 Sharding Performance:')
    console.log('✅ Queries using shard key (userId, categoryId) are targeted')
    console.log('✅ Queries without shard key may scatter-gather across shards')
    console.log('✅ Transactions are supported within same shard')

    console.log('\n✅ Benchmark complete!')

  } catch (error) {
    console.error('❌ Benchmark error:', error)
    process.exit(1)
  } finally {
    await client.close()
  }
}

runBenchmarks()

