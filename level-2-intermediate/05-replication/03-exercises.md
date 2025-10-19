# 💪 Module 2.5: Replication - Bài Tập

## 🎯 Mục Tiêu

Thực hành replica sets trong MongoDB.

---

## 🔥 Bài Tập Cơ Bản (Difficulty: ⭐)

### Bài 1: Initialize Replica Set
**Yêu Cầu:** Initialize 3-member replica set

```javascript
// Viết code ở đây
```

**Đáp Án:**
```javascript
rs.initiate({
  _id: "rs0",
  members: [
    { _id: 0, host: "localhost:27017" },
    { _id: 1, host: "localhost:27018" },
    { _id: 2, host: "localhost:27019" }
  ]
})
```

---

### Bài 2: Check Status
**Yêu Cầu:** Check replica set status

```javascript
// Viết code ở đây
```

**Đáp Án:**
```javascript
rs.status()

// Or check specific info
rs.status().members.forEach(member => {
  console.log(`${member.name}: ${member.stateStr}`)
})
```

---

### Bài 3: Connect to Replica Set
**Yêu Cầu:** Connect using Node.js driver

```javascript
// Viết code ở đây
```

**Đáp Án:**
```javascript
const { MongoClient } = require('mongodb')

const uri = "mongodb://localhost:27017,localhost:27018,localhost:27019/?replicaSet=rs0"
const client = new MongoClient(uri)

await client.connect()
console.log("Connected to replica set")
```

---

## 🔥🔥 Bài Tập Trung Bình (Difficulty: ⭐⭐)

### Bài 4: Read from Secondary
**Yêu Cầu:** Read data from secondary

```javascript
// Viết code ở đây
```

**Đáp Án:**
```javascript
const client = new MongoClient(uri, {
  readPreference: "secondary"
})

await client.connect()
const db = client.db("mydb")

const users = await db.collection("users").find({}).toArray()
console.log("Users from secondary:", users)
```

---

### Bài 5: Write with Majority
**Yêu Cầu:** Insert with write concern "majority"

```javascript
// Viết code ở đây
```

**Đáp Án:**
```javascript
const client = new MongoClient(uri)

await client.connect()
const db = client.db("mydb")

const result = await db.collection("users").insertOne(
  { name: "Alice" },
  { writeConcern: { w: "majority", j: true } }
)

console.log("Inserted:", result.insertedId)
```

---

### Bài 6: Check Replication Lag
**Yêu Cầu:** Check replication lag

```javascript
// Viết code ở đây
```

**Đáp Án:**
```javascript
// In mongosh
rs.printSlaveReplicationInfo()

// Output shows lag for each secondary
```

---

### Bài 7: Set Member Priority
**Yêu Cầu:** Set priority for member

```javascript
// Viết code ở đây
```

**Đáp Án:**
```javascript
cfg = rs.conf()
cfg.members[1].priority = 2
rs.reconfig(cfg)
```

---

## 🔥🔥🔥 Bài Tập Nâng Cao (Difficulty: ⭐⭐⭐)

### Bài 8: Add Hidden Member
**Yêu Cầu:** Add hidden member to replica set

```javascript
// Viết code ở đây
```

**Đáp Án:**
```javascript
rs.add({
  host: "localhost:27020",
  priority: 0,
  hidden: true
})

// Verify
rs.conf()
```

---

### Bài 9: Manual Failover
**Yêu Cầu:** Perform manual failover

```javascript
// Viết code ở đây
```

**Đáp Án:**
```javascript
// Connect to primary
rs.stepDown()

// Wait for new primary election
rs.status()

// Check new primary
db.isMaster()
```

---

### Bài 10: Read with Read Concern
**Yêu Cầu:** Read with read concern "majority"

```javascript
// Viết code ở đây
```

**Đáp Án:**
```javascript
const client = new MongoClient(uri)

await client.connect()
const db = client.db("mydb")

const users = await db.collection("users")
  .find({})
  .readConcern("majority")
  .toArray()

console.log("Users:", users)
```

---

## 🏆 Bài Tập Thách Thức (Difficulty: ⭐⭐⭐⭐)

### Bài 11: Complete Replica Set Setup
**Yêu Cầu:** 
1. Setup 3-member replica set
2. Set priorities
3. Add hidden member
4. Test failover
5. Verify replication

```bash
# Viết commands ở đây
```

**Đáp Án:**
```bash
# 1. Start instances
mongod --replSet rs0 --port 27017 --dbpath /data/rs0-0
mongod --replSet rs0 --port 27018 --dbpath /data/rs0-1
mongod --replSet rs0 --port 27019 --dbpath /data/rs0-2

# 2. Initialize
mongosh --port 27017
rs.initiate({
  _id: "rs0",
  members: [
    { _id: 0, host: "localhost:27017", priority: 2 },
    { _id: 1, host: "localhost:27018", priority: 1 },
    { _id: 2, host: "localhost:27019", priority: 1 }
  ]
})

# 3. Add hidden member
mongod --replSet rs0 --port 27020 --dbpath /data/rs0-3
rs.add({
  host: "localhost:27020",
  priority: 0,
  hidden: true
})

# 4. Test failover
rs.stepDown()
rs.status()

# 5. Verify replication
db.users.insertOne({ name: "Test" })
# Check on secondary
mongosh --port 27018
db.users.find()
```

---

### Bài 12: Application with Replica Set
**Yêu Cầu:** Create application that:
1. Connects to replica set
2. Writes with majority concern
3. Reads from secondary
4. Handles failover

```javascript
// Viết code ở đây
```

**Đáp Án:**
```javascript
const { MongoClient } = require('mongodb')

const uri = "mongodb://localhost:27017,localhost:27018,localhost:27019/?replicaSet=rs0"

async function app() {
  const client = new MongoClient(uri, {
    readPreference: "secondaryPreferred",
    w: "majority",
    retryWrites: true
  })
  
  try {
    await client.connect()
    const db = client.db("mydb")
    
    // Write with majority
    await db.collection("users").insertOne(
      { name: "Alice", createdAt: new Date() },
      { writeConcern: { w: "majority", j: true } }
    )
    
    // Read from secondary
    const users = await db.collection("users")
      .find({})
      .readPref("secondary")
      .toArray()
    
    console.log("Users:", users)
    
    // Monitor connection
    client.on("serverDescriptionChanged", (event) => {
      console.log("Server changed:", event.newDescription.type)
    })
    
  } catch (error) {
    console.error("Error:", error)
    // Retry logic here
  } finally {
    await client.close()
  }
}

app()
```

---

### Bài 13: Delayed Member for Backup
**Yêu Cầu:** Add delayed member (1 hour) for disaster recovery

```javascript
// Viết code ở đây
```

**Đáp Án:**
```javascript
// Start delayed member
mongod --replSet rs0 --port 27021 --dbpath /data/rs0-delayed

// Add to replica set
rs.add({
  host: "localhost:27021",
  priority: 0,
  hidden: true,
  slaveDelay: 3600  // 1 hour
})

// Verify
rs.conf()
rs.status()
```

---

## 📋 Checklist

- [ ] Hoàn thành bài 1-3 (Cơ bản)
- [ ] Hoàn thành bài 4-7 (Trung bình)
- [ ] Hoàn thành bài 8-10 (Nâng cao)
- [ ] Hoàn thành bài 11-13 (Thách thức)

---

**Bài Tập Hoàn Thành ✅**

