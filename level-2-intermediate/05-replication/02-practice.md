# 🔧 Module 2.5: Replication - Thực Hành

## 🎯 Mục Tiêu

Thực hành cấu hình và sử dụng replica sets.

---

## 1️⃣ Setup Replica Set (Local)

### Start MongoDB Instances
```bash
# Create data directories
mkdir -p /data/rs0-0 /data/rs0-1 /data/rs0-2

# Start first instance (port 27017)
mongod --replSet rs0 --port 27017 --dbpath /data/rs0-0 --bind_ip localhost

# Start second instance (port 27018)
mongod --replSet rs0 --port 27018 --dbpath /data/rs0-1 --bind_ip localhost

# Start third instance (port 27019)
mongod --replSet rs0 --port 27019 --dbpath /data/rs0-2 --bind_ip localhost
```

### Initialize Replica Set
```javascript
// Connect to first instance
mongosh --port 27017

// Initialize replica set
rs.initiate({
  _id: "rs0",
  members: [
    { _id: 0, host: "localhost:27017" },
    { _id: 1, host: "localhost:27018" },
    { _id: 2, host: "localhost:27019" }
  ]
})

// Check status
rs.status()
```

---

## 2️⃣ Connect to Replica Set

### Node.js Connection
```javascript
const { MongoClient } = require('mongodb')

// Connection string with replica set
const uri = "mongodb://localhost:27017,localhost:27018,localhost:27019/?replicaSet=rs0"

const client = new MongoClient(uri)

async function connect() {
  try {
    await client.connect()
    console.log("Connected to replica set")
    
    const db = client.db("mydb")
    const collection = db.collection("users")
    
    // Insert document
    await collection.insertOne({ name: "John" })
    
    // Read document
    const user = await collection.findOne({ name: "John" })
    console.log(user)
  } finally {
    await client.close()
  }
}

connect()
```

---

## 3️⃣ Read Preferences

### Read from Secondary
```javascript
const { MongoClient } = require('mongodb')

const uri = "mongodb://localhost:27017,localhost:27018,localhost:27019/?replicaSet=rs0"

const client = new MongoClient(uri, {
  readPreference: "secondary"
})

async function readFromSecondary() {
  try {
    await client.connect()
    const db = client.db("mydb")
    
    // Read from secondary
    const users = await db.collection("users").find({}).toArray()
    console.log("Users:", users)
  } finally {
    await client.close()
  }
}

readFromSecondary()
```

### Read Preference Per Query
```javascript
async function readWithPreference() {
  const client = new MongoClient(uri)
  
  try {
    await client.connect()
    const db = client.db("mydb")
    
    // Read from primary
    const fromPrimary = await db.collection("users")
      .find({})
      .readPref("primary")
      .toArray()
    
    // Read from secondary
    const fromSecondary = await db.collection("users")
      .find({})
      .readPref("secondary")
      .toArray()
    
    console.log("From primary:", fromPrimary.length)
    console.log("From secondary:", fromSecondary.length)
  } finally {
    await client.close()
  }
}

readWithPreference()
```

---

## 4️⃣ Write Concerns

### Write with Majority
```javascript
async function writeWithMajority() {
  const client = new MongoClient(uri)
  
  try {
    await client.connect()
    const db = client.db("mydb")
    
    // Insert with write concern "majority"
    const result = await db.collection("users").insertOne(
      { name: "Alice", email: "alice@example.com" },
      { writeConcern: { w: "majority", j: true } }
    )
    
    console.log("Inserted:", result.insertedId)
  } finally {
    await client.close()
  }
}

writeWithMajority()
```

### Write with Custom Concern
```javascript
async function writeWithCustomConcern() {
  const client = new MongoClient(uri)
  
  try {
    await client.connect()
    const db = client.db("mydb")
    
    // Insert with write concern w: 2
    const result = await db.collection("users").insertOne(
      { name: "Bob" },
      { writeConcern: { w: 2, wtimeout: 5000 } }
    )
    
    console.log("Inserted:", result.insertedId)
  } finally {
    await client.close()
  }
}

writeWithCustomConcern()
```

---

## 5️⃣ Monitor Replication

### Check Replica Set Status
```javascript
// In mongosh
rs.status()

// Check specific fields
rs.status().members.forEach(member => {
  console.log(`${member.name}: ${member.stateStr}`)
})
```

### Check Replication Lag
```javascript
// In mongosh
rs.printSlaveReplicationInfo()

// Output:
// source: localhost:27018
//   syncedTo: Thu Jan 01 2025 10:00:00 GMT+0000 (UTC)
//   0 secs (0 hrs) behind the primary
```

### Check Oplog
```javascript
// In mongosh
use local

// View recent oplog entries
db.oplog.rs.find().sort({ $natural: -1 }).limit(5)

// Check oplog size
db.oplog.rs.stats()
```

---

## 6️⃣ Failover Testing

### Manual Failover
```javascript
// In mongosh connected to primary
rs.stepDown()

// Wait for new primary election
rs.status()
```

### Simulate Primary Failure
```bash
# Stop primary instance
# New primary will be elected automatically

# Check status
mongosh --port 27018
rs.status()
```

---

## 7️⃣ Member Configuration

### Set Priority
```javascript
// In mongosh
cfg = rs.conf()

// Set higher priority for member 1
cfg.members[1].priority = 2

// Reconfigure
rs.reconfig(cfg)
```

### Add Hidden Member
```javascript
// Add new member as hidden
rs.add({
  host: "localhost:27020",
  priority: 0,
  hidden: true
})
```

### Add Delayed Member
```javascript
// Add delayed member (1 hour delay)
rs.add({
  host: "localhost:27021",
  priority: 0,
  hidden: true,
  slaveDelay: 3600
})
```

---

## 8️⃣ Read Concern

### Read with Majority
```javascript
async function readWithMajority() {
  const client = new MongoClient(uri)
  
  try {
    await client.connect()
    const db = client.db("mydb")
    
    // Read with read concern "majority"
    const users = await db.collection("users")
      .find({})
      .readConcern("majority")
      .toArray()
    
    console.log("Users:", users)
  } finally {
    await client.close()
  }
}

readWithMajority()
```

---

## 9️⃣ Connection String Options

### Full Connection String
```javascript
const uri = "mongodb://localhost:27017,localhost:27018,localhost:27019/" +
  "?replicaSet=rs0" +
  "&readPreference=secondaryPreferred" +
  "&w=majority" +
  "&readConcernLevel=majority"

const client = new MongoClient(uri)
```

---

## 🔟 Health Check

### Check Replica Set Health
```javascript
async function checkHealth() {
  const client = new MongoClient(uri)
  
  try {
    await client.connect()
    const admin = client.db("admin")
    
    // Check if connected to primary
    const isMaster = await admin.command({ isMaster: 1 })
    console.log("Is Primary:", isMaster.ismaster)
    console.log("Replica Set:", isMaster.setName)
    console.log("Hosts:", isMaster.hosts)
  } finally {
    await client.close()
  }
}

checkHealth()
```

---

## 📝 Bài Tập Thực Hành

### Bài 1: Setup Replica Set
```bash
# Setup 3-member replica set
# Initialize and verify status
```

### Bài 2: Read from Secondary
```javascript
// Connect to replica set
// Read data from secondary
// Compare with primary
```

### Bài 3: Write with Majority
```javascript
// Insert document with write concern "majority"
// Verify replication to secondaries
```

### Bài 4: Test Failover
```bash
# Stop primary
# Verify new primary election
# Reconnect and verify data
```

---

**Thực Hành Hoàn Thành ✅**

