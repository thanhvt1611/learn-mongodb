# Module 3.6: Production Deployment - Theory

## 📚 Mục Tiêu Học Tập

Sau khi hoàn thành module này, bạn sẽ:
- ✅ Hiểu deployment strategies
- ✅ Setup high availability (HA)
- ✅ Implement scaling strategies
- ✅ Apply production best practices
- ✅ Plan disaster recovery
- ✅ Optimize production performance

---

## 1. Production Architecture Overview

### 1.1 Production Requirements

```
Key Requirements:
✅ High Availability (HA)
✅ Scalability (horizontal/vertical)
✅ Performance
✅ Security
✅ Monitoring
✅ Backup & Recovery
✅ Disaster Recovery
```

### 1.2 Architecture Components

```
┌─────────────────────────────────────────────────────┐
│                  Application Layer                   │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐          │
│  │  App 1   │  │  App 2   │  │  App N   │          │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘          │
└───────┼─────────────┼─────────────┼────────────────┘
        │             │             │
        └─────────────┼─────────────┘
                      │
        ┌─────────────▼─────────────┐
        │      Load Balancer         │
        │       (mongos)             │
        └─────────────┬─────────────┘
                      │
        ┌─────────────┴─────────────┐
        │                           │
┌───────▼────────┐         ┌────────▼───────┐
│  Shard 1       │         │  Shard 2       │
│  ┌──────────┐  │         │  ┌──────────┐  │
│  │ Primary  │  │         │  │ Primary  │  │
│  └────┬─────┘  │         │  └────┬─────┘  │
│       │        │         │       │        │
│  ┌────▼─────┐  │         │  ┌────▼─────┐  │
│  │Secondary │  │         │  │Secondary │  │
│  └──────────┘  │         │  └──────────┘  │
│  ┌──────────┐  │         │  ┌──────────┐  │
│  │Secondary │  │         │  │Secondary │  │
│  └──────────┘  │         │  └──────────┘  │
└────────────────┘         └────────────────┘
        │                           │
        └───────────┬───────────────┘
                    │
        ┌───────────▼───────────┐
        │   Config Servers      │
        │   (Replica Set)       │
        └───────────────────────┘
```

---

## 2. High Availability (HA)

### 2.1 Replica Set for HA

**Minimum HA Setup:**
```
3-member replica set:
- 1 Primary (read/write)
- 2 Secondaries (read-only)

Benefits:
✅ Automatic failover
✅ Data redundancy
✅ Read scaling
✅ Zero downtime maintenance
```

**Recommended HA Setup:**
```
5-member replica set:
- 1 Primary
- 2 Secondaries (data-bearing)
- 2 Secondaries (delayed/hidden for backup)

Or:
- 1 Primary
- 3 Secondaries
- 1 Arbiter (voting only, no data)
```

### 2.2 Failover Process

```
Normal Operation:
Primary ──writes──> Secondaries (replication)
   │
   └──reads──> Applications

Primary Failure:
1. Secondaries detect primary failure (heartbeat timeout)
2. Election process starts
3. Secondary with highest priority elected as new primary
4. Applications reconnect to new primary
5. Old primary rejoins as secondary when recovered

Typical failover time: 10-30 seconds
```

### 2.3 Read Preference

```javascript
// Primary (default) - all reads from primary
{ readPreference: "primary" }

// PrimaryPreferred - primary if available, else secondary
{ readPreference: "primaryPreferred" }

// Secondary - read from secondaries only
{ readPreference: "secondary" }

// SecondaryPreferred - secondary if available, else primary
{ readPreference: "secondaryPreferred" }

// Nearest - lowest network latency
{ readPreference: "nearest" }
```

### 2.4 Write Concern for HA

```javascript
// Wait for majority acknowledgment (recommended for HA)
{ writeConcern: { w: "majority", j: true, wtimeout: 5000 } }

// w: "majority" - wait for majority of replica set members
// j: true - wait for journal commit
// wtimeout: 5000 - timeout after 5 seconds
```

---

## 3. Scaling Strategies

### 3.1 Vertical Scaling

**Scale Up:**
```
Increase resources on existing servers:
- More CPU cores
- More RAM
- Faster storage (SSD, NVMe)
- Better network

Pros:
✅ Simple to implement
✅ No application changes

Cons:
❌ Hardware limits
❌ Single point of failure
❌ Expensive at scale
```

### 3.2 Horizontal Scaling (Sharding)

