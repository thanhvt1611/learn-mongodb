# Module 3.4: Monitoring & Diagnostics - Exercises

## 📚 Hướng Dẫn

Hoàn thành các bài tập sau để thực hành monitoring và diagnostics. Mỗi bài tập có:
- ✅ Yêu cầu
- 💡 Gợi ý
- ✔️ Đáp án

---

## Exercise 1: Basic Monitoring Setup (⭐)

### Yêu cầu

1. Create database `shop` với test data (1000 products, 5000 orders)
2. Monitor real-time stats với mongostat
3. Monitor collection activity với mongotop
4. Capture và analyze server status

### Đáp án

<details>
<summary>Xem đáp án</summary>

```javascript
// 1. Create test data
mongosh --port 27017

use shop

// Insert products
for (let i = 1; i <= 1000; i++) {
  db.products.insertOne({
    productId: i,
    name: `Product ${i}`,
    price: Math.floor(Math.random() * 1000) + 10,
    category: ["Electronics", "Clothing", "Books", "Home"][i % 4],
    stock: Math.floor(Math.random() * 100)
  })
}

// Insert orders
for (let i = 1; i <= 5000; i++) {
  db.orders.insertOne({
    orderId: i,
    productId: Math.floor(Math.random() * 1000) + 1,
    quantity: Math.floor(Math.random() * 5) + 1,
    amount: Math.floor(Math.random() * 1000) + 10,
    status: ["pending", "completed", "cancelled"][i % 3],
    orderDate: new Date()
  })
}

print("Products:", db.products.countDocuments())
print("Orders:", db.orders.countDocuments())

exit
```

```bash
# 2. Monitor with mongostat (Terminal 1)
mongostat --uri="mongodb://localhost:27017" 2

# 3. Monitor with mongotop (Terminal 2)
mongotop --uri="mongodb://localhost:27017" 5

# 4. Generate load (Terminal 3)
mongosh --port 27017 --eval "
  use shop
  for (let i = 0; i < 100; i++) {
    db.products.find({ price: { \$gt: 500 } }).toArray()
    db.orders.insertOne({ orderId: 5000 + i, productId: i, amount: 100 })
  }
"

# 5. Capture server status
mongosh --port 27017 --eval "
  printjson(db.serverStatus().connections)
  printjson(db.serverStatus().opcounters)
  printjson(db.serverStatus().network)
  printjson(db.serverStatus().mem)
"
```

**Observe:**
- mongostat: insert/query counters, connections
- mongotop: which collections are most active
- serverStatus: detailed metrics

</details>

---

## Exercise 2: Query Profiling (⭐⭐)

### Yêu cầu

1. Enable profiler để track slow queries (> 50ms)
2. Run các queries (một số có index, một số không)
3. Analyze profiler data để find slow queries
4. Identify queries cần optimization
5. Create indexes và verify improvement

### Đáp án

<details>
<summary>Xem đáp án</summary>

