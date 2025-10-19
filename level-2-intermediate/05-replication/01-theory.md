# 📚 Module 2.5: Replication - Lý Thuyết

## 🎯 Mục Tiêu

Sau khi hoàn thành module này, bạn sẽ:
- ✅ Hiểu replica sets trong MongoDB
- ✅ Cấu hình replica set
- ✅ Hiểu failover mechanism
- ✅ Xử lý replication lag
- ✅ Sử dụng read preferences

---

## 📖 Nội Dung

### 1. What is Replication?

#### Replication Concept
```
Replication = Copying data across multiple servers

Benefits:
- High Availability
- Data Redundancy
- Disaster Recovery
- Read Scalability
```

#### MongoDB Replica Set
```
Replica Set = Group of MongoDB instances

Components:
- Primary: Receives all writes
- Secondary: Replicates from primary
- Arbiter: Votes in elections (optional)
```

---

### 2. Replica Set Architecture

#### Basic Architecture
```
┌─────────────┐
│   Primary   │ ◄─── Writes
└──────┬──────┘
       │
       ├──────► ┌───────────┐
       │        │ Secondary │
       │        └───────────┘
       │
       └──────► ┌───────────┐
                │ Secondary │
                └───────────┘
```

#### With Arbiter
```
┌─────────────┐
│   Primary   │
└──────┬──────┘
       │
       ├──────► ┌───────────┐
       │        │ Secondary │
       │        └───────────┘
       │
       └──────► ┌──────────┐
                │ Arbiter  │
                └──────────┘
```

---

### 3. Replica Set Configuration

#### Initialize Replica Set
```javascript
// Connect to MongoDB instance
mongosh --port 27017

// Initialize replica set
rs.initiate({
  _id: "myReplicaSet",
  members: [
    { _id: 0, host: "localhost:27017" }
  ]
})
```

#### Add Members
```javascript
// Add secondary
rs.add("localhost:27018")

// Add another secondary
rs.add("localhost:27019")

// Add arbiter
rs.addArb("localhost:27020")
```

#### Check Status
```javascript
// Check replica set status
rs.status()

// Check configuration
rs.conf()

// Check if primary
db.isMaster()
```

---

### 4. Failover Mechanism

#### Automatic Failover
```
1. Primary becomes unavailable
2. Secondaries detect failure (heartbeat)
3. Election starts
4. New primary elected
5. Applications reconnect to new primary
```

#### Election Process
```javascript
// Election happens when:
// - Primary becomes unavailable
// - rs.stepDown() is called
// - Priority changes

// Election factors:
// - Priority (higher = more likely)
// - Data freshness (more recent = more likely)
// - Network connectivity
```

#### Manual Failover
```javascript
// Step down primary
rs.stepDown()

// Force reconfiguration
rs.reconfig(config, { force: true })
```

---

### 5. Read Preferences

#### Read Preference Modes
```javascript
// primary: Read from primary only (default)
{ readPreference: "primary" }

// primaryPreferred: Read from primary, fallback to secondary
{ readPreference: "primaryPreferred" }

// secondary: Read from secondary only
{ readPreference: "secondary" }

// secondaryPreferred: Read from secondary, fallback to primary
{ readPreference: "secondaryPreferred" }

// nearest: Read from nearest member
{ readPreference: "nearest" }
```

#### Using Read Preferences
```javascript
// Connection string
mongodb://localhost:27017/?readPreference=secondary

// Node.js driver
const client = new MongoClient(uri, {
  readPreference: "secondaryPreferred"
})

// Per query
db.collection("users").find({}).readPref("secondary")
```

---

### 6. Write Concerns

#### Write Concern Levels
```javascript
// w: 1 - Acknowledged by primary
{ writeConcern: { w: 1 } }

// w: "majority" - Acknowledged by majority
{ writeConcern: { w: "majority" } }

// w: 2 - Acknowledged by primary + 1 secondary
{ writeConcern: { w: 2 } }

// j: true - Written to journal
{ writeConcern: { w: "majority", j: true } }
```

