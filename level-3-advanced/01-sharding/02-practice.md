# Module 3.1: Sharding - Practice

## 🎯 Mục Tiêu

Trong bài thực hành này, bạn sẽ:
- ✅ Setup sharded cluster locally
- ✅ Enable sharding trên database và collection
- ✅ Test shard key strategies
- ✅ Monitor chunk distribution
- ✅ Thực hiện queries trên sharded cluster

---

## 1. Setup Sharded Cluster

### 1.1 Architecture Overview

```
Setup gồm:
- 2 Shards (mỗi shard là 1 replica set với 1 node)
- 1 Config Server (replica set với 1 node)
- 1 mongos (query router)
```

### 1.2 Create Directories

```bash
# Create directories for data
mkdir -p data/shard1
mkdir -p data/shard2
mkdir -p data/config

# Create directories for logs
mkdir -p logs
```

### 1.3 Start Config Server

```bash
# Start config server
mongod --configsvr --replSet configRS --port 27019 --dbpath data/config --logpath logs/config.log --fork

# Connect to config server
mongosh --port 27019

# Initiate replica set
rs.initiate({
  _id: "configRS",
  configsvr: true,
  members: [
    { _id: 0, host: "localhost:27019" }
  ]
})

# Exit
exit
```

### 1.4 Start Shard Servers

```bash
# Start shard 1
mongod --shardsvr --replSet shard1RS --port 27018 --dbpath data/shard1 --logpath logs/shard1.log --fork

# Connect to shard 1
mongosh --port 27018

# Initiate replica set
rs.initiate({
  _id: "shard1RS",
  members: [
    { _id: 0, host: "localhost:27018" }
  ]
})

# Exit
exit

# Start shard 2
mongod --shardsvr --replSet shard2RS --port 27020 --dbpath data/shard2 --logpath logs/shard2.log --fork

# Connect to shard 2
mongosh --port 27020

# Initiate replica set
rs.initiate({
  _id: "shard2RS",
  members: [
    { _id: 0, host: "localhost:27020" }
  ]
})

# Exit
exit
```

### 1.5 Start mongos

```bash
# Start mongos
mongos --configdb configRS/localhost:27019 --port 27017 --logpath logs/mongos.log --fork
```

### 1.6 Add Shards to Cluster

```bash
# Connect to mongos
mongosh --port 27017

# Add shards
sh.addShard("shard1RS/localhost:27018")
sh.addShard("shard2RS/localhost:27020")

# Verify shards
sh.status()
```

**Output:**
```javascript
sharding version: {
  "_id" : 1,
  "minCompatibleVersion" : 5,
  "currentVersion" : 6,
  "clusterId" : ObjectId("...")
}

shards:
  {  "_id" : "shard1RS",  "host" : "shard1RS/localhost:27018",  "state" : 1 }
  {  "_id" : "shard2RS",  "host" : "shard2RS/localhost:27020",  "state" : 1 }
```

---

## 2. Enable Sharding

### 2.1 Enable Sharding on Database

```javascript
// Enable sharding on database
sh.enableSharding("ecommerce")

// Verify
db.adminCommand({ listDatabases: 1 })
```

### 2.2 Create Sample Data

```javascript
// Switch to database
use ecommerce

// Create users collection
db.users.insertMany([
  {
    userId: 1,
    name: "Alice",
    email: "alice@example.com",
    country: "Vietnam",
    createdAt: new Date()
  },
  {
    userId: 2,
    name: "Bob",
    email: "bob@example.com",
    country: "USA",
    createdAt: new Date()
  },
  {
    userId: 3,
    name: "Charlie",
    email: "charlie@example.com",
    country: "UK",
    createdAt: new Date()
  }
])

// Insert more users (for testing distribution)
for (let i = 4; i <= 1000; i++) {
  db.users.insertOne({
    userId: i,
    name: `User ${i}`,
    email: `user${i}@example.com`,
    country: ["Vietnam", "USA", "UK", "Japan", "Singapore"][i % 5],
    createdAt: new Date()
  })
}
```

---

## 3. Shard Collection - Hashed Key