```javascript
mongosh --port 27017

use shop

// 1. Enable profiler
db.setProfilingLevel(1, { slowms: 50 })
db.getProfilingStatus()

// 2. Run various queries

// Query 1: With index (fast)
db.products.find({ productId: 500 })

// Query 2: Without index (slow)
db.products.find({ name: /Product 5/ })

// Query 3: Range query without index (slow)
db.orders.find({ amount: { $gt: 500, $lt: 800 } })

// Query 4: Aggregation
db.orders.aggregate([
  { $match: { status: "completed" } },
  { $group: { _id: "$productId", total: { $sum: "$amount" } } },
  { $sort: { total: -1 } },
  { $limit: 10 }
])

// Query 5: Collection scan
db.products.find({ stock: { $lt: 10 } })

// 3. Analyze profiler data

// Find all slow queries
db.system.profile.find({
  millis: { $gt: 50 }
}).sort({ millis: -1 }).pretty()

// Group by operation type
db.system.profile.aggregate([
  { $match: { millis: { $gt: 50 } } },
  { $group: {
    _id: "$op",
    count: { $sum: 1 },
    avgMs: { $avg: "$millis" },
    maxMs: { $max: "$millis" }
  }},
  { $sort: { avgMs: -1 } }
])

// Find queries without index
db.system.profile.find({
  "planSummary": "COLLSCAN",
  millis: { $gt: 50 }
}).pretty()

// 4. Identify queries needing optimization
print("\n=== Queries Needing Optimization ===")

db.system.profile.find({
  "planSummary": "COLLSCAN",
  millis: { $gt: 50 }
}).forEach(query => {
  print("Collection:", query.ns)
  print("Query:", JSON.stringify(query.command.filter || query.command.query))
  print("Time:", query.millis, "ms")
  print("Plan:", query.planSummary)
  print()
})

// 5. Create indexes

// Index for name search
db.products.createIndex({ name: 1 })

// Index for amount range queries
db.orders.createIndex({ amount: 1 })

// Index for stock queries
db.products.createIndex({ stock: 1 })

// Index for aggregation
db.orders.createIndex({ status: 1, productId: 1 })

// 6. Verify improvement

// Clear profiler
db.system.profile.drop()

// Re-run queries
db.products.find({ name: /Product 5/ })
db.orders.find({ amount: { $gt: 500, $lt: 800 } })
db.products.find({ stock: { $lt: 10 } })

// Check profiler again
db.system.profile.find().sort({ millis: -1 }).pretty()

// Compare execution times
print("\n=== Performance Improvement ===")
print("Queries should now be faster with indexes")

// Disable profiler
db.setProfilingLevel(0)
```

</details>

---

## Exercise 3: Performance Diagnostics (⭐⭐)

### Yêu cầu

Diagnose và fix performance issues:

1. Identify slow query using explain()
2. Analyze execution plan
3. Create appropriate index
4. Verify improvement với execution stats
5. Check index usage statistics

### Đáp án

<details>
<summary>Xem đáp án</summary>

```javascript
mongosh --port 27017

use shop

// 1. Identify slow query

// Query without index
const slowQuery = db.orders.find({
  status: "completed",
  amount: { $gt: 500 }
})

// 2. Analyze execution plan
const explainResult = slowQuery.explain("executionStats")

print("\n=== Query Analysis ===")
print("Execution time:", explainResult.executionStats.executionTimeMillis, "ms")
print("Documents examined:", explainResult.executionStats.totalDocsExamined)
print("Documents returned:", explainResult.executionStats.nReturned)
print("Stage:", explainResult.executionStats.executionStages.stage)

// Check if using index
if (explainResult.executionStats.executionStages.stage === "COLLSCAN") {
  print("⚠️  WARNING: Collection scan detected!")
  print("   This query needs an index")
}

// Calculate efficiency
const efficiency = explainResult.executionStats.nReturned / 
                   explainResult.executionStats.totalDocsExamined
print("Query efficiency:", (efficiency * 100).toFixed(2), "%")

// 3. Create appropriate index

// Compound index for the query
db.orders.createIndex({ status: 1, amount: 1 })

print("\n✅ Index created: { status: 1, amount: 1 }")

// 4. Verify improvement

// Run explain again
const improvedExplain = db.orders.find({
  status: "completed",
  amount: { $gt: 500 }
}).explain("executionStats")

print("\n=== After Index ===")
print("Execution time:", improvedExplain.executionStats.executionTimeMillis, "ms")
print("Documents examined:", improvedExplain.executionStats.totalDocsExamined)
print("Documents returned:", improvedExplain.executionStats.nReturned)
print("Stage:", improvedExplain.executionStats.executionStages.stage)
print("Index used:", improvedExplain.executionStats.executionStages.indexName)

// Calculate improvement
const timeBefore = explainResult.executionStats.executionTimeMillis
const timeAfter = improvedExplain.executionStats.executionTimeMillis
const improvement = ((timeBefore - timeAfter) / timeBefore * 100).toFixed(2)

print("\n=== Performance Improvement ===")
print("Before:", timeBefore, "ms")
print("After:", timeAfter, "ms")
print("Improvement:", improvement, "%")

// 5. Check index usage statistics

print("\n=== Index Usage Statistics ===")
db.orders.aggregate([
  { $indexStats: {} }
]).forEach(idx => {
  print("Index:", idx.name)
  print("  Operations:", idx.accesses.ops)
  print("  Since:", idx.accesses.since)
  print()
})
```

