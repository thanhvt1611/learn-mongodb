# Module 3.4: Monitoring & Diagnostics - Practice

## 🎯 Mục Tiêu

Trong bài thực hành này, bạn sẽ:
- ✅ Sử dụng built-in monitoring tools
- ✅ Enable và analyze profiler data
- ✅ Setup Prometheus + Grafana monitoring
- ✅ Create custom monitoring scripts
- ✅ Diagnose performance issues
- ✅ Optimize slow queries

---

## 1. Setup Test Environment

### 1.1 Create Test Data

```javascript
// Start MongoDB
mongosh --port 27017

use testdb

// Create users collection with index
db.users.createIndex({ email: 1 })
db.users.createIndex({ age: 1 })
db.users.createIndex({ country: 1, city: 1 })

// Insert test data
for (let i = 1; i <= 10000; i++) {
  db.users.insertOne({
    userId: i,
    name: `User ${i}`,
    email: `user${i}@example.com`,
    age: Math.floor(Math.random() * 60) + 18,
    country: ["Vietnam", "USA", "UK", "Japan"][i % 4],
    city: ["Hanoi", "HCMC", "Danang"][i % 3],
    createdAt: new Date()
  })
}

// Create orders collection
db.orders.createIndex({ userId: 1 })
db.orders.createIndex({ orderDate: 1 })
db.orders.createIndex({ status: 1 })

for (let i = 1; i <= 50000; i++) {
  db.orders.insertOne({
    orderId: i,
    userId: Math.floor(Math.random() * 10000) + 1,
    amount: Math.floor(Math.random() * 1000) + 10,
    status: ["pending", "completed", "cancelled"][i % 3],
    orderDate: new Date(2025, 0, Math.floor(Math.random() * 30) + 1)
  })
}

print("Users:", db.users.countDocuments())
print("Orders:", db.orders.countDocuments())
```

---

## 2. Using Built-in Monitoring Tools

### 2.1 mongostat

```bash
# Basic usage - real-time stats
mongostat

# With custom interval (every 5 seconds)
mongostat 5

# Limit to 10 rows
mongostat --rowcount=10

# With authentication
mongostat --uri="mongodb://localhost:27017"

# Custom fields
mongostat -O='host,opcounters.insert,opcounters.query,opcounters.update'
```

**Exercise:** Run mongostat while executing queries in another terminal.

```javascript
// In another terminal, run queries
mongosh --port 27017

use testdb

// Generate load
for (let i = 0; i < 1000; i++) {
  db.users.find({ age: { $gt: 30 } }).toArray()
  db.orders.insertOne({ orderId: 50000 + i, userId: i, amount: 100 })
}
```

**Observe:**
- `query` counter increases
- `insert` counter increases
- `qrw` (queue read/write) values
- `conn` (connections) count

### 2.2 mongotop

```bash
# Basic usage
mongotop

# Custom interval (every 10 seconds)
mongotop 10

# With authentication
mongotop --uri="mongodb://localhost:27017"
```

**Output shows:**
- Time spent reading/writing per collection
- Which collections are most active

### 2.3 db.serverStatus()

```javascript
mongosh --port 27017

// Full server status
db.serverStatus()

// Connections
db.serverStatus().connections
// Output: { current: 5, available: 51195, totalCreated: 10 }

// Operations counters
db.serverStatus().opcounters
// Output: { insert: 60000, query: 1000, update: 0, delete: 0 }

// Network stats
db.serverStatus().network
// Output: { bytesIn: 1234567, bytesOut: 7654321, numRequests: 1010 }

// Memory stats
db.serverStatus().mem
// Output: { resident: 256, virtual: 1024 }

// WiredTiger cache
db.serverStatus().wiredTiger.cache
```

### 2.4 db.currentOp()

```javascript
// View all current operations
db.currentOp()

// Only active operations
db.currentOp({ active: true })

// Long-running operations (> 1 second)
db.currentOp({
  active: true,
  secs_running: { $gt: 1 }
})

// Specific operation type
db.currentOp({
  op: "query"
})
```

