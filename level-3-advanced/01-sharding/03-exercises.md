# Module 3.1: Sharding - Exercises

## 📚 Hướng Dẫn

Hoàn thành các bài tập sau để thực hành sharding. Mỗi bài tập có:
- ✅ Yêu cầu
- 💡 Gợi ý
- ✔️ Đáp án

---

## Exercise 1: Setup Sharded Cluster (⭐)

### Yêu cầu

Setup một sharded cluster với:
- 3 shards (mỗi shard là 1-node replica set)
- 1 config server (1-node replica set)
- 1 mongos

### Gợi ý

```bash
# Ports:
# Config: 27019
# Shard 1: 27018
# Shard 2: 27020
# Shard 3: 27021
# mongos: 27017
```

### Đáp án

<details>
<summary>Xem đáp án</summary>

```bash
# 1. Create directories
mkdir -p data/{shard1,shard2,shard3,config} logs

# 2. Start config server
mongod --configsvr --replSet configRS --port 27019 --dbpath data/config --logpath logs/config.log --fork

mongosh --port 27019 --eval 'rs.initiate({_id:"configRS",configsvr:true,members:[{_id:0,host:"localhost:27019"}]})'

# 3. Start shards
mongod --shardsvr --replSet shard1RS --port 27018 --dbpath data/shard1 --logpath logs/shard1.log --fork
mongosh --port 27018 --eval 'rs.initiate({_id:"shard1RS",members:[{_id:0,host:"localhost:27018"}]})'

mongod --shardsvr --replSet shard2RS --port 27020 --dbpath data/shard2 --logpath logs/shard2.log --fork
mongosh --port 27020 --eval 'rs.initiate({_id:"shard2RS",members:[{_id:0,host:"localhost:27020"}]})'

mongod --shardsvr --replSet shard3RS --port 27021 --dbpath data/shard3 --logpath logs/shard3.log --fork
mongosh --port 27021 --eval 'rs.initiate({_id:"shard3RS",members:[{_id:0,host:"localhost:27021"}]})'

# 4. Start mongos
mongos --configdb configRS/localhost:27019 --port 27017 --logpath logs/mongos.log --fork

# 5. Add shards
mongosh --port 27017 --eval '
  sh.addShard("shard1RS/localhost:27018");
  sh.addShard("shard2RS/localhost:27020");
  sh.addShard("shard3RS/localhost:27021");
  sh.status();
'
```

</details>

---

## Exercise 2: Chọn Shard Key (⭐⭐)

### Yêu cầu

Cho các collections sau, chọn shard key phù hợp và giải thích lý do:

**Collection 1: Users**
```javascript
{
  _id: ObjectId,
  userId: Number,
  email: String,
  country: String,
  createdAt: Date
}
```

**Collection 2: Orders**
```javascript
{
  _id: ObjectId,
  orderId: Number,
  customerId: Number,
  orderDate: Date,
  amount: Number
}
```

**Collection 3: Logs**
```javascript
{
  _id: ObjectId,
  timestamp: Date,
  level: String,  // "info", "warning", "error"
  message: String,
  serverId: String
}
```

### Gợi ý

Xem xét:
- Cardinality
- Distribution
- Query patterns
- Monotonicity

### Đáp án

<details>
<summary>Xem đáp án</summary>

**Collection 1: Users**
```javascript
// ✅ BEST: Hashed userId
sh.shardCollection("db.users", { userId: "hashed" })

// Lý do:
// - High cardinality (unique per user)
// - Even distribution
// - Tránh hotspot từ sequential userId
```

**Collection 2: Orders**
```javascript
// ✅ BEST: Compound key
sh.shardCollection("db.orders", { customerId: 1, orderDate: 1 })

// Lý do:
// - customerId: High cardinality, good distribution
// - orderDate: Hỗ trợ time-based queries
// - Queries thường filter by customer + date range
```

**Collection 3: Logs**
```javascript
// ✅ BEST: Compound key
sh.shardCollection("db.logs", { serverId: 1, timestamp: 1 })

// Lý do:
// - serverId: Distribute by server
// - timestamp: Hỗ trợ time-based queries
// - Tránh hotspot từ monotonic timestamp
```

</details>

---

## Exercise 3: Shard E-commerce Database (⭐⭐)

### Yêu cầu

Tạo và shard một e-commerce database với:

1. **Products collection** (10,000 documents)
   - productId, name, category, price, stock

2. **Customers collection** (5,000 documents)
   - customerId, name, email, country

3. **Orders collection** (20,000 documents)
   - orderId, customerId, productId, quantity, orderDate

Chọn shard key phù hợp cho mỗi collection.

### Gợi ý

```javascript
// Enable sharding
sh.enableSharding("ecommerce")

// Shard collections
sh.shardCollection("ecommerce.products", { ... })
sh.shardCollection("ecommerce.customers", { ... })
sh.shardCollection("ecommerce.orders", { ... })
```

### Đáp án

<details>
<summary>Xem đáp án</summary>