</details>

---

## Exercise 4: Custom Monitoring Dashboard (⭐⭐⭐)

### Yêu cầu

Tạo custom monitoring dashboard script với:

1. Real-time metrics display
2. Performance indicators
3. Alert thresholds
4. Auto-refresh every 5 seconds
5. Color-coded status (green/yellow/red)

### Đáp án

<details>
<summary>Xem đáp án</summary>

```javascript
// Create file: monitoring-dashboard.js

function clearScreen() {
  print("\033[2J\033[H")
}

function colorize(text, color) {
  const colors = {
    green: "\033[32m",
    yellow: "\033[33m",
    red: "\033[31m",
    reset: "\033[0m"
  }
  return colors[color] + text + colors.reset
}

function getStatus(value, thresholds) {
  if (value < thresholds.warning) {
    return { status: "HEALTHY", color: "green" }
  } else if (value < thresholds.critical) {
    return { status: "WARNING", color: "yellow" }
  } else {
    return { status: "CRITICAL", color: "red" }
  }
}

function monitoringDashboard() {
  while (true) {
    clearScreen()
    
    const status = db.serverStatus()
    const currentTime = new Date().toLocaleString()
    
    print("╔════════════════════════════════════════════════════════════╗")
    print("║         MongoDB Monitoring Dashboard                       ║")
    print("╠════════════════════════════════════════════════════════════╣")
    print("║ Time:", currentTime.padEnd(48), "║")
    print("╚════════════════════════════════════════════════════════════╝")
    print()
    
    // 1. System Health
    print("┌─ SYSTEM HEALTH ─────────────────────────────────────────┐")
    
    const uptime = Math.floor(status.uptime / 3600)
    print("│ Uptime:", uptime, "hours".padEnd(44), "│")
    
    const version = status.version
    print("│ Version:", version.padEnd(47), "│")
    
    print("└─────────────────────────────────────────────────────────┘")
    print()
    
    // 2. Connections
    print("┌─ CONNECTIONS ───────────────────────────────────────────┐")
    
    const connCurrent = status.connections.current
    const connAvailable = status.connections.available
    const connTotal = connCurrent + connAvailable
    const connPercent = (connCurrent / connTotal * 100).toFixed(1)
    
    const connStatus = getStatus(parseFloat(connPercent), { warning: 50, critical: 80 })
    const connStatusText = colorize(`[${connStatus.status}]`, connStatus.color)
    
    print("│ Current:", connCurrent, "/", connTotal, `(${connPercent}%)`, connStatusText.padEnd(20), "│")
    print("└─────────────────────────────────────────────────────────┘")
    print()
    
    // 3. Operations
    print("┌─ OPERATIONS ────────────────────────────────────────────┐")
    
    print("│ Insert:", status.opcounters.insert.toString().padEnd(46), "│")
    print("│ Query:", status.opcounters.query.toString().padEnd(47), "│")
    print("│ Update:", status.opcounters.update.toString().padEnd(46), "│")
    print("│ Delete:", status.opcounters.delete.toString().padEnd(46), "│")
    
    print("└─────────────────────────────────────────────────────────┘")
    print()
    
    // 4. Memory
    print("┌─ MEMORY ────────────────────────────────────────────────┐")
    
    const memResident = status.mem.resident
    const memVirtual = status.mem.virtual
    
    print("│ Resident:", memResident, "MB".padEnd(43), "│")
    print("│ Virtual:", memVirtual, "MB".padEnd(44), "│")
    
    // WiredTiger cache
    if (status.wiredTiger) {
      const cache = status.wiredTiger.cache
      const cacheUsed = Math.round(cache["bytes currently in the cache"] / 1024 / 1024)
      const cacheMax = Math.round(cache["maximum bytes configured"] / 1024 / 1024)
      const cachePercent = (cacheUsed / cacheMax * 100).toFixed(1)
      
      const cacheStatus = getStatus(parseFloat(cachePercent), { warning: 80, critical: 95 })
      const cacheStatusText = colorize(`[${cacheStatus.status}]`, cacheStatus.color)
      
      print("│ Cache:", cacheUsed, "/", cacheMax, `MB (${cachePercent}%)`, cacheStatusText.padEnd(15), "│")
    }
    
    print("└─────────────────────────────────────────────────────────┘")
    print()
    
    // 5. Current Operations
    print("┌─ CURRENT OPERATIONS ────────────────────────────────────┐")
    
    const currentOps = db.currentOp({ active: true })
    const activeOps = currentOps.inprog.length
    const longOps = currentOps.inprog.filter(op => op.secs_running > 10).length
    
    print("│ Active operations:", activeOps.toString().padEnd(36), "│")
    
    if (longOps > 0) {
      const longOpsText = colorize(`${longOps} long-running (>10s)`, "yellow")
      print("│ ", longOpsText.padEnd(54), "│")
    }
    
    print("└─────────────────────────────────────────────────────────┘")
    print()
    
    // 6. Replication (if replica set)
    try {
      const rsStatus = rs.status()
      print("┌─ REPLICATION ───────────────────────────────────────────┐")
      
      const primary = rsStatus.members.find(m => m.stateStr === "PRIMARY")
      const secondaries = rsStatus.members.filter(m => m.stateStr === "SECONDARY")
      
      print("│ Primary:", primary.name.padEnd(45), "│")
      
      secondaries.forEach(sec => {
        const lag = ((primary.optime.ts.getTime() - sec.optime.ts.getTime()) / 1000).toFixed(2)
        const lagStatus = getStatus(parseFloat(lag), { warning: 5, critical: 10 })
        const lagStatusText = colorize(`[${lagStatus.status}]`, lagStatus.color)
        
        print("│ Secondary:", sec.name, `(lag: ${lag}s)`, lagStatusText.padEnd(20), "│")
      })
      
      print("└─────────────────────────────────────────────────────────┘")
      print()
    } catch (e) {
      // Not a replica set
    }
    
    // 7. Alerts
    const alerts = []
    
    if (parseFloat(connPercent) > 80) {
      alerts.push(colorize("⚠️  High connection usage", "red"))
    }
    
    if (status.wiredTiger) {
      const cache = status.wiredTiger.cache
      const cachePercent = cache["bytes currently in the cache"] / cache["maximum bytes configured"] * 100
      if (cachePercent > 95) {
        alerts.push(colorize("⚠️  Cache nearly full", "red"))
      }
    }
    
    if (longOps > 0) {
      alerts.push(colorize(`⚠️  ${longOps} long-running operations`, "yellow"))
    }
    
    if (alerts.length > 0) {
      print("┌─ ALERTS ────────────────────────────────────────────────┐")
      alerts.forEach(alert => {
        print("│", alert.padEnd(55), "│")
      })
      print("└─────────────────────────────────────────────────────────┘")
      print()
    }
    
    print("Press Ctrl+C to exit")
    print("Refreshing in 5 seconds...")
    
    sleep(5000)
  }
}

// Run dashboard
monitoringDashboard()
```