**Scale Out:**
```
Distribute data across multiple servers:
- Add more shards
- Distribute load
- Increase capacity

Pros:
✅ Near-infinite scalability
✅ Better fault tolerance
✅ Cost-effective

Cons:
❌ Complex setup
❌ Operational overhead
❌ Query routing complexity
```

### 3.3 When to Shard?

```
Consider sharding when:
✅ Data size > 2TB
✅ Working set > available RAM
✅ Write throughput exceeds single server capacity
✅ Need geographic distribution

Don't shard if:
❌ Data size < 500GB
❌ Simple queries
❌ Limited operational resources
❌ Can scale vertically
```

---

## 4. Deployment Strategies

### 4.1 Deployment Environments

```
Development → Staging → Production

Development:
- Single node
- Minimal resources
- Frequent changes

Staging:
- Replica set (3 members)
- Production-like data
- Testing ground

Production:
- Replica set or sharded cluster
- High availability
- Monitoring & alerting
- Backup & recovery
```

### 4.2 Deployment Patterns

**Pattern 1: Blue-Green Deployment**
```
Blue (Current):     Green (New):
┌──────────┐       ┌──────────┐
│ App v1.0 │       │ App v2.0 │
└────┬─────┘       └────┬─────┘
     │                  │
     └────┬─────────────┘
          │
    ┌─────▼─────┐
    │  MongoDB  │
    │ (Shared)  │
    └───────────┘

Steps:
1. Deploy new version (Green)
2. Test Green environment
3. Switch traffic to Green
4. Keep Blue for rollback
```

**Pattern 2: Rolling Deployment**
```
Step 1: Update Secondary 1
Step 2: Update Secondary 2
Step 3: Step down Primary
Step 4: Update old Primary (now Secondary)

Zero downtime deployment
```

**Pattern 3: Canary Deployment**
```
Route small % of traffic to new version:
- 5% → New version
- 95% → Old version

Monitor metrics, gradually increase %
```

### 4.3 Connection String Best Practices

```javascript
// ❌ Bad: Single host
mongodb://server1:27017/mydb

// ✅ Good: Replica set with all members
mongodb://server1:27017,server2:27017,server3:27017/mydb?replicaSet=rs0

// ✅ Better: With options
mongodb://server1:27017,server2:27017,server3:27017/mydb?replicaSet=rs0&readPreference=secondaryPreferred&maxPoolSize=50&retryWrites=true

// ✅ Best: MongoDB Atlas connection string
mongodb+srv://cluster0.example.mongodb.net/mydb?retryWrites=true&w=majority
```

---

## 5. Performance Optimization

### 5.1 Hardware Recommendations

```
CPU:
- Modern multi-core processors
- 8+ cores for production
- Higher clock speed > more cores

RAM:
- Working set should fit in RAM
- Minimum: 16GB
- Recommended: 64GB+
- Formula: (Index size + Working set) * 1.5

Storage:
- SSD or NVMe (required)
- RAID 10 for redundancy
- Separate volumes for data, logs, journal

Network:
- 10 Gbps+ for production
- Low latency between replica set members
- Dedicated network for replication
```

### 5.2 Operating System Tuning

```bash
# Disable Transparent Huge Pages (THP)
echo never > /sys/kernel/mm/transparent_hugepage/enabled
echo never > /sys/kernel/mm/transparent_hugepage/defrag

# Set ulimit
ulimit -n 64000  # Open files
ulimit -u 64000  # User processes

# Disable NUMA
numactl --interleave=all mongod ...

# Set swappiness
sysctl vm.swappiness=1

# Set readahead
blockdev --setra 32 /dev/sda
```

### 5.3 MongoDB Configuration

```yaml
# mongod.conf

# Storage
storage:
  dbPath: /data/db
  journal:
    enabled: true
  wiredTiger:
    engineConfig:
      cacheSizeGB: 32  # 50-60% of RAM
      journalCompressor: snappy
    collectionConfig:
      blockCompressor: snappy
    indexConfig:
      prefixCompression: true

# Replication
replication:
  replSetName: rs0
  oplogSizeMB: 10240  # 10GB

# Network
net:
  port: 27017
  bindIp: 0.0.0.0
  maxIncomingConnections: 65536

# Security
security:
  authorization: enabled
  keyFile: /etc/mongodb/keyfile

# Operation Profiling
operationProfiling:
  mode: slowOp
  slowOpThresholdMs: 100

# Logging
systemLog:
  destination: file
  path: /var/log/mongodb/mongod.log
  logAppend: true
  logRotate: reopen
```