### 3.1 Shard with Hashed Key

```javascript
// Shard collection with hashed userId
sh.shardCollection("ecommerce.users", { userId: "hashed" })

// Verify sharding
db.users.getShardDistribution()
```

**Output:**
```
Shard shard1RS at shard1RS/localhost:27018
 data : 50KiB docs : 500 chunks : 2
 estimated data per chunk : 25KiB
 estimated docs per chunk : 250

Shard shard2RS at shard2RS/localhost:27020
 data : 50KiB docs : 500 chunks : 2
 estimated data per chunk : 25KiB
 estimated docs per chunk : 250

Totals
 data : 100KiB docs : 1000 chunks : 4
 Shard shard1RS contains 50% data, 50% docs in cluster
 Shard shard2RS contains 50% data, 50% docs in cluster
```

### 3.2 Check Chunk Distribution

```javascript
// View chunks
db.getSiblingDB("config").chunks.find({ ns: "ecommerce.users" }).pretty()
```

**Output:**
```javascript
{
  "_id" : "ecommerce.users-userId_MinKey",
  "ns" : "ecommerce.users",
  "min" : { "userId" : { "$minKey" : 1 } },
  "max" : { "userId" : NumberLong("-4611686018427387902") },
  "shard" : "shard1RS"
}
{
  "_id" : "ecommerce.users-userId_-4611686018427387902",
  "ns" : "ecommerce.users",
  "min" : { "userId" : NumberLong("-4611686018427387902") },
  "max" : { "userId" : NumberLong(0) },
  "shard" : "shard2RS"
}
```

---

## 4. Shard Collection - Range Key

### 4.1 Create Orders Collection

```javascript
// Create orders
for (let i = 1; i <= 1000; i++) {
  db.orders.insertOne({
    orderId: i,
    userId: Math.floor(Math.random() * 1000) + 1,
    amount: Math.floor(Math.random() * 1000) + 10,
    orderDate: new Date(2025, 0, Math.floor(Math.random() * 30) + 1),
    status: ["pending", "completed", "cancelled"][Math.floor(Math.random() * 3)]
  })
}
```

### 4.2 Shard with Range Key

```javascript
// Shard collection with range-based key
sh.shardCollection("ecommerce.orders", { orderDate: 1 })

// Check distribution
db.orders.getShardDistribution()
```

---

## 5. Query Testing

### 5.1 Targeted Query (Efficient)

```javascript
// Query with shard key - goes to 1 shard
db.users.find({ userId: 123 }).explain("executionStats")
```

**Check output:**
```javascript
// Look for:
"shards" : {
  "shard1RS/localhost:27018" : {
    // Only 1 shard queried
  }
}
```

### 5.2 Broadcast Query (Inefficient)

```javascript
// Query without shard key - goes to all shards
db.users.find({ email: "user123@example.com" }).explain("executionStats")
```

**Check output:**
```javascript
// Look for:
"shards" : {
  "shard1RS/localhost:27018" : { ... },
  "shard2RS/localhost:27020" : { ... }
  // Both shards queried
}
```

### 5.3 Range Query on Hashed Key

```javascript
// Range query on hashed key - broadcast to all shards
db.users.find({ userId: { $gte: 100, $lte: 200 } }).explain("executionStats")

// Hashed keys don't support efficient range queries
```

### 5.4 Range Query on Range Key

```javascript
// Range query on range-based key - may target specific shards
db.orders.find({ 
  orderDate: { 
    $gte: new Date(2025, 0, 1), 
    $lt: new Date(2025, 0, 15) 
  } 
}).explain("executionStats")
```

---

## 6. Compound Shard Key

### 6.1 Create Events Collection

```javascript
// Create events with compound key
for (let i = 1; i <= 1000; i++) {
  db.events.insertOne({
    country: ["Vietnam", "USA", "UK", "Japan"][i % 4],
    userId: Math.floor(Math.random() * 1000) + 1,
    eventType: ["page_view", "click", "purchase"][Math.floor(Math.random() * 3)],
    timestamp: new Date()
  })
}
```

### 6.2 Shard with Compound Key

