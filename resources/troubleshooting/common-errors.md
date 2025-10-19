# MongoDB Common Errors & Troubleshooting Guide

## 📋 Table of Contents
- [Connection Errors](#connection-errors)
- [Authentication Errors](#authentication-errors)
- [Query Errors](#query-errors)
- [Index Errors](#index-errors)
- [Replication Errors](#replication-errors)
- [Sharding Errors](#sharding-errors)
- [Performance Issues](#performance-issues)
- [Data Corruption](#data-corruption)

---

## Connection Errors

### Error: "MongoNetworkError: connect ECONNREFUSED"

**Cause:** MongoDB server is not running or not accessible.

**Solutions:**
```bash
# Check if MongoDB is running
sudo systemctl status mongod

# Start MongoDB
sudo systemctl start mongod

# Check if port is open
netstat -an | grep 27017

# Check firewall
sudo ufw status
```

### Error: "MongoServerSelectionError: connection timeout"

**Cause:** Cannot connect to MongoDB server within timeout period.

**Solutions:**
```javascript
// Increase timeout in connection string
const uri = "mongodb://localhost:27017?connectTimeoutMS=30000&socketTimeoutMS=30000"

// Check network connectivity
ping mongodb-server

// Check MongoDB logs
tail -f /var/log/mongodb/mongod.log
```

### Error: "MongoParseError: Invalid connection string"

**Cause:** Malformed connection string.

**Solutions:**
```javascript
// Correct format
"mongodb://username:password@host:port/database?options"

// URL encode special characters in password
const password = encodeURIComponent("p@ssw0rd!")
const uri = `mongodb://user:${password}@localhost:27017/db`

// Use mongodb+srv for Atlas
"mongodb+srv://username:password@cluster.mongodb.net/database"
```

---

## Authentication Errors

### Error: "Authentication failed"

**Cause:** Invalid credentials or authentication database.

**Solutions:**
```javascript
// Specify authentication database
mongosh "mongodb://user:pass@localhost:27017/mydb?authSource=admin"

// Check user exists
use admin
db.getUsers()

// Verify user credentials
db.auth("username", "password")
```

### Error: "not authorized on [database] to execute command"

**Cause:** User lacks required permissions.

**Solutions:**
```javascript
// Check user roles
use admin
db.getUser("username")

// Grant required role
db.grantRolesToUser("username", [
  { role: "readWrite", db: "mydb" }
])

// Create user with correct roles
db.createUser({
  user: "appUser",
  pwd: "password",
  roles: [
    { role: "readWrite", db: "mydb" }
  ]
})
```

---

## Query Errors

### Error: "Executor error during find command"

**Cause:** Query execution failed, often due to memory limits.

**Solutions:**
```javascript
// Use allowDiskUse for large sorts
db.collection.find().sort({ field: 1 }).allowDiskUse()

// Add index for sort field
db.collection.createIndex({ field: 1 })

// Limit result size
db.collection.find().limit(1000)

// Use aggregation with $sort and allowDiskUse
db.collection.aggregate([
  { $sort: { field: 1 } }
], { allowDiskUse: true })
```

### Error: "Sort exceeded memory limit"

**Cause:** Sort operation requires more than 100MB of RAM.

**Solutions:**
```javascript
// Create index on sort field
db.collection.createIndex({ sortField: 1 })

// Use allowDiskUse
db.collection.find().sort({ field: 1 }).allowDiskUse()

// Increase sort memory limit (MongoDB 4.4+)
db.adminCommand({
  setParameter: 1,
  internalQueryMaxBlockingSortMemoryUsageBytes: 200000000
})
```

### Error: "Aggregation pipeline too large"

**Cause:** Pipeline exceeds 16MB BSON size limit.

**Solutions:**
```javascript
// Break into smaller pipelines
const stage1 = db.collection.aggregate([...])
const stage2 = db.collection.aggregate([...])

// Use $out or $merge to write intermediate results
db.collection.aggregate([
  { $match: {...} },
  { $out: "temp_collection" }
])

db.temp_collection.aggregate([
  { $group: {...} }
])
```

### Error: "Invalid operator"

**Cause:** Using incorrect or unsupported operator.

**Solutions:**
```javascript
// Check operator syntax
// Wrong:
db.collection.find({ age: { $greater: 18 } })

// Correct:
db.collection.find({ age: { $gt: 18 } })

// Check MongoDB version for operator support
db.version()
```

---

## Index Errors

### Error: "Index build failed"

**Cause:** Duplicate keys in unique index or insufficient resources.

**Solutions:**
```javascript
// Check for duplicates before creating unique index
db.collection.aggregate([
  { $group: { _id: "$email", count: { $sum: 1 } } },
  { $match: { count: { $gt: 1 } } }
])

// Remove duplicates
db.collection.aggregate([
  { $group: { _id: "$email", docs: { $push: "$$ROOT" } } },
  { $match: { "docs.1": { $exists: true } } }
]).forEach(doc => {
  doc.docs.shift()  // Keep first
  doc.docs.forEach(duplicate => {
    db.collection.deleteOne({ _id: duplicate._id })
  })
})

// Create index with dropDups (deprecated, manual cleanup preferred)
db.collection.createIndex({ email: 1 }, { unique: true })
```

### Error: "Too many indexes"

**Cause:** Collection has too many indexes (64 max).

**Solutions:**
```javascript
// List all indexes
db.collection.getIndexes()

// Drop unused indexes
db.collection.dropIndex("index_name")

// Check index usage
db.collection.aggregate([{ $indexStats: {} }])

// Combine indexes where possible
// Instead of: { a: 1 } and { a: 1, b: 1 }
// Use only: { a: 1, b: 1 }
```

### Error: "Index key too large"

**Cause:** Indexed field value exceeds 1024 bytes.

**Solutions:**
```javascript
// Use hashed index
db.collection.createIndex({ longField: "hashed" })

// Use partial index to exclude large values
db.collection.createIndex(
  { field: 1 },
  { 
    partialFilterExpression: { 
      field: { $type: "string" },
      $expr: { $lte: [{ $strLenCP: "$field" }, 1024] }
    }
  }
)

// Hash the field value in application
db.collection.insertOne({
  originalField: longValue,
  fieldHash: crypto.createHash('sha256').update(longValue).digest('hex')
})
db.collection.createIndex({ fieldHash: 1 })
```

---

## Replication Errors

### Error: "Not primary"

**Cause:** Attempting write operation on secondary node.

**Solutions:**
```javascript
// Connect to primary
const client = new MongoClient(uri, {
  readPreference: 'primary'
})

// Check replica set status
rs.status()

// Find primary
rs.isMaster()

// Force read from secondary (read-only)
db.collection.find().readPref('secondary')
```

### Error: "Replica set not initialized"

**Cause:** Replica set configuration not set up.

**Solutions:**
```javascript
// Initialize replica set
rs.initiate({
  _id: "rs0",
  members: [
    { _id: 0, host: "localhost:27017" }
  ]
})

// Add members
rs.add("localhost:27018")
rs.add("localhost:27019")

// Check status
rs.status()
```

### Error: "Oplog is too far behind"

**Cause:** Secondary cannot catch up with primary.

**Solutions:**
```bash
# Increase oplog size
mongosh --eval "db.adminCommand({replSetResizeOplog: 1, size: 16000})"

# Resync secondary
mongosh --port 27018
rs.syncFrom("primary-host:27017")

# Or perform initial sync
# Stop secondary, delete data, restart
sudo systemctl stop mongod
rm -rf /data/db/*
sudo systemctl start mongod
```

---

## Sharding Errors

### Error: "Shard key not found"

**Cause:** Document missing shard key field.

**Solutions:**
```javascript
// Ensure all documents have shard key
db.collection.find({ shardKey: { $exists: false } })

// Add shard key to existing documents
db.collection.updateMany(
  { shardKey: { $exists: false } },
  { $set: { shardKey: "default" } }
)

// Use compound shard key with _id
sh.shardCollection("db.collection", { _id: "hashed", userId: 1 })
```

### Error: "Cannot shard collection with unique index"

**Cause:** Unique index doesn't include shard key.

**Solutions:**
```javascript
// Drop conflicting unique index
db.collection.dropIndex("email_1")

// Create compound unique index with shard key
db.collection.createIndex(
  { userId: 1, email: 1 },
  { unique: true }
)

// Then shard collection
sh.shardCollection("db.collection", { userId: "hashed" })
```

### Error: "Chunk migration failed"

**Cause:** Network issues or resource constraints during balancing.

**Solutions:**
```javascript
// Check balancer status
sh.getBalancerState()

// Stop balancer temporarily
sh.stopBalancer()

// Check failed migrations
db.getSiblingDB("config").changelog.find({ what: "moveChunk.error" })

// Manually move chunk
sh.moveChunk("db.collection", { shardKey: value }, "shard0001")

// Restart balancer
sh.startBalancer()
```

---

## Performance Issues

### Slow Queries

**Diagnosis:**
```javascript
// Enable profiling
db.setProfilingLevel(2)  // Log all operations
db.setProfilingLevel(1, { slowms: 100 })  // Log slow operations

// Check slow queries
db.system.profile.find({ millis: { $gt: 100 } }).sort({ ts: -1 })

// Explain query
db.collection.explain("executionStats").find({ field: value })
```

**Solutions:**
```javascript
// Add appropriate indexes
db.collection.createIndex({ field: 1 })

// Use projection to limit fields
db.collection.find({}, { field1: 1, field2: 1 })

// Use covered queries
db.collection.find({ a: 1 }, { a: 1, b: 1, _id: 0 })

// Optimize aggregation pipeline
// Put $match early
// Use $project to reduce data size
```

### High Memory Usage

**Diagnosis:**
```javascript
// Check server status
db.serverStatus().mem

// Check connection count
db.serverStatus().connections

// Check current operations
db.currentOp()
```

**Solutions:**
```bash
# Increase WiredTiger cache size
# In mongod.conf:
storage:
  wiredTiger:
    engineConfig:
      cacheSizeGB: 4

# Limit connections
net:
  maxIncomingConnections: 1000

# Use connection pooling in application
const client = new MongoClient(uri, {
  maxPoolSize: 50,
  minPoolSize: 10
})
```

### Disk Space Issues

**Diagnosis:**
```bash
# Check disk usage
df -h

# Check database size
mongosh --eval "db.stats()"

# Check collection sizes
mongosh --eval "db.collection.stats()"
```

**Solutions:**
```javascript
// Compact collection
db.runCommand({ compact: "collection" })

// Drop unused indexes
db.collection.dropIndex("unused_index")

// Archive old data
db.oldData.aggregate([
  { $match: { date: { $lt: new Date("2023-01-01") } } },
  { $out: "archived_data" }
])

// Enable compression
// In mongod.conf:
storage:
  wiredTiger:
    collectionConfig:
      blockCompressor: snappy
```

---

## Data Corruption

### Error: "Data file corruption detected"

**Cause:** Unexpected shutdown, hardware failure, or disk issues.

**Solutions:**
```bash
# Repair database (use with caution)
mongod --repair --dbpath /data/db

# Or use repair command
mongosh --eval "db.repairDatabase()"

# Restore from backup
mongorestore --drop /path/to/backup

# Check disk for errors
fsck /dev/sda1
```

### Error: "Invalid BSON"

**Cause:** Corrupted BSON documents.

**Solutions:**
```javascript
// Validate collection
db.collection.validate({ full: true })

// Find and remove corrupted documents
db.collection.find().forEach(doc => {
  try {
    BSON.serialize(doc)
  } catch (e) {
    print("Corrupted document: " + doc._id)
    db.collection.deleteOne({ _id: doc._id })
  }
})

// Restore from backup
mongorestore --collection=collection --db=database /path/to/backup
```

---

## General Troubleshooting Steps

1. **Check MongoDB logs**
   ```bash
   tail -f /var/log/mongodb/mongod.log
   ```

2. **Check system resources**
   ```bash
   top
   df -h
   free -h
   ```

3. **Check MongoDB status**
   ```javascript
   db.serverStatus()
   db.stats()
   ```

4. **Enable profiling**
   ```javascript
   db.setProfilingLevel(1, { slowms: 100 })
   ```

5. **Check current operations**
   ```javascript
   db.currentOp()
   ```

6. **Kill long-running operations**
   ```javascript
   db.killOp(opId)
   ```

---

## Useful Commands

```javascript
// Server info
db.version()
db.serverStatus()
db.hostInfo()

// Database stats
db.stats()
db.collection.stats()

// Connection info
db.serverStatus().connections

// Replication info
rs.status()
rs.printReplicationInfo()

// Sharding info
sh.status()

// Current operations
db.currentOp()

// Kill operation
db.killOp(opId)

// Profiling
db.setProfilingLevel(1, { slowms: 100 })
db.system.profile.find().sort({ ts: -1 })
```

---

**Quick Links:**
- [CRUD Cheatsheet](../cheatsheets/crud-cheatsheet.md)
- [Security Cheatsheet](../cheatsheets/security-cheatsheet.md)
- [Indexing Cheatsheet](../cheatsheets/indexing-cheatsheet.md)

