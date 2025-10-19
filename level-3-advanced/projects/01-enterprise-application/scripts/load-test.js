const autocannon = require('autocannon')
require('dotenv').config()

const BASE_URL = `http://localhost:${process.env.PORT || 3000}`

// Test scenarios
const scenarios = {
  health: {
    url: `${BASE_URL}/health`,
    method: 'GET',
    title: 'Health Check Endpoint'
  },
  apiInfo: {
    url: `${BASE_URL}/api`,
    method: 'GET',
    title: 'API Info Endpoint'
  },
  dbStats: {
    url: `${BASE_URL}/api/database/stats`,
    method: 'GET',
    title: 'Database Stats Endpoint'
  }
}

// Load test configuration
const config = {
  duration: parseInt(process.env.LOAD_TEST_DURATION) || 60,
  connections: parseInt(process.env.LOAD_TEST_CONNECTIONS) || 100,
  pipelining: 10,
  workers: 4
}

async function runLoadTest(scenario, options = {}) {
  console.log('\n' + '='.repeat(60))
  console.log(`🚀 Load Testing: ${scenario.title}`)
  console.log('='.repeat(60))
  console.log(`URL: ${scenario.url}`)
  console.log(`Duration: ${config.duration}s`)
  console.log(`Connections: ${config.connections}`)
  console.log(`Workers: ${config.workers}`)
  console.log('='.repeat(60) + '\n')

  const result = await autocannon({
    url: scenario.url,
    method: scenario.method,
    duration: config.duration,
    connections: config.connections,
    pipelining: config.pipelining,
    workers: config.workers,
    ...options
  })

  // Print results
  console.log('\n' + '='.repeat(60))
  console.log('📊 Test Results')
  console.log('='.repeat(60))
  console.log(`Total Requests: ${result.requests.total}`)
  console.log(`Requests/sec: ${result.requests.average}`)
  console.log(`Throughput: ${(result.throughput.average / 1024 / 1024).toFixed(2)} MB/s`)
  console.log('\nLatency:')
  console.log(`  Mean: ${result.latency.mean.toFixed(2)}ms`)
  console.log(`  p50:  ${result.latency.p50.toFixed(2)}ms`)
  console.log(`  p95:  ${result.latency.p95.toFixed(2)}ms`)
  console.log(`  p99:  ${result.latency.p99.toFixed(2)}ms`)
  console.log(`  Max:  ${result.latency.max.toFixed(2)}ms`)
  console.log('\nErrors:')
  console.log(`  Total: ${result.errors}`)
  console.log(`  Timeouts: ${result.timeouts}`)
  console.log(`  Non-2xx: ${result.non2xx}`)
  console.log('='.repeat(60) + '\n')

  // Performance assessment
  assessPerformance(result)

  return result
}

function assessPerformance(result) {
  console.log('🎯 Performance Assessment:')
  
  const targets = {
    requestsPerSec: 500,
    p95Latency: 100,
    p99Latency: 250,
    errorRate: 1
  }

  const errorRate = (result.errors / result.requests.total * 100).toFixed(2)

  // Check requests per second
  if (result.requests.average >= targets.requestsPerSec) {
    console.log(`✅ Throughput: ${result.requests.average.toFixed(0)} req/s (target: ${targets.requestsPerSec})`)
  } else {
    console.log(`❌ Throughput: ${result.requests.average.toFixed(0)} req/s (target: ${targets.requestsPerSec})`)
  }

  // Check p95 latency
  if (result.latency.p95 <= targets.p95Latency) {
    console.log(`✅ p95 Latency: ${result.latency.p95.toFixed(2)}ms (target: <${targets.p95Latency}ms)`)
  } else {
    console.log(`❌ p95 Latency: ${result.latency.p95.toFixed(2)}ms (target: <${targets.p95Latency}ms)`)
  }

  // Check p99 latency
  if (result.latency.p99 <= targets.p99Latency) {
    console.log(`✅ p99 Latency: ${result.latency.p99.toFixed(2)}ms (target: <${targets.p99Latency}ms)`)
  } else {
    console.log(`❌ p99 Latency: ${result.latency.p99.toFixed(2)}ms (target: <${targets.p99Latency}ms)`)
  }

  // Check error rate
  if (parseFloat(errorRate) <= targets.errorRate) {
    console.log(`✅ Error Rate: ${errorRate}% (target: <${targets.errorRate}%)`)
  } else {
    console.log(`❌ Error Rate: ${errorRate}% (target: <${targets.errorRate}%)`)
  }

  console.log()
}

async function runAllTests() {
  console.log('\n🎯 Starting Load Tests for Enterprise Application...\n')
  console.log('Make sure the server is running on port', process.env.PORT || 3000)
  console.log('Press Ctrl+C to stop\n')

  const results = {}

  // Test 1: Health check
  results.health = await runLoadTest(scenarios.health)
  await sleep(5000)

  // Test 2: API info
  results.apiInfo = await runLoadTest(scenarios.apiInfo)
  await sleep(5000)

  // Test 3: Database stats
  results.dbStats = await runLoadTest(scenarios.dbStats)

  // Summary
  console.log('\n' + '='.repeat(60))
  console.log('📈 Overall Summary')
  console.log('='.repeat(60))
  
  for (const [name, result] of Object.entries(results)) {
    console.log(`\n${name}:`)
    console.log(`  Requests/sec: ${result.requests.average.toFixed(0)}`)
    console.log(`  p95 Latency: ${result.latency.p95.toFixed(2)}ms`)
    console.log(`  Error Rate: ${(result.errors / result.requests.total * 100).toFixed(2)}%`)
  }

  console.log('\n' + '='.repeat(60))
  console.log('✅ Load testing complete!')
  console.log('='.repeat(60) + '\n')

  // Multi-tenant considerations
  console.log('🏢 Multi-Tenant Performance Notes:')
  console.log('  - All queries include orgId for tenant isolation')
  console.log('  - Compound indexes optimize multi-tenant queries')
  console.log('  - Sharding distributes tenant data across shards')
  console.log('  - Consider testing with multiple organizations')
  console.log()
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

// Run tests
if (require.main === module) {
  runAllTests().catch(error => {
    console.error('❌ Load test failed:', error)
    process.exit(1)
  })
}

module.exports = { runLoadTest, scenarios }