```javascript
// Shard with compound key
sh.shardCollection("ecommerce.events", { country: 1, userId: 1 })

// Check distribution
db.events.getShardDistribution()
```

### 6.3 Query with Compound Key

```javascript
// ✅ Efficient: Both fields in shard key
db.events.find({ 
  country: "Vietnam", 
  userId: 123 
}).explain("executionStats")

// ⚠️ Less efficient: Only first field
db.events.find({ 
  country: "Vietnam" 
}).explain("executionStats")

// ❌ Inefficient: Only second field
db.events.find({ 
  userId: 123 
}).explain("executionStats")
```

---

## 7. Monitoring và Management

### 7.1 Check Cluster Status

```javascript
// Detailed cluster status
sh.status()

// Shard distribution for collection
db.users.getShardDistribution()

// List all sharded collections
db.getSiblingDB("config").collections.find().pretty()
```

### 7.2 Balancer Management

```javascript
// Check balancer status
sh.getBalancerState()

// Check if balancer is running
sh.isBalancerRunning()

// Stop balancer (for maintenance)
sh.stopBalancer()

// Start balancer
sh.startBalancer()

// Set balancer window (only run during off-peak hours)
db.getSiblingDB("config").settings.update(
  { _id: "balancer" },
  { 
    $set: { 
      activeWindow: { 
        start: "23:00", 
        stop: "06:00" 
      } 
    } 
  },
  { upsert: true }
)
```

### 7.3 Manual Chunk Operations

```javascript
// Split chunk manually
sh.splitAt("ecommerce.users", { userId: 500 })

// Move chunk manually
sh.moveChunk("ecommerce.users", { userId: 500 }, "shard2RS")

// Check chunk count per shard
db.getSiblingDB("config").chunks.aggregate([
  { $group: { _id: "$shard", count: { $sum: 1 } } }
])
```

---

## 8. Performance Testing

### 8.1 Insert Performance

```javascript
// Test insert performance
const startTime = new Date()

for (let i = 1001; i <= 2000; i++) {
  db.users.insertOne({
    userId: i,
    name: `User ${i}`,
    email: `user${i}@example.com`,
    country: ["Vietnam", "USA", "UK"][i % 3]
  })
}

const endTime = new Date()
print(`Inserted 1000 documents in ${endTime - startTime}ms`)
```

### 8.2 Query Performance

```javascript
// Targeted query performance
const start1 = new Date()
db.users.find({ userId: 1500 }).toArray()
const end1 = new Date()
print(`Targeted query: ${end1 - start1}ms`)

// Broadcast query performance
const start2 = new Date()
db.users.find({ email: "user1500@example.com" }).toArray()
const end2 = new Date()
print(`Broadcast query: ${end2 - start2}ms`)
```

---

## 9. Cleanup

### 9.1 Stop All Processes

```bash
# Stop mongos
mongosh --port 27017 --eval "db.adminCommand({ shutdown: 1 })"

# Stop shards
mongosh --port 27018 --eval "db.adminCommand({ shutdown: 1 })"
mongosh --port 27020 --eval "db.adminCommand({ shutdown: 1 })"

# Stop config server
mongosh --port 27019 --eval "db.adminCommand({ shutdown: 1 })"
```

### 9.2 Clean Data (Optional)

```bash
# Remove data directories
rm -rf data/
rm -rf logs/
```

---

## 📝 Tóm Tắt

### Setup Steps

1. Start config server (port 27019)
2. Start shard servers (ports 27018, 27020)
3. Start mongos (port 27017)
4. Add shards to cluster
5. Enable sharding on database
6. Shard collections

### Shard Key Strategies

```javascript
// Hashed key - even distribution
sh.shardCollection("db.collection", { field: "hashed" })

// Range key - range queries
sh.shardCollection("db.collection", { field: 1 })

// Compound key - balanced approach
sh.shardCollection("db.collection", { field1: 1, field2: 1 })
```

### Query Performance

```
Targeted Query (có shard key) >> Broadcast Query (không có shard key)
```

---

**Next:** [03-exercises.md](./03-exercises.md) - Sharding exercises