**Simulate long-running query:**

```javascript
// Terminal 1: Run slow query
db.users.find({ $where: "sleep(100) || true" }).toArray()

// Terminal 2: Check current operations
db.currentOp({ active: true })

// Kill the operation if needed
db.killOp(opid)  // Use opid from currentOp output
```

---

## 3. Database Profiler

### 3.1 Enable Profiler

```javascript
mongosh --port 27017

use testdb

// Check current profiler status
db.getProfilingStatus()
// Output: { was: 0, slowms: 100, sampleRate: 1 }

// Enable profiler for slow queries (> 100ms)
db.setProfilingLevel(1, { slowms: 100 })

// Enable profiler for all queries
db.setProfilingLevel(2)

// Verify
db.getProfilingStatus()
```

### 3.2 Generate Slow Queries

```javascript
// Run some queries
db.users.find({ age: { $gt: 30 } }).toArray()

// Slow query without index
db.users.find({ name: /User 1/ }).toArray()

// Aggregation
db.orders.aggregate([
  { $match: { status: "completed" } },
  { $group: { _id: "$userId", total: { $sum: "$amount" } } },
  { $sort: { total: -1 } },
  { $limit: 10 }
])
```

### 3.3 Analyze Profiler Data

```javascript
// View all profiled queries
db.system.profile.find().sort({ ts: -1 }).limit(10).pretty()

// Find slow queries
db.system.profile.find({
  millis: { $gt: 100 }
}).sort({ millis: -1 }).pretty()

// Aggregate by operation type
db.system.profile.aggregate([
  { $group: {
    _id: "$op",
    count: { $sum: 1 },
    avgMs: { $avg: "$millis" },
    maxMs: { $max: "$millis" }
  }},
  { $sort: { avgMs: -1 } }
])

// Find slowest queries by collection
db.system.profile.aggregate([
  { $match: { op: "query" } },
  { $group: {
    _id: "$ns",
    count: { $sum: 1 },
    avgMs: { $avg: "$millis" },
    maxMs: { $max: "$millis" }
  }},
  { $sort: { avgMs: -1 } }
])

// Find queries without index usage
db.system.profile.find({
  "planSummary": "COLLSCAN"
}).pretty()
```

### 3.4 Disable Profiler

```javascript
// Disable profiler
db.setProfilingLevel(0)

// Clear profiler data (optional)
db.system.profile.drop()
```

---

## 4. Query Performance Analysis

### 4.1 Using explain()

```javascript
// Basic explain
db.users.find({ email: "user100@example.com" }).explain()

// Execution stats
db.users.find({ email: "user100@example.com" }).explain("executionStats")

// Analyze output
const explain = db.users.find({ age: { $gt: 30 } }).explain("executionStats")

print("Execution time:", explain.executionStats.executionTimeMillis, "ms")
print("Documents examined:", explain.executionStats.totalDocsExamined)
print("Documents returned:", explain.executionStats.nReturned)
print("Index used:", explain.executionStats.executionStages.indexName)
```

### 4.2 Identify Missing Indexes

```javascript
// Query without index (slow)
db.users.find({ name: "User 100" }).explain("executionStats")
// Look for: stage: "COLLSCAN" (bad)

// Create index
db.users.createIndex({ name: 1 })

// Query with index (fast)
db.users.find({ name: "User 100" }).explain("executionStats")
// Look for: stage: "IXSCAN" (good)

// Compare execution times
```

### 4.3 Index Usage Statistics

```javascript
// Check index usage
db.users.aggregate([
  { $indexStats: {} }
])

// Find unused indexes
db.users.aggregate([
  { $indexStats: {} },
  { $match: { "accesses.ops": 0 } }
])

// Drop unused index
db.users.dropIndex("unused_index_name")
```

---

## 5. Custom Monitoring Scripts

### 5.1 Real-time Metrics Script