---

## 6. Security Best Practices

### 6.1 Security Checklist

```
✅ Enable authentication
✅ Use role-based access control (RBAC)
✅ Enable TLS/SSL encryption
✅ Use firewall rules
✅ Enable audit logging
✅ Encrypt data at rest
✅ Regular security updates
✅ Strong passwords
✅ Principle of least privilege
✅ Network isolation
```

### 6.2 Network Security

```
Firewall Rules:
- Allow only necessary ports (27017-27019)
- Whitelist application servers only
- Block public internet access
- Use VPN for remote access

Network Segmentation:
┌─────────────────┐
│  Public Zone    │
│  (Load Balancer)│
└────────┬────────┘
         │
┌────────▼────────┐
│  App Zone       │
│  (App Servers)  │
└────────┬────────┘
         │
┌────────▼────────┐
│  Database Zone  │
│  (MongoDB)      │
└─────────────────┘
```

### 6.3 Authentication & Authorization

```javascript
// Create admin user
use admin
db.createUser({
  user: "admin",
  pwd: "strongPassword123!",
  roles: ["root"]
})

// Create application user
use mydb
db.createUser({
  user: "appUser",
  pwd: "appPassword123!",
  roles: [
    { role: "readWrite", db: "mydb" }
  ]
})

// Create read-only user
db.createUser({
  user: "reportUser",
  pwd: "reportPassword123!",
  roles: [
    { role: "read", db: "mydb" }
  ]
})
```

---

## 7. Monitoring & Alerting

### 7.1 Key Metrics to Monitor

```
Performance Metrics:
- Operations per second (OPS)
- Query execution time
- Connection count
- Cache hit ratio

Resource Metrics:
- CPU usage
- Memory usage (resident, virtual)
- Disk I/O
- Network throughput

Replication Metrics:
- Replication lag
- Oplog window
- Election count

Database Metrics:
- Database size
- Collection count
- Index size
- Lock percentage
```

### 7.2 Alerting Thresholds

```
Critical Alerts (P1):
- Primary down
- Replication lag > 60s
- Disk usage > 90%
- CPU > 90% for 5+ minutes
- Memory > 95%
- Connection pool exhausted

Warning Alerts (P2):
- Replication lag > 10s
- Disk usage > 80%
- CPU > 80% for 10+ minutes
- Slow queries > 1000ms
- Connection count > 80% of max

Info Alerts (P3):
- Backup completion
- Index build completion
- Configuration changes
```

### 7.3 Monitoring Tools

```
Built-in:
- mongostat
- mongotop
- db.serverStatus()
- db.currentOp()

Third-party:
- MongoDB Atlas (managed)
- Ops Manager (self-hosted)
- Prometheus + Grafana
- Datadog
- New Relic
- PMM (Percona Monitoring)
```

---

## 8. Backup & Disaster Recovery

### 8.1 Backup Strategy

```
3-2-1 Rule:
- 3 copies of data
- 2 different storage types
- 1 offsite backup

Backup Types:
1. Logical (mongodump)
   - Flexible, portable
   - Slower for large datasets

2. Physical (filesystem snapshot)
   - Fast, efficient
   - Requires consistent state

3. Continuous (oplog backup)
   - Point-in-time recovery
   - Minimal data loss
```

### 8.2 Backup Schedule

```
Daily:
- Full backup at 2 AM
- Retention: 7 days

Weekly:
- Full backup on Sunday
- Retention: 4 weeks

Monthly:
- Full backup on 1st day
- Retention: 12 months

Continuous:
- Oplog backup every 5 minutes
- Retention: 7 days
```

### 8.3 Disaster Recovery Plan

```
RTO (Recovery Time Objective):
- How long to restore service?
- Target: < 1 hour

RPO (Recovery Point Objective):
- How much data loss acceptable?
- Target: < 5 minutes

DR Procedures:
1. Detect failure
2. Assess damage
3. Restore from backup
4. Verify data integrity
5. Resume operations
6. Post-mortem analysis
```

---

## 9. Capacity Planning

### 9.1 Growth Estimation

```
Calculate growth rate:
- Current data size: 500 GB
- Monthly growth: 50 GB
- 12-month projection: 500 + (50 * 12) = 1,100 GB

Plan for 2x growth:
- Provision for: 2,200 GB
- Add buffer: 2,500 GB (safety margin)
```