#### Using Write Concerns
```javascript
// Insert with write concern
db.collection("users").insertOne(
  { name: "John" },
  { writeConcern: { w: "majority", j: true } }
)

// Update with write concern
db.collection("users").updateOne(
  { _id: 1 },
  { $set: { status: "active" } },
  { writeConcern: { w: 2 } }
)
```

---

### 7. Replication Lag

#### What is Replication Lag?
```
Replication Lag = Time difference between primary and secondary

Causes:
- Network latency
- High write load
- Slow secondary hardware
- Long-running operations
```

#### Monitor Replication Lag
```javascript
// Check replication lag
rs.printSlaveReplicationInfo()

// Check oplog status
rs.printReplicationInfo()

// Get replica set status
rs.status()
```

#### Handle Replication Lag
```javascript
// Use read concern "majority"
db.collection("users").find({}).readConcern("majority")

// Use write concern "majority"
db.collection("users").insertOne(
  { name: "John" },
  { writeConcern: { w: "majority" } }
)
```

---

### 8. Oplog

#### What is Oplog?
```
Oplog = Operations Log

- Capped collection
- Stores all write operations
- Used for replication
- Used for point-in-time recovery
```

#### View Oplog
```javascript
// Switch to local database
use local

// View oplog entries
db.oplog.rs.find().sort({ $natural: -1 }).limit(10)

// Check oplog size
db.oplog.rs.stats()
```

---

### 9. Member Configuration

#### Priority
```javascript
// Set member priority
cfg = rs.conf()
cfg.members[1].priority = 2  // Higher priority
rs.reconfig(cfg)

// Priority 0 = never becomes primary
cfg.members[2].priority = 0
rs.reconfig(cfg)
```

#### Hidden Members
```javascript
// Hidden member (not visible to applications)
cfg = rs.conf()
cfg.members[2].hidden = true
cfg.members[2].priority = 0
rs.reconfig(cfg)
```

#### Delayed Members
```javascript
// Delayed member (for disaster recovery)
cfg = rs.conf()
cfg.members[2].slaveDelay = 3600  // 1 hour delay
cfg.members[2].priority = 0
cfg.members[2].hidden = true
rs.reconfig(cfg)
```

---

### 10. Best Practices

#### 1. Use Odd Number of Members
```
✅ Good: 3, 5, 7 members
❌ Bad: 2, 4, 6 members

Reason: Avoid split-brain scenarios
```

#### 2. Use Write Concern "majority"
```javascript
// ✅ Good: Ensure data durability
db.collection.insertOne(
  { ... },
  { writeConcern: { w: "majority" } }
)

// ❌ Bad: Risk of data loss
db.collection.insertOne({ ... })
```

#### 3. Monitor Replication Lag
```javascript
// ✅ Good: Regular monitoring
setInterval(() => {
  rs.printSlaveReplicationInfo()
}, 60000)

// ❌ Bad: No monitoring
```

#### 4. Use Appropriate Read Preferences
```javascript
// ✅ Good: Read from secondary for analytics
db.collection.find({}).readPref("secondary")

// ❌ Bad: Always read from primary
db.collection.find({})
```

---

## 🎓 Tóm Tắt

| Concept | Description |
|---------|-------------|
| Replica Set | Group of MongoDB instances |
| Primary | Receives all writes |
| Secondary | Replicates from primary |
| Failover | Automatic election of new primary |
| Read Preference | Where to read data from |
| Write Concern | Acknowledgment level for writes |
| Replication Lag | Time difference between primary and secondary |
| Oplog | Operations log for replication |

---

## 📚 Tài Liệu Tham Khảo

- [MongoDB Replication](https://docs.mongodb.com/manual/replication/)
- [Replica Set Configuration](https://docs.mongodb.com/manual/reference/replica-configuration/)
- [Read Preference](https://docs.mongodb.com/manual/core/read-preference/)
- [Write Concern](https://docs.mongodb.com/manual/reference/write-concern/)

---

**Lý Thuyết Hoàn Thành ✅**

