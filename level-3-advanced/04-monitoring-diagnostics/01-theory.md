# Module 3.4: Monitoring & Diagnostics - Theory

## 📚 Mục Tiêu Học Tập

Sau khi hoàn thành module này, bạn sẽ:
- ✅ Hiểu các monitoring metrics quan trọng
- ✅ Sử dụng MongoDB monitoring tools
- ✅ Setup alerting system
- ✅ Perform query profiling
- ✅ Diagnose performance issues
- ✅ Implement monitoring best practices

---

## 1. Monitoring Overview

### 1.1 Why Monitor?

```
Reasons for Monitoring:
✅ Detect performance issues early
✅ Prevent downtime
✅ Optimize resource usage
✅ Track growth trends
✅ Troubleshoot problems
✅ Capacity planning
```

### 1.2 Key Monitoring Areas

```
┌─────────────────────────────────────┐
│  Performance Metrics                │
│  - Query performance                │
│  - Throughput (ops/sec)             │
│  - Latency                          │
└─────────────────────────────────────┘
           ▼
┌─────────────────────────────────────┐
│  Resource Utilization               │
│  - CPU, Memory, Disk I/O            │
│  - Network bandwidth                │
│  - Connection count                 │
└─────────────────────────────────────┘
           ▼
┌─────────────────────────────────────┐
│  Database Health                    │
│  - Replication lag                  │
│  - Lock contention                  │
│  - Index usage                      │
└─────────────────────────────────────┘
           ▼
┌─────────────────────────────────────┐
│  Alerts & Notifications             │
│  - Threshold-based alerts           │
│  - Anomaly detection                │
│  - Incident response                │
└─────────────────────────────────────┘
```

---

## 2. MongoDB Monitoring Tools

### 2.1 Built-in Tools

#### mongostat

Real-time statistics về MongoDB performance.

```bash
# Basic usage
mongostat

# With authentication
mongostat --uri="mongodb://admin:password@localhost:27017/?authSource=admin"

# Custom interval (every 5 seconds)
mongostat 5

# Specific fields
mongostat --rowcount=10 -O='host,opcounters.insert,opcounters.query'
```

**Output columns:**
```
insert  query  update  delete  getmore  command  dirty  used  flushes  vsize   res  qrw  arw  net_in  net_out  conn
   *0     *0      *0      *0       0       2|0   0.0%  0.0%       0   1.5G   80M  0|0  1|0    157b     43k     5
```

**Key metrics:**
- `insert/query/update/delete`: Operations per second
- `dirty`: Percentage of dirty cache
- `used`: Percentage of cache in use
- `qrw`: Queue read/write
- `arw`: Active read/write
- `conn`: Current connections

#### mongotop

Shows time spent reading/writing per collection.

```bash
# Basic usage
mongotop

# Custom interval
mongotop 5

# With authentication
mongotop --uri="mongodb://admin:password@localhost:27017/?authSource=admin"
```

**Output:**
```
                    ns    total    read    write
    mydb.users       45ms    10ms     35ms
    mydb.orders      30ms    20ms     10ms
```

#### db.serverStatus()

Comprehensive server statistics.

```javascript
// Get server status
db.serverStatus()

// Specific sections
db.serverStatus().connections
db.serverStatus().opcounters
db.serverStatus().network
db.serverStatus().mem
db.serverStatus().locks
```

**Key sections:**
```javascript
{
  connections: {
    current: 52,
    available: 51148,
    totalCreated: 1234
  },
  opcounters: {
    insert: 1000000,
    query: 5000000,
    update: 500000,
    delete: 100000
  },
  network: {
    bytesIn: 1073741824,
    bytesOut: 2147483648,
    numRequests: 10000000
  },
  mem: {
    resident: 2048,  // MB
    virtual: 4096
  }
}
```

#### db.currentOp()

Shows currently running operations.

```javascript
// All operations
db.currentOp()

// Only active operations
db.currentOp({ active: true })

// Long-running queries (> 1000ms)
db.currentOp({
  active: true,
  secs_running: { $gt: 1 }
})

// Specific operation type
db.currentOp({
  op: "query",
  "command.find": "users"
})
```

### 2.2 Database Profiler

Logs slow queries for analysis.