```javascript
// 1. Enable sharding
sh.enableSharding("ecommerce")

// 2. Shard products with hashed productId
sh.shardCollection("ecommerce.products", { productId: "hashed" })

// Insert products
use ecommerce
for (let i = 1; i <= 10000; i++) {
  db.products.insertOne({
    productId: i,
    name: `Product ${i}`,
    category: ["Electronics", "Clothing", "Books", "Home"][i % 4],
    price: Math.floor(Math.random() * 1000) + 10,
    stock: Math.floor(Math.random() * 100)
  })
}

// 3. Shard customers with hashed customerId
sh.shardCollection("ecommerce.customers", { customerId: "hashed" })

// Insert customers
for (let i = 1; i <= 5000; i++) {
  db.customers.insertOne({
    customerId: i,
    name: `Customer ${i}`,
    email: `customer${i}@example.com`,
    country: ["Vietnam", "USA", "UK", "Japan"][i % 4]
  })
}

// 4. Shard orders with compound key
sh.shardCollection("ecommerce.orders", { customerId: 1, orderDate: 1 })

// Insert orders
for (let i = 1; i <= 20000; i++) {
  db.orders.insertOne({
    orderId: i,
    customerId: Math.floor(Math.random() * 5000) + 1,
    productId: Math.floor(Math.random() * 10000) + 1,
    quantity: Math.floor(Math.random() * 5) + 1,
    orderDate: new Date(2025, 0, Math.floor(Math.random() * 30) + 1)
  })
}

// 5. Verify distribution
db.products.getShardDistribution()
db.customers.getShardDistribution()
db.orders.getShardDistribution()
```

</details>

---

## Exercise 4: Query Performance Analysis (⭐⭐⭐)

### Yêu cầu

Sử dụng database từ Exercise 3, phân tích performance của các queries sau:

1. Find customer by customerId
2. Find customer by email
3. Find orders by customerId
4. Find orders by orderDate range
5. Find orders by customerId and orderDate range

Xác định query nào là targeted và broadcast.

### Gợi ý

```javascript
// Use explain
db.collection.find({ ... }).explain("executionStats")

// Check "shards" field in output
```

### Đáp án

<details>
<summary>Xem đáp án</summary>

```javascript
// 1. Find customer by customerId (TARGETED)
db.customers.find({ customerId: 123 }).explain("executionStats")
// ✅ Targeted: customerId là shard key

// 2. Find customer by email (BROADCAST)
db.customers.find({ email: "customer123@example.com" }).explain("executionStats")
// ❌ Broadcast: email không phải shard key

// 3. Find orders by customerId (TARGETED)
db.orders.find({ customerId: 123 }).explain("executionStats")
// ✅ Targeted: customerId là part of shard key

// 4. Find orders by orderDate range (BROADCAST)
db.orders.find({ 
  orderDate: { $gte: new Date(2025, 0, 1), $lt: new Date(2025, 0, 15) } 
}).explain("executionStats")
// ❌ Broadcast: missing customerId (first part of shard key)

// 5. Find orders by customerId and orderDate (TARGETED)
db.orders.find({ 
  customerId: 123,
  orderDate: { $gte: new Date(2025, 0, 1), $lt: new Date(2025, 0, 15) } 
}).explain("executionStats")
// ✅ Targeted: có cả customerId và orderDate

// Summary
print("Targeted queries: 1, 3, 5")
print("Broadcast queries: 2, 4")
```

</details>

---

## Exercise 5: Chunk Management (⭐⭐⭐)

### Yêu cầu

1. Check chunk distribution cho orders collection
2. Manually split một chunk
3. Move chunk sang shard khác
4. Verify chunk distribution sau khi move

### Gợi ý

```javascript
// View chunks
db.getSiblingDB("config").chunks.find({ ns: "..." })

// Split chunk
sh.splitAt("...", { ... })

// Move chunk
sh.moveChunk("...", { ... }, "...")
```

### Đáp án

<details>
<summary>Xem đáp án</summary>

```javascript
// 1. Check chunk distribution
db.getSiblingDB("config").chunks.find({ 
  ns: "ecommerce.orders" 
}).pretty()

// Count chunks per shard
db.getSiblingDB("config").chunks.aggregate([
  { $match: { ns: "ecommerce.orders" } },
  { $group: { _id: "$shard", count: { $sum: 1 } } }
])

// 2. Split chunk at customerId = 2500
sh.splitAt("ecommerce.orders", { customerId: 2500, orderDate: MinKey })

// 3. Find a chunk to move
const chunk = db.getSiblingDB("config").chunks.findOne({ 
  ns: "ecommerce.orders",
  shard: "shard1RS"
})

// Move chunk to shard2RS
sh.moveChunk(
  "ecommerce.orders", 
  { customerId: chunk.min.customerId, orderDate: chunk.min.orderDate },
  "shard2RS"
)

// 4. Verify distribution
db.orders.getShardDistribution()

// Check chunk count again
db.getSiblingDB("config").chunks.aggregate([
  { $match: { ns: "ecommerce.orders" } },
  { $group: { _id: "$shard", count: { $sum: 1 } } }
])
```

</details>

---

## Exercise 6: Balancer Configuration (⭐⭐)

### Yêu cầu

