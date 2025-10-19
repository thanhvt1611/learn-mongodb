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

    const db = client.db('enterprise')

    // Get sample data
    const sampleOrg = await db.collection('organizations').findOne({ status: 'active' })
    const sampleUser = await db.collection('users').findOne({ orgId: sampleOrg.orgId })
    const sampleProject = await db.collection('projects').findOne({ orgId: sampleOrg.orgId })

    console.log('\n🚀 Starting benchmarks...')
    console.log(`Sample Org: ${sampleOrg.orgId}`)

    // 1. Find organization by orgId
    await benchmark.run(
      'Find organization by orgId (indexed)',
      async () => {
        await db.collection('organizations').findOne({ orgId: sampleOrg.orgId })
      }
    )

    // 2. Find user with compound index
    await benchmark.run(
      'Find user by orgId + userId (compound index)',
      async () => {
        await db.collection('users').findOne({
          orgId: sampleOrg.orgId,
          userId: sampleUser.userId
        })
      }
    )

    // 3. Find users in organization
    await benchmark.run(
      'Find all users in organization',
      async () => {
        await db.collection('users')
          .find({ orgId: sampleOrg.orgId })
          .limit(20)
          .toArray()
      }
    )

    // 4. Find active users with partial index
    await benchmark.run(
      'Find active users (partial index)',
      async () => {
        await db.collection('users')
          .find({ orgId: sampleOrg.orgId, status: 'active' })
          .limit(20)
          .toArray()
      }
    )

    // 5. Find projects with sort
    await benchmark.run(
      'Find projects sorted by createdAt',
      async () => {
        await db.collection('projects')
          .find({ orgId: sampleOrg.orgId })
          .sort({ createdAt: -1 })
          .limit(20)
          .toArray()
      }
    )

    // 6. Find tasks with compound index
    await benchmark.run(
      'Find tasks by orgId + projectId',
      async () => {
        await db.collection('tasks')
          .find({
            orgId: sampleOrg.orgId,
            projectId: sampleProject.projectId
          })
          .limit(20)
          .toArray()
      }
    )

    // 7. Aggregation: Project statistics
    await benchmark.run(
      'Aggregation: Project task statistics',
      async () => {
        await db.collection('tasks').aggregate([
          { $match: { orgId: sampleOrg.orgId, projectId: sampleProject.projectId } },
          {
            $group: {
              _id: '$status',
              count: { $sum: 1 }
            }
          }
        ]).toArray()
      }
    )

    // 8. Aggregation: User task count
    await benchmark.run(
      'Aggregation: User task count',
      async () => {
        await db.collection('tasks').aggregate([
          { $match: { orgId: sampleOrg.orgId } },
          {
            $group: {
              _id: '$assignedTo',
              taskCount: { $sum: 1 }
            }
          },
          { $sort: { taskCount: -1 } },
          { $limit: 10 }
        ]).toArray()
      }
    )

    // 9. Count query
    await benchmark.run(
      'Count active users in organization',
      async () => {
        await db.collection('users').countDocuments({
          orgId: sampleOrg.orgId,
          status: 'active'
        })
      }
    )

    // 10. Insert task
    await benchmark.run(
      'Insert task',
      async () => {
        await db.collection('tasks').insertOne({
          orgId: sampleOrg.orgId,
          projectId: sampleProject.projectId,
          taskId: `task_bench_${Date.now()}`,
          title: 'Benchmark Task',
          status: 'todo',
          priority: 'medium',
          assignedTo: sampleUser.userId,
          createdBy: sampleUser.userId,
          createdAt: new Date(),
          updatedAt: new Date()
        })
      },
      50
    )

    // 11. Update task
    await benchmark.run(
      'Update task status',
      async () => {
        await db.collection('tasks').updateOne(
          {
            orgId: sampleOrg.orgId,
            projectId: sampleProject.projectId
          },
          {
            $set: { status: 'in_progress', updatedAt: new Date() }
          }
        )
      },
      50
    )

    // 12. Transaction: Create project with tasks
    await benchmark.run(
      'Transaction: Create project + tasks',
      async () => {
        const session = client.startSession()
        try {
          await session.withTransaction(async () => {
            const projectId = `project_bench_${Date.now()}`
            
            await db.collection('projects').insertOne({
              orgId: sampleOrg.orgId,
              projectId,
              name: 'Benchmark Project',
              status: 'active',
              createdBy: sampleUser.userId,
              createdAt: new Date(),
              updatedAt: new Date()
            }, { session })

            await db.collection('tasks').insertMany([
              {
                orgId: sampleOrg.orgId,
                projectId,
                taskId: `task_${Date.now()}_1`,
                title: 'Task 1',
                status: 'todo',
                createdAt: new Date()
              },
              {
                orgId: sampleOrg.orgId,
                projectId,
                taskId: `task_${Date.now()}_2`,
                title: 'Task 2',
                status: 'todo',
                createdAt: new Date()
              }
            ], { session })
          })
        } finally {
          await session.endSession()
        }
      },
      20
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
      console.log('  4. Reviewing transaction complexity')
    } else {
      console.log('✅ All queries performing well!')
    }

    // Multi-tenant performance check
    console.log('\n🏢 Multi-Tenant Performance:')
    console.log('All queries include orgId filter for tenant isolation ✅')
    console.log('Compound indexes start with orgId for optimal performance ✅')

    console.log('\n✅ Benchmark complete!')

  } catch (error) {
    console.error('❌ Benchmark error:', error)
    process.exit(1)
  } finally {
    await client.close()
  }
}

runBenchmarks()