```javascript
// Enable profiler (level 1: slow queries only)
db.setProfilingLevel(1, { slowms: 100 })

// Level 2: all queries
db.setProfilingLevel(2)

// Check profiler status
db.getProfilingStatus()

// View profiled queries
db.system.profile.find().sort({ ts: -1 }).limit(10)

// Find slow queries
db.system.profile.find({
  millis: { $gt: 100 }
}).sort({ millis: -1 })

// Disable profiler
db.setProfilingLevel(0)
```

**Profiler levels:**
- `0`: Off
- `1`: Log slow operations (> slowms)
- `2`: Log all operations

### 2.3 explain()

Analyzes query execution plans.

```javascript
// Basic explain
db.users.find({ email: "user@example.com" }).explain()

// Execution stats
db.users.find({ email: "user@example.com" }).explain("executionStats")

// All plans considered
db.users.find({ email: "user@example.com" }).explain("allPlansExecution")
```

**Key metrics:**
```javascript
{
  executionStats: {
    executionTimeMillis: 45,
    totalKeysExamined: 1,
    totalDocsExamined: 1,
    nReturned: 1,
    executionStages: {
      stage: "IXSCAN",  // Index scan (good)
      // stage: "COLLSCAN"  // Collection scan (bad)
    }
  }
}
```

---

## 3. Key Metrics to Monitor

### 3.1 Performance Metrics

#### Operations Per Second (OPS)

```javascript
// Calculate OPS from opcounters
const status1 = db.serverStatus().opcounters
// Wait 1 second
const status2 = db.serverStatus().opcounters

const insertOPS = status2.insert - status1.insert
const queryOPS = status2.query - status1.query
```

**Thresholds:**
- Normal: < 10,000 OPS
- High: 10,000 - 50,000 OPS
- Very High: > 50,000 OPS

#### Query Latency

```javascript
// Average query time from profiler
db.system.profile.aggregate([
  { $match: { op: "query" } },
  { $group: {
    _id: "$ns",
    avgMs: { $avg: "$millis" },
    maxMs: { $max: "$millis" },
    count: { $sum: 1 }
  }},
  { $sort: { avgMs: -1 } }
])
```

**Thresholds:**
- Good: < 10ms
- Acceptable: 10-100ms
- Slow: 100-1000ms
- Critical: > 1000ms

### 3.2 Resource Metrics

#### Memory Usage

```javascript
// Memory stats
db.serverStatus().mem

// WiredTiger cache stats
db.serverStatus().wiredTiger.cache
```

**Key metrics:**
```javascript
{
  mem: {
    resident: 2048,    // Physical RAM used (MB)
    virtual: 4096      // Virtual memory (MB)
  },
  wiredTiger: {
    cache: {
      "bytes currently in the cache": 1073741824,
      "maximum bytes configured": 2147483648,
      "percentage overhead": 8
    }
  }
}
```

**Thresholds:**
- Cache usage: < 80% (good), > 90% (warning)
- Page faults: < 100/sec (good), > 1000/sec (critical)

#### Disk I/O

```bash
# Monitor disk I/O (Linux)
iostat -x 1

# MongoDB disk stats
mongosh --eval "db.serverStatus().wiredTiger.block-manager"
```

**Key metrics:**
- Read/Write throughput (MB/s)
- IOPS (operations/sec)
- Disk queue length
- Disk utilization %

#### Connections

```javascript
// Connection stats
db.serverStatus().connections

// Current connections by state
db.currentOp().inprog.length
```

**Thresholds:**
- Normal: < 50% of max connections
- Warning: 50-80% of max connections
- Critical: > 80% of max connections

### 3.3 Replication Metrics

#### Replication Lag

```javascript
// Check replication lag
rs.printReplicationInfo()
rs.printSecondaryReplicationInfo()

// Programmatic check
const status = rs.status()
const primary = status.members.find(m => m.stateStr === "PRIMARY")
const secondaries = status.members.filter(m => m.stateStr === "SECONDARY")

secondaries.forEach(sec => {
  const lag = (primary.optime.ts.getTime() - sec.optime.ts.getTime()) / 1000
  print(`${sec.name}: ${lag} seconds behind`)
})
```

**Thresholds:**
- Good: < 1 second
- Warning: 1-10 seconds
- Critical: > 10 seconds

#### Oplog Window

```javascript
// Check oplog size and window
rs.printReplicationInfo()

// Output:
// configured oplog size:   1024MB
// log length start to end: 3600 secs (1 hrs)
// oplog first event time:  Mon Jan 15 2025 10:00:00
// oplog last event time:   Mon Jan 15 2025 11:00:00
```

**Best practice:** Oplog should cover at least 24 hours of operations.