1. Check balancer status
2. Stop balancer
3. Configure balancer window (chỉ chạy từ 23:00 - 06:00)
4. Start balancer
5. Verify configuration

### Đáp án

<details>
<summary>Xem đáp án</summary>

```javascript
// 1. Check balancer status
sh.getBalancerState()
sh.isBalancerRunning()

// 2. Stop balancer
sh.stopBalancer()

// Verify stopped
sh.isBalancerRunning()  // Should return false

// 3. Configure balancer window
db.getSiblingDB("config").settings.updateOne(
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

// 4. Start balancer
sh.startBalancer()

// 5. Verify configuration
db.getSiblingDB("config").settings.findOne({ _id: "balancer" })

// Output should show:
// {
//   _id: "balancer",
//   activeWindow: {
//     start: "23:00",
//     stop: "06:00"
//   }
// }
```

</details>

---

## Exercise 7: Monitoring Sharded Cluster (⭐⭐)

### Yêu cầu

Tạo một monitoring script để:
1. Show cluster status
2. Show shard distribution cho tất cả collections
3. Show chunk count per shard
4. Show balancer status

### Đáp án

<details>
<summary>Xem đáp án</summary>

```javascript
// monitoring.js

function monitorCluster() {
  print("\n=== CLUSTER STATUS ===")
  sh.status()
  
  print("\n=== SHARD DISTRIBUTION ===")
  const collections = db.getSiblingDB("config").collections.find().toArray()
  
  collections.forEach(coll => {
    if (coll.dropped === false) {
      print(`\nCollection: ${coll._id}`)
      const dbName = coll._id.split('.')[0]
      const collName = coll._id.split('.')[1]
      
      try {
        db.getSiblingDB(dbName)[collName].getShardDistribution()
      } catch (e) {
        print(`Error: ${e.message}`)
      }
    }
  })
  
  print("\n=== CHUNK COUNT PER SHARD ===")
  db.getSiblingDB("config").chunks.aggregate([
    { $group: { _id: "$shard", count: { $sum: 1 } } },
    { $sort: { _id: 1 } }
  ]).forEach(printjson)
  
  print("\n=== BALANCER STATUS ===")
  print(`Balancer enabled: ${sh.getBalancerState()}`)
  print(`Balancer running: ${sh.isBalancerRunning()}`)
  
  const balancerConfig = db.getSiblingDB("config").settings.findOne({ _id: "balancer" })
  if (balancerConfig && balancerConfig.activeWindow) {
    print(`Active window: ${balancerConfig.activeWindow.start} - ${balancerConfig.activeWindow.stop}`)
  }
}

// Run monitoring
monitorCluster()
```

**Usage:**
```bash
mongosh --port 27017 monitoring.js
```

</details>

---

## Exercise 8: Resharding Strategy (⭐⭐⭐)

### Yêu cầu

Bạn có một collection `logs` đã được shard với key `{ timestamp: 1 }`. 
Sau khi phân tích, bạn nhận ra:
- Tất cả writes đều đi vào 1 shard (hotspot)
- Query patterns chủ yếu là filter by `serverId` và `timestamp`

Đề xuất resharding strategy và implement.

### Gợi ý

```javascript
// MongoDB 5.0+ supports resharding
db.adminCommand({
  reshardCollection: "...",
  key: { ... }
})
```

### Đáp án

<details>
<summary>Xem đáp án</summary>

**Phân tích:**
- Current key `{ timestamp: 1 }` là monotonically increasing → hotspot
- Query patterns: filter by serverId + timestamp
- Solution: Compound key `{ serverId: 1, timestamp: 1 }`

**Implementation:**

```javascript
// Option 1: Reshard (MongoDB 5.0+)
db.adminCommand({
  reshardCollection: "db.logs",
  key: { serverId: 1, timestamp: 1 }
})

// Option 2: Create new collection and migrate
// 1. Create new collection with better shard key
sh.shardCollection("db.logs_new", { serverId: 1, timestamp: 1 })

// 2. Copy data
db.logs.find().forEach(doc => {
  db.logs_new.insertOne(doc)
})

// 3. Rename collections
db.logs.renameCollection("logs_old")
db.logs_new.renameCollection("logs")

// 4. Drop old collection
db.logs_old.drop()

// Verify new distribution
db.logs.getShardDistribution()
```

**Kết quả:**
- Writes phân tán đều theo serverId
- Queries với serverId + timestamp là targeted
- Không còn hotspot

</details>

---

## 📝 Tóm Tắt

### Key Learnings

1. **Setup**: Config server → Shards → mongos → Add shards
2. **Shard Key**: High cardinality + Even distribution + Non-monotonic
3. **Query Performance**: Targeted (có shard key) > Broadcast (không có)
4. **Monitoring**: sh.status(), getShardDistribution(), chunk count
5. **Management**: Balancer, chunk splitting, chunk migration

### Best Practices

```
✅ Test shard key với production-like data
✅ Monitor chunk distribution
✅ Configure balancer window
✅ Include shard key trong queries
✅ Use compound keys cho complex query patterns
```

---

**Hoàn thành!** Bạn đã nắm vững sharding concepts và practices. 🎉