```javascript
// Create monitoring script: monitor-realtime.js

function monitorRealtime() {
  while (true) {
    const status = db.serverStatus()
    
    // Clear screen
    print("\033[2J\033[H")
    
    print("=== MongoDB Real-time Monitor ===")
    print("Time:", new Date().toLocaleString())
    print()
    
    // Connections
    print("Connections:")
    print("  Current:", status.connections.current)
    print("  Available:", status.connections.available)
    print("  Usage:", Math.round(status.connections.current / (status.connections.current + status.connections.available) * 100), "%")
    print()
    
    // Operations
    print("Operations:")
    print("  Insert:", status.opcounters.insert)
    print("  Query:", status.opcounters.query)
    print("  Update:", status.opcounters.update)
    print("  Delete:", status.opcounters.delete)
    print()
    
    // Memory
    print("Memory:")
    print("  Resident:", status.mem.resident, "MB")
    print("  Virtual:", status.mem.virtual, "MB")
    print()
    
    // Cache
    if (status.wiredTiger) {
      const cache = status.wiredTiger.cache
      const cacheUsed = cache["bytes currently in the cache"]
      const cacheMax = cache["maximum bytes configured"]
      const cachePercent = Math.round(cacheUsed / cacheMax * 100)
      
      print("WiredTiger Cache:")
      print("  Used:", Math.round(cacheUsed / 1024 / 1024), "MB")
      print("  Max:", Math.round(cacheMax / 1024 / 1024), "MB")
      print("  Usage:", cachePercent, "%")
    }
    
    sleep(1000)
  }
}

monitorRealtime()
```

**Usage:**
```bash
mongosh --port 27017 monitor-realtime.js
```

### 5.2 Performance Report Script

```javascript
// Create report script: performance-report.js

function generatePerformanceReport() {
  print("=== MongoDB Performance Report ===")
  print("Generated:", new Date().toLocaleString())
  print()
  
  // 1. Database sizes
  print("1. DATABASE SIZES")
  print("=" .repeat(50))
  db.adminCommand({ listDatabases: 1 }).databases.forEach(dbInfo => {
    print(`${dbInfo.name}: ${(dbInfo.sizeOnDisk / 1024 / 1024).toFixed(2)} MB`)
  })
  print()
  
  // 2. Collection stats
  print("2. COLLECTION STATISTICS")
  print("=" .repeat(50))
  db.getCollectionNames().forEach(collName => {
    const stats = db[collName].stats()
    print(`${collName}:`)
    print(`  Documents: ${stats.count}`)
    print(`  Size: ${(stats.size / 1024 / 1024).toFixed(2)} MB`)
    print(`  Avg Doc Size: ${stats.avgObjSize} bytes`)
    print(`  Indexes: ${stats.nindexes}`)
    print()
  })
  
  // 3. Index usage
  print("3. INDEX USAGE")
  print("=" .repeat(50))
  db.getCollectionNames().forEach(collName => {
    print(`${collName}:`)
    db[collName].aggregate([{ $indexStats: {} }]).forEach(idx => {
      print(`  ${idx.name}: ${idx.accesses.ops} operations`)
    })
    print()
  })
  
  // 4. Slow queries (from profiler)
  if (db.system.profile.countDocuments() > 0) {
    print("4. SLOW QUERIES (Top 5)")
    print("=" .repeat(50))
    db.system.profile.find().sort({ millis: -1 }).limit(5).forEach(query => {
      print(`${query.ns}: ${query.millis}ms`)
      print(`  Command: ${JSON.stringify(query.command)}`)
      print()
    })
  }
  
  // 5. Server status summary
  print("5. SERVER STATUS")
  print("=" .repeat(50))
  const status = db.serverStatus()
  print(`Uptime: ${Math.floor(status.uptime / 3600)} hours`)
  print(`Connections: ${status.connections.current} / ${status.connections.current + status.connections.available}`)
  print(`Memory (Resident): ${status.mem.resident} MB`)
  print(`Total Operations: ${status.opcounters.insert + status.opcounters.query + status.opcounters.update + status.opcounters.delete}`)
  
  print()
  print("=" .repeat(50))
  print("Report completed")
}

generatePerformanceReport()
```