### 3.4 Lock Metrics

```javascript
// Lock stats
db.serverStatus().locks

// Current lock waits
db.currentOp({
  waitingForLock: true
})
```

**Lock types:**
- `Global`: Database-wide lock
- `Database`: Database-level lock
- `Collection`: Collection-level lock

---

## 4. Monitoring Tools Ecosystem

### 4.1 MongoDB Cloud Manager / Ops Manager

**Features:**
- ✅ Real-time monitoring
- ✅ Automated alerting
- ✅ Performance advisor
- ✅ Query optimization suggestions
- ✅ Backup management
- ✅ Deployment automation

### 4.2 Prometheus + Grafana

**Architecture:**
```
MongoDB → mongodb_exporter → Prometheus → Grafana
```

**mongodb_exporter metrics:**
- `mongodb_up`: MongoDB instance status
- `mongodb_connections`: Connection count
- `mongodb_opcounters_total`: Operation counters
- `mongodb_memory_resident`: Memory usage
- `mongodb_network_bytes_total`: Network traffic

### 4.3 Datadog

**Features:**
- ✅ Pre-built MongoDB dashboards
- ✅ Anomaly detection
- ✅ Log aggregation
- ✅ APM integration
- ✅ Custom metrics

### 4.4 New Relic

**Features:**
- ✅ Real-time monitoring
- ✅ Query analysis
- ✅ Slow query tracking
- ✅ Infrastructure monitoring
- ✅ Alerting

---

## 5. Alerting Strategy

### 5.1 Alert Types

#### Threshold-based Alerts

```yaml
# Example alert rules
alerts:
  - name: HighCPUUsage
    condition: cpu_usage > 80%
    duration: 5m
    severity: warning
    
  - name: ReplicationLag
    condition: replication_lag > 10s
    duration: 2m
    severity: critical
    
  - name: LowDiskSpace
    condition: disk_free < 10%
    duration: 1m
    severity: critical
    
  - name: HighConnectionCount
    condition: connections > 80% of max
    duration: 5m
    severity: warning
```

#### Anomaly-based Alerts

```
- Sudden spike in query latency
- Unusual operation patterns
- Unexpected connection drops
- Memory usage anomalies
```

### 5.2 Alert Severity Levels

```
🔴 CRITICAL (P1):
   - Database down
   - Replication failure
   - Disk full
   - Response: Immediate (24/7)

🟡 WARNING (P2):
   - High resource usage
   - Replication lag
   - Slow queries
   - Response: Within 1 hour

🔵 INFO (P3):
   - Capacity warnings
   - Performance degradation
   - Response: Next business day
```

### 5.3 Alert Channels

```
- Email: For all alerts
- SMS: For critical alerts
- Slack/Teams: For team notifications
- PagerDuty: For on-call rotation
- Webhook: For custom integrations
```

---

## 6. Query Performance Analysis

### 6.1 Identifying Slow Queries

```javascript
// Enable profiler
db.setProfilingLevel(1, { slowms: 100 })

// Find slowest queries
db.system.profile.aggregate([
  { $match: { op: "query" } },
  { $group: {
    _id: {
      ns: "$ns",
      command: "$command"
    },
    count: { $sum: 1 },
    avgMs: { $avg: "$millis" },
    maxMs: { $max: "$millis" }
  }},
  { $sort: { avgMs: -1 } },
  { $limit: 10 }
])
```

### 6.2 Query Optimization Process

```
1. Identify slow query
   ↓
2. Run explain()
   ↓
3. Check execution plan
   - COLLSCAN? → Add index
   - IXSCAN but slow? → Check selectivity
   ↓
4. Create/optimize index
   ↓
5. Test with explain("executionStats")
   ↓
6. Verify improvement
   ↓
7. Monitor in production
```

### 6.3 Index Usage Analysis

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

// Index efficiency
db.users.find({ email: "user@example.com" }).explain("executionStats")

// Check:
// - totalKeysExamined vs nReturned (should be close)
// - totalDocsExamined (should equal nReturned)
```

---

## 7. Diagnostic Commands

### 7.1 Database Statistics

```javascript
// Database stats
db.stats()

// Collection stats
db.users.stats()

// Index stats
db.users.aggregate([{ $indexStats: {} }])
```

### 7.2 Connection Diagnostics

```javascript
// Current connections
db.serverStatus().connections

// Connection details
db.currentOp({ $all: true })