### 9.2 Resource Planning

```
Storage:
- Data size * 2 (for indexes)
- + 20% (for growth)
- + Backup storage

RAM:
- Working set + Index size
- Minimum: 16 GB
- Recommended: 64 GB+

CPU:
- 8 cores minimum
- 16+ cores for high load

Network:
- 10 Gbps for production
- Consider replication traffic
```

### 9.3 Scaling Timeline

```
Month 0-6:
- Single replica set (3 members)
- Vertical scaling as needed

Month 6-12:
- Add read replicas
- Optimize indexes
- Consider caching

Month 12-18:
- Evaluate sharding
- Plan shard key
- Test sharded cluster

Month 18+:
- Implement sharding
- Add shards as needed
- Continuous optimization
```

---

## 10. Production Checklist

### 10.1 Pre-Deployment Checklist

```
Infrastructure:
☐ Replica set configured (3+ members)
☐ Hardware meets requirements
☐ Network configured
☐ Firewall rules set
☐ DNS configured

Security:
☐ Authentication enabled
☐ TLS/SSL configured
☐ Users and roles created
☐ Audit logging enabled
☐ Encryption at rest (if required)

Configuration:
☐ mongod.conf optimized
☐ OS tuning applied
☐ Connection pooling configured
☐ Read/write concerns set
☐ Indexes created

Monitoring:
☐ Monitoring tools installed
☐ Alerts configured
☐ Dashboards created
☐ Log aggregation setup

Backup:
☐ Backup strategy defined
☐ Backup scripts tested
☐ Restore procedure documented
☐ Offsite backup configured

Documentation:
☐ Architecture documented
☐ Runbooks created
☐ Contact list updated
☐ Escalation procedures defined
```

### 10.2 Post-Deployment Checklist

```
Day 1:
☐ Monitor all metrics
☐ Check replication status
☐ Verify backups running
☐ Test failover (in staging)

Week 1:
☐ Review slow query log
☐ Optimize indexes
☐ Check disk usage trends
☐ Verify monitoring alerts

Month 1:
☐ Performance review
☐ Capacity planning review
☐ Security audit
☐ Disaster recovery drill
```

---

## 11. Common Production Issues

### 11.1 Performance Issues

```
Issue: Slow Queries
Causes:
- Missing indexes
- Inefficient queries
- Large result sets

Solutions:
- Create appropriate indexes
- Use explain() to analyze
- Implement pagination
- Use projection to limit fields

Issue: High CPU Usage
Causes:
- Collection scans
- Complex aggregations
- Insufficient indexes

Solutions:
- Add indexes
- Optimize queries
- Use aggregation pipeline efficiently
- Consider read replicas

Issue: Memory Pressure
Causes:
- Working set > RAM
- Too many connections
- Large documents

Solutions:
- Add more RAM
- Optimize queries
- Implement connection pooling
- Archive old data
```

### 11.2 Replication Issues

```
Issue: Replication Lag
Causes:
- Network latency
- High write load
- Slow secondary hardware

Solutions:
- Upgrade network
- Scale writes (sharding)
- Upgrade secondary hardware
- Increase oplog size

Issue: Failed Elections
Causes:
- Network partitions
- Incorrect priority settings
- Insufficient voting members

Solutions:
- Fix network issues
- Review replica set configuration
- Ensure odd number of voting members
```

---

## 📝 Tóm Tắt

### Production Architecture

```
Components:
- Replica Set (HA)
- Sharding (Scalability)
- Load Balancing (mongos)
- Monitoring
- Backup & Recovery
```

### Best Practices

```
✅ Use replica sets (minimum 3 members)
✅ Enable authentication and TLS
✅ Monitor all key metrics
✅ Implement automated backups
✅ Plan for capacity growth
✅ Document everything
✅ Test disaster recovery
✅ Regular security audits
✅ Performance optimization
✅ Use connection pooling
```

### Key Metrics

```
- Operations per second
- Replication lag
- CPU/Memory usage
- Disk I/O
- Connection count
- Cache hit ratio
```

---

## 🎯 Câu Hỏi Ôn Tập

1. Replica set cần tối thiểu bao nhiêu members cho HA?
2. Khi nào nên consider sharding?
3. Write concern "majority" có ý nghĩa gì?
4. 3-2-1 backup rule là gì?
5. RTO và RPO khác nhau như thế nào?

---

**Next:** [02-practice.md](./02-practice.md) - Deploy production setup