**Usage:**
```bash
mongosh --port 27017 performance-report.js > report.txt
```

### 5.3 Health Check Script

```javascript
// Create health check script: health-check.js

function healthCheck() {
  const results = []
  
  print("=== MongoDB Health Check ===")
  print()
  
  // 1. Check if MongoDB is responding
  try {
    db.adminCommand({ ping: 1 })
    results.push({ check: "MongoDB Ping", status: "✅ PASS" })
  } catch (e) {
    results.push({ check: "MongoDB Ping", status: "❌ FAIL", error: e.message })
  }
  
  // 2. Check connections
  const status = db.serverStatus()
  const connUsage = status.connections.current / (status.connections.current + status.connections.available)
  
  if (connUsage < 0.8) {
    results.push({ check: "Connection Usage", status: "✅ PASS", value: `${Math.round(connUsage * 100)}%` })
  } else {
    results.push({ check: "Connection Usage", status: "⚠️  WARN", value: `${Math.round(connUsage * 100)}%` })
  }
  
  // 3. Check memory
  const memUsage = status.mem.resident
  if (memUsage < 4096) {
    results.push({ check: "Memory Usage", status: "✅ PASS", value: `${memUsage} MB` })
  } else {
    results.push({ check: "Memory Usage", status: "⚠️  WARN", value: `${memUsage} MB` })
  }
  
  // 4. Check cache usage (if WiredTiger)
  if (status.wiredTiger) {
    const cache = status.wiredTiger.cache
    const cacheUsed = cache["bytes currently in the cache"]
    const cacheMax = cache["maximum bytes configured"]
    const cachePercent = cacheUsed / cacheMax
    
    if (cachePercent < 0.9) {
      results.push({ check: "Cache Usage", status: "✅ PASS", value: `${Math.round(cachePercent * 100)}%` })
    } else {
      results.push({ check: "Cache Usage", status: "⚠️  WARN", value: `${Math.round(cachePercent * 100)}%` })
    }
  }
  
  // 5. Check for long-running operations
  const longOps = db.currentOp({ active: true, secs_running: { $gt: 10 } }).inprog.length
  
  if (longOps === 0) {
    results.push({ check: "Long-running Ops", status: "✅ PASS", value: "0" })
  } else {
    results.push({ check: "Long-running Ops", status: "⚠️  WARN", value: longOps })
  }
  
  // 6. Check replication (if replica set)
  try {
    const rsStatus = rs.status()
    const primary = rsStatus.members.find(m => m.stateStr === "PRIMARY")
    
    if (primary) {
      results.push({ check: "Replication", status: "✅ PASS", value: "Primary healthy" })
      
      // Check replication lag
      const secondaries = rsStatus.members.filter(m => m.stateStr === "SECONDARY")
      let maxLag = 0
      
      secondaries.forEach(sec => {
        const lag = (primary.optime.ts.getTime() - sec.optime.ts.getTime()) / 1000
        if (lag > maxLag) maxLag = lag
      })
      
      if (maxLag < 10) {
        results.push({ check: "Replication Lag", status: "✅ PASS", value: `${maxLag.toFixed(2)}s` })
      } else {
        results.push({ check: "Replication Lag", status: "⚠️  WARN", value: `${maxLag.toFixed(2)}s` })
      }
    }
  } catch (e) {
    // Not a replica set
    results.push({ check: "Replication", status: "ℹ️  INFO", value: "Not a replica set" })
  }
  
  // Print results
  results.forEach(result => {
    const value = result.value ? ` (${result.value})` : ""
    const error = result.error ? ` - ${result.error}` : ""
    print(`${result.status} ${result.check}${value}${error}`)
  })
  
  print()
  
  // Summary
  const passed = results.filter(r => r.status.includes("✅")).length
  const warnings = results.filter(r => r.status.includes("⚠️")).length
  const failed = results.filter(r => r.status.includes("❌")).length
  
  print("=" .repeat(50))
  print(`Summary: ${passed} passed, ${warnings} warnings, ${failed} failed`)
  print("=" .repeat(50))
  
  // Exit code
  if (failed > 0) {
    quit(2)
  } else if (warnings > 0) {
    quit(1)
  } else {
    quit(0)
  }
}

healthCheck()
```