// Kill slow operation
db.killOp(opid)
```

### 7.3 Replication Diagnostics

```javascript
// Replication status
rs.status()

// Replication info
rs.printReplicationInfo()
rs.printSecondaryReplicationInfo()

// Oplog stats
db.getSiblingDB("local").oplog.rs.stats()
```

### 7.4 Sharding Diagnostics

```javascript
// Shard status
sh.status()

// Chunk distribution
db.getSiblingDB("config").chunks.aggregate([
  { $group: { _id: "$shard", count: { $sum: 1 } } }
])

// Balancer status
sh.getBalancerState()
sh.isBalancerRunning()
```

---

## 8. Performance Tuning

### 8.1 Query Optimization

```javascript
// Bad: Collection scan
db.users.find({ age: 25 })
// Solution: Add index
db.users.createIndex({ age: 1 })

// Bad: Non-selective index
db.users.find({ status: "active", age: 25 })
// Solution: Compound index with selective field first
db.users.createIndex({ age: 1, status: 1 })

// Bad: Large result set
db.users.find()
// Solution: Use pagination
db.users.find().limit(100).skip(0)
```

### 8.2 Index Optimization

```javascript
// Remove unused indexes
db.users.dropIndex("unused_index")

// Create covering index
db.users.createIndex({ email: 1, name: 1, age: 1 })
db.users.find({ email: "user@example.com" }, { name: 1, age: 1, _id: 0 })

// Use index hints
db.users.find({ email: "user@example.com" }).hint({ email: 1 })
```

### 8.3 Connection Pool Tuning

```javascript
// MongoDB connection string
mongodb://localhost:27017/?maxPoolSize=100&minPoolSize=10

// Monitor pool usage
db.serverStatus().connections
```

**Best practices:**
- `maxPoolSize`: 100-200 for most applications
- `minPoolSize`: 10-20 to avoid cold starts
- Monitor connection usage and adjust

---

## 9. Monitoring Best Practices

### 9.1 Monitoring Checklist

```
✅ Monitor key metrics (CPU, memory, disk, network)
✅ Track query performance
✅ Monitor replication lag
✅ Set up alerting
✅ Regular performance reviews
✅ Capacity planning
✅ Document baselines
✅ Test monitoring during incidents
```

### 9.2 Metrics Collection Frequency

```
Real-time (1-5 seconds):
- Current operations
- Active connections
- Lock waits

Short-term (1 minute):
- CPU, memory, disk I/O
- Operations per second
- Query latency

Medium-term (5-15 minutes):
- Replication lag
- Index usage
- Cache hit ratio

Long-term (1 hour+):
- Growth trends
- Capacity planning
- Historical analysis
```

### 9.3 Dashboard Design

```
Top-level Dashboard:
┌─────────────────────────────────────┐
│  System Health                      │
│  🟢 All systems operational         │
└─────────────────────────────────────┘

┌──────────────┬──────────────┬────────┐
│ Operations   │ Connections  │ Memory │
│ 1,234 ops/s  │ 45 / 1000   │ 65%    │
└──────────────┴──────────────┴────────┘

┌─────────────────────────────────────┐
│  Query Performance                  │
│  Avg: 12ms | P95: 45ms | P99: 120ms│
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│  Replication Lag                    │
│  Secondary-1: 0.5s                  │
│  Secondary-2: 0.3s                  │
└─────────────────────────────────────┘
```

---

## 📝 Tóm Tắt

### Monitoring Tools

1. **Built-in**: mongostat, mongotop, serverStatus, currentOp
2. **Profiler**: Track slow queries
3. **explain()**: Analyze query plans
4. **External**: Prometheus, Grafana, Datadog, New Relic

### Key Metrics

```
Performance:
- Operations per second
- Query latency
- Throughput

Resources:
- CPU, Memory, Disk I/O
- Network bandwidth
- Connections

Database:
- Replication lag
- Lock contention
- Index usage
```

### Best Practices

```
✅ Monitor proactively
✅ Set up alerts
✅ Regular performance reviews
✅ Document baselines
✅ Test monitoring system
✅ Capacity planning
```

---

## 🎯 Câu Hỏi Ôn Tập

1. Sự khác biệt giữa mongostat và mongotop?
2. Profiler level 1 và level 2 khác nhau như thế nào?
3. Metrics nào quan trọng nhất để monitor?
4. Khi nào nên alert cho replication lag?
5. Làm thế nào để identify slow queries?

---

**Next:** [02-practice.md](./02-practice.md) - Setup monitoring