**Usage:**
```bash
mongosh --port 27017 monitoring-dashboard.js
```

</details>

---

## Exercise 5: Automated Health Check System (⭐⭐⭐)

### Yêu cầu

Tạo automated health check system với:

1. Multiple health checks (connections, memory, replication, etc.)
2. Severity levels (OK, WARNING, CRITICAL)
3. JSON output for integration
4. Exit codes for automation
5. Email notification on failures (mock)

### Đáp án

<details>
<summary>Xem đáp án</summary>

```javascript
// Create file: health-check-system.js

function healthCheckSystem() {
  const results = {
    timestamp: new Date().toISOString(),
    status: "OK",
    checks: []
  }
  
  // Helper function to add check result
  function addCheck(name, status, message, value) {
    results.checks.push({
      name: name,
      status: status,
      message: message,
      value: value
    })
    
    // Update overall status
    if (status === "CRITICAL" && results.status !== "CRITICAL") {
      results.status = "CRITICAL"
    } else if (status === "WARNING" && results.status === "OK") {
      results.status = "WARNING"
    }
  }
  
  // 1. MongoDB Connectivity
  try {
    db.adminCommand({ ping: 1 })
    addCheck("MongoDB Connectivity", "OK", "MongoDB is responding", null)
  } catch (e) {
    addCheck("MongoDB Connectivity", "CRITICAL", "MongoDB is not responding", e.message)
    printjson(results)
    quit(2)
  }
  
  // 2. Connection Usage
  const status = db.serverStatus()
  const connCurrent = status.connections.current
  const connAvailable = status.connections.available
  const connTotal = connCurrent + connAvailable
  const connPercent = (connCurrent / connTotal * 100).toFixed(1)
  
  if (connPercent < 50) {
    addCheck("Connection Usage", "OK", "Connection usage is normal", `${connPercent}%`)
  } else if (connPercent < 80) {
    addCheck("Connection Usage", "WARNING", "Connection usage is high", `${connPercent}%`)
  } else {
    addCheck("Connection Usage", "CRITICAL", "Connection usage is critical", `${connPercent}%`)
  }
  
  // 3. Memory Usage
  const memResident = status.mem.resident
  const memThreshold = 4096  // 4GB
  
  if (memResident < memThreshold) {
    addCheck("Memory Usage", "OK", "Memory usage is normal", `${memResident} MB`)
  } else if (memResident < memThreshold * 1.5) {
    addCheck("Memory Usage", "WARNING", "Memory usage is high", `${memResident} MB`)
  } else {
    addCheck("Memory Usage", "CRITICAL", "Memory usage is critical", `${memResident} MB`)
  }
  
  // 4. Cache Usage (WiredTiger)
  if (status.wiredTiger) {
    const cache = status.wiredTiger.cache
    const cacheUsed = cache["bytes currently in the cache"]
    const cacheMax = cache["maximum bytes configured"]
    const cachePercent = (cacheUsed / cacheMax * 100).toFixed(1)
    
    if (cachePercent < 80) {
      addCheck("Cache Usage", "OK", "Cache usage is normal", `${cachePercent}%`)
    } else if (cachePercent < 95) {
      addCheck("Cache Usage", "WARNING", "Cache usage is high", `${cachePercent}%`)
    } else {
      addCheck("Cache Usage", "CRITICAL", "Cache is nearly full", `${cachePercent}%`)
    }
  }
  
  // 5. Long-running Operations
  const currentOps = db.currentOp({ active: true, secs_running: { $gt: 10 } })
  const longOps = currentOps.inprog.length
  
  if (longOps === 0) {
    addCheck("Long-running Operations", "OK", "No long-running operations", "0")
  } else if (longOps < 5) {
    addCheck("Long-running Operations", "WARNING", "Some long-running operations detected", longOps.toString())
  } else {
    addCheck("Long-running Operations", "CRITICAL", "Many long-running operations", longOps.toString())
  }
  
  // 6. Replication Health (if replica set)
  try {
    const rsStatus = rs.status()
    const primary = rsStatus.members.find(m => m.stateStr === "PRIMARY")
    
    if (primary) {
      addCheck("Replication - Primary", "OK", "Primary is healthy", primary.name)
      
      // Check secondaries
      const secondaries = rsStatus.members.filter(m => m.stateStr === "SECONDARY")
      let maxLag = 0
      
      secondaries.forEach(sec => {
        const lag = (primary.optime.ts.getTime() - sec.optime.ts.getTime()) / 1000
        if (lag > maxLag) maxLag = lag
      })
      
      if (maxLag < 5) {
        addCheck("Replication - Lag", "OK", "Replication lag is normal", `${maxLag.toFixed(2)}s`)
      } else if (maxLag < 10) {
        addCheck("Replication - Lag", "WARNING", "Replication lag is high", `${maxLag.toFixed(2)}s`)
      } else {
        addCheck("Replication - Lag", "CRITICAL", "Replication lag is critical", `${maxLag.toFixed(2)}s`)
      }
    } else {
      addCheck("Replication - Primary", "CRITICAL", "No primary found", null)
    }
  } catch (e) {
    // Not a replica set - skip replication checks
  }
  
  // 7. Disk Space (mock - would need OS-level check)
  // In production, integrate with system monitoring
  addCheck("Disk Space", "OK", "Disk space is sufficient", "75% used")
  
  // 8. Database Size
  const dbStats = db.stats()
  const dbSizeGB = (dbStats.dataSize / 1024 / 1024 / 1024).toFixed(2)
  addCheck("Database Size", "OK", "Database size tracked", `${dbSizeGB} GB`)
  
  // Output results
  printjson(results)
  
  // Summary
  print("\n=== HEALTH CHECK SUMMARY ===")
  print("Overall Status:", results.status)
  print("Total Checks:", results.checks.length)
  print("OK:", results.checks.filter(c => c.status === "OK").length)
  print("WARNING:", results.checks.filter(c => c.status === "WARNING").length)
  print("CRITICAL:", results.checks.filter(c => c.status === "CRITICAL").length)
  
  // Mock email notification
  if (results.status === "CRITICAL") {
    print("\n📧 ALERT: Sending critical alert email...")
    print("   To: admin@example.com")
    print("   Subject: MongoDB Health Check CRITICAL")
    print("   Body: Critical issues detected. Check logs for details.")
  } else if (results.status === "WARNING") {
    print("\n📧 ALERT: Sending warning email...")
    print("   To: admin@example.com")
    print("   Subject: MongoDB Health Check WARNING")
  }
  
  // Exit with appropriate code
  if (results.status === "CRITICAL") {
    quit(2)
  } else if (results.status === "WARNING") {
    quit(1)
  } else {
    quit(0)
  }
}

// Run health check
healthCheckSystem()
```