**Usage:**
```bash
mongosh --port 27017 health-check.js
echo $?  # Check exit code
```

---

## 6. Setup Prometheus + Grafana (Optional)

### 6.1 Install mongodb_exporter

```bash
# Download mongodb_exporter
wget https://github.com/percona/mongodb_exporter/releases/download/v0.40.0/mongodb_exporter-0.40.0.linux-amd64.tar.gz

# Extract
tar -xzf mongodb_exporter-0.40.0.linux-amd64.tar.gz

# Run exporter
./mongodb_exporter --mongodb.uri=mongodb://localhost:27017

# Exporter runs on port 9216
# Metrics available at: http://localhost:9216/metrics
```

### 6.2 Configure Prometheus

```yaml
# prometheus.yml
global:
  scrape_interval: 15s

scrape_configs:
  - job_name: 'mongodb'
    static_configs:
      - targets: ['localhost:9216']
```

```bash
# Run Prometheus
prometheus --config.file=prometheus.yml
# Access at: http://localhost:9090
```

### 6.3 Setup Grafana

```bash
# Run Grafana (Docker)
docker run -d -p 3000:3000 grafana/grafana

# Access at: http://localhost:3000
# Default credentials: admin/admin
```

**Add Prometheus data source:**
1. Configuration → Data Sources → Add Prometheus
2. URL: http://localhost:9090
3. Save & Test

**Import MongoDB dashboard:**
1. Dashboards → Import
2. Dashboard ID: 2583 (Percona MongoDB)
3. Select Prometheus data source
4. Import

---

## 7. Troubleshooting Common Issues

### 7.1 High CPU Usage

```javascript
// Check current operations
db.currentOp({ active: true })

// Find CPU-intensive queries
db.system.profile.find({
  millis: { $gt: 1000 }
}).sort({ millis: -1 })

// Check for collection scans
db.system.profile.find({
  "planSummary": "COLLSCAN"
})
```

### 7.2 High Memory Usage

```javascript
// Check memory stats
db.serverStatus().mem
db.serverStatus().wiredTiger.cache

// Check large collections
db.getCollectionNames().forEach(coll => {
  const stats = db[coll].stats()
  if (stats.size > 100 * 1024 * 1024) {  // > 100MB
    print(`${coll}: ${(stats.size / 1024 / 1024).toFixed(2)} MB`)
  }
})
```

### 7.3 Slow Queries

```javascript
// Enable profiler
db.setProfilingLevel(1, { slowms: 100 })

// Find slow queries
db.system.profile.find({
  millis: { $gt: 100 }
}).sort({ millis: -1 }).limit(10)

// Analyze with explain
// (Copy query from profiler and run explain)
```

---

## 📝 Tóm Tắt

### Monitoring Tools

```bash
# Real-time stats
mongostat

# Collection activity
mongotop

# Server status
mongosh --eval "db.serverStatus()"

# Current operations
mongosh --eval "db.currentOp()"
```

### Profiler

```javascript
// Enable
db.setProfilingLevel(1, { slowms: 100 })

// Analyze
db.system.profile.find().sort({ millis: -1 })

// Disable
db.setProfilingLevel(0)
```

### Performance Analysis

```javascript
// Explain query
db.collection.find({...}).explain("executionStats")

// Index usage
db.collection.aggregate([{ $indexStats: {} }])

// Health check
Custom scripts for automated monitoring
```

---

**Next:** [03-exercises.md](./03-exercises.md) - Monitoring exercises