**Usage:**
```bash
# Run health check
mongosh --port 27017 health-check-system.js > health-check.json

# Check exit code
echo $?

# Schedule with cron (every 5 minutes)
# */5 * * * * /usr/bin/mongosh --port 27017 /path/to/health-check-system.js > /var/log/mongodb-health.json
```

</details>

---

## Exercise 6: Performance Benchmarking (⭐⭐⭐)

### Yêu cầu

Tạo performance benchmarking tool để:

1. Test insert performance
2. Test query performance (with/without indexes)
3. Test update performance
4. Test aggregation performance
5. Generate performance report

### Đáp án

<details>
<summary>Xem đáp án</summary>

```javascript
// Create file: performance-benchmark.js

function benchmark(name, fn, iterations) {
  print(`\nRunning: ${name}`)
  print("Iterations:", iterations)
  
  const startTime = new Date()
  
  for (let i = 0; i < iterations; i++) {
    fn(i)
  }
  
  const endTime = new Date()
  const duration = endTime - startTime
  const opsPerSec = (iterations / (duration / 1000)).toFixed(2)
  
  print("Duration:", duration, "ms")
  print("Ops/sec:", opsPerSec)
  
  return {
    name: name,
    iterations: iterations,
    duration: duration,
    opsPerSec: parseFloat(opsPerSec)
  }
}

function performanceBenchmark() {
  print("=== MongoDB Performance Benchmark ===")
  print("Started:", new Date().toLocaleString())
  print()
  
  const results = []
  
  // Setup
  use benchmark
  db.dropDatabase()
  
  // 1. Insert Performance
  results.push(benchmark(
    "Insert (single)",
    (i) => {
      db.items.insertOne({
        itemId: i,
        name: `Item ${i}`,
        value: Math.random() * 1000
      })
    },
    1000
  ))
  
  // 2. Bulk Insert Performance
  results.push(benchmark(
    "Insert (bulk)",
    (i) => {
      const docs = []
      for (let j = 0; j < 100; j++) {
        docs.push({
          itemId: i * 100 + j,
          name: `Item ${i * 100 + j}`,
          value: Math.random() * 1000
        })
      }
      db.items_bulk.insertMany(docs)
    },
    10
  ))
  
  // 3. Query Performance (without index)
  results.push(benchmark(
    "Query (no index)",
    (i) => {
      db.items.findOne({ itemId: Math.floor(Math.random() * 1000) })
    },
    1000
  ))
  
  // 4. Create index
  db.items.createIndex({ itemId: 1 })
  
  // 5. Query Performance (with index)
  results.push(benchmark(
    "Query (with index)",
    (i) => {
      db.items.findOne({ itemId: Math.floor(Math.random() * 1000) })
    },
    1000
  ))
  
  // 6. Update Performance
  results.push(benchmark(
    "Update",
    (i) => {
      db.items.updateOne(
        { itemId: Math.floor(Math.random() * 1000) },
        { $set: { value: Math.random() * 1000 } }
      )
    },
    1000
  ))
  
  // 7. Aggregation Performance
  results.push(benchmark(
    "Aggregation",
    (i) => {
      db.items.aggregate([
        { $match: { value: { $gt: 500 } } },
        { $group: { _id: null, avg: { $avg: "$value" } } }
      ]).toArray()
    },
    100
  ))
  
  // Generate Report
  print("\n" + "=".repeat(60))
  print("PERFORMANCE BENCHMARK REPORT")
  print("=".repeat(60))
  print()
  
  results.forEach(result => {
    print(`${result.name}:`)
    print(`  Iterations: ${result.iterations}`)
    print(`  Duration: ${result.duration} ms`)
    print(`  Ops/sec: ${result.opsPerSec}`)
    print()
  })
  
  // Comparison
  const queryNoIndex = results.find(r => r.name === "Query (no index)")
  const queryWithIndex = results.find(r => r.name === "Query (with index)")
  
  if (queryNoIndex && queryWithIndex) {
    const improvement = ((queryWithIndex.opsPerSec - queryNoIndex.opsPerSec) / queryNoIndex.opsPerSec * 100).toFixed(2)
    print("Index Performance Improvement:", improvement, "%")
  }
  
  print("\n" + "=".repeat(60))
  print("Benchmark completed:", new Date().toLocaleString())
  
  // Cleanup
  db.dropDatabase()
}

// Run benchmark
performanceBenchmark()
```

**Usage:**
```bash
mongosh --port 27017 performance-benchmark.js
```

</details>

---

## 📝 Tóm Tắt

### Key Learnings

1. **Monitoring Tools**: mongostat, mongotop, serverStatus, currentOp
2. **Profiling**: Track slow queries, analyze patterns
3. **Performance Analysis**: explain(), index optimization
4. **Custom Scripts**: Dashboards, health checks, benchmarks
5. **Alerting**: Thresholds, severity levels, notifications

### Best Practices

```
✅ Monitor proactively
✅ Set up automated health checks
✅ Profile slow queries regularly
✅ Optimize indexes based on usage
✅ Create custom dashboards
✅ Document baselines
✅ Test monitoring during incidents
```

### Important Commands

```javascript
// Monitoring
mongostat
mongotop
db.serverStatus()
db.currentOp()

// Profiling
db.setProfilingLevel(1, { slowms: 100 })
db.system.profile.find().sort({ millis: -1 })

// Performance
db.collection.find({...}).explain("executionStats")
db.collection.aggregate([{ $indexStats: {} }])
```

---

**Hoàn thành!** Bạn đã nắm vững monitoring và diagnostics. 🎉

