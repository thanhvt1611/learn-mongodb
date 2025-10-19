# Module 3.6: Production Deployment - Practice

## 🎯 Mục Tiêu

Trong bài thực hành này, bạn sẽ:
- ✅ Setup production replica set
- ✅ Configure high availability
- ✅ Implement monitoring
- ✅ Setup automated backups
- ✅ Test failover scenarios
- ✅ Optimize production configuration

---

## 1. Setup Production Replica Set

### 1.1 Prepare Servers

**Server Configuration:**
```
Server 1 (Primary):
- Hostname: mongo-prod-1
- IP: 192.168.1.101
- Port: 27017

Server 2 (Secondary):
- Hostname: mongo-prod-2
- IP: 192.168.1.102
- Port: 27017

Server 3 (Secondary):
- Hostname: mongo-prod-3
- IP: 192.168.1.103
- Port: 27017
```

**For local testing (single machine):**
```bash
# Create directories
mkdir -p /data/rs0-1 /data/rs0-2 /data/rs0-3
mkdir -p /var/log/mongodb

# Create keyfile for authentication
openssl rand -base64 756 > /etc/mongodb-keyfile
chmod 400 /etc/mongodb-keyfile
```

### 1.2 Create Configuration Files

**mongod-1.conf:**
```yaml
# Storage
storage:
  dbPath: /data/rs0-1
  journal:
    enabled: true
  wiredTiger:
    engineConfig:
      cacheSizeGB: 2
      journalCompressor: snappy
    collectionConfig:
      blockCompressor: snappy

# Replication
replication:
  replSetName: rs0
  oplogSizeMB: 1024

# Network
net:
  port: 27017
  bindIp: 0.0.0.0

# Security
security:
  authorization: enabled
  keyFile: /etc/mongodb-keyfile

# Operation Profiling
operationProfiling:
  mode: slowOp
  slowOpThresholdMs: 100

# Logging
systemLog:
  destination: file
  path: /var/log/mongodb/mongod-1.log
  logAppend: true
```

**mongod-2.conf:** (change ports and paths)
```yaml
storage:
  dbPath: /data/rs0-2
# ... (same as above, change port to 27018)
net:
  port: 27018
systemLog:
  path: /var/log/mongodb/mongod-2.log
```

**mongod-3.conf:** (change ports and paths)
```yaml
storage:
  dbPath: /data/rs0-3
# ... (same as above, change port to 27019)
net:
  port: 27019
systemLog:
  path: /var/log/mongodb/mongod-3.log
```

### 1.3 Start MongoDB Instances

```bash
# Start all instances
mongod --config /etc/mongod-1.conf &
mongod --config /etc/mongod-2.conf &
mongod --config /etc/mongod-3.conf &

# Check processes
ps aux | grep mongod
```

### 1.4 Initialize Replica Set

```javascript
// Connect to first instance
mongosh --port 27017

// Initialize replica set
rs.initiate({
  _id: "rs0",
  members: [
    { _id: 0, host: "localhost:27017", priority: 2 },
    { _id: 1, host: "localhost:27018", priority: 1 },
    { _id: 2, host: "localhost:27019", priority: 1 }
  ]
})

// Wait for initialization
sleep(5000)

// Check status
rs.status()

// Should see:
// - One PRIMARY
// - Two SECONDARY
```

### 1.5 Create Admin User

```javascript
// Create admin user (on PRIMARY)
use admin

db.createUser({
  user: "admin",
  pwd: "SecureAdminPassword123!",
  roles: [
    { role: "root", db: "admin" }
  ]
})

// Test authentication
exit

// Reconnect with authentication
mongosh --port 27017 -u admin -p SecureAdminPassword123! --authenticationDatabase admin

// Verify
db.runCommand({ connectionStatus: 1 })
```

---

## 2. Configure Application Users

### 2.1 Create Application Database

```javascript
use production

// Create application user
db.createUser({
  user: "appUser",
  pwd: "AppPassword123!",
  roles: [
    { role: "readWrite", db: "production" }
  ]
})

// Create read-only user for reporting
db.createUser({
  user: "reportUser",
  pwd: "ReportPassword123!",
  roles: [
    { role: "read", db: "production" }
  ]
})

// Create backup user
use admin
db.createUser({
  user: "backupUser",
  pwd: "BackupPassword123!",
  roles: [
    { role: "backup", db: "admin" },
    { role: "restore", db: "admin" }
  ]
})
```

### 2.2 Test Application Connection

```javascript
// Test app user connection
mongosh --port 27017 -u appUser -p AppPassword123! --authenticationDatabase production

use production

// Insert test data
db.users.insertOne({
  username: "testuser",
  email: "test@example.com",
  createdAt: new Date()
})

// Verify replication
// Connect to secondary
mongosh --port 27018 -u appUser -p AppPassword123! --authenticationDatabase production

// Enable reading from secondary
db.getMongo().setReadPref("secondary")

// Read data
db.users.find()
// Should see the inserted document
```

---

## 3. Configure Read/Write Concerns

### 3.1 Set Default Write Concern

```javascript
// Connect as admin
mongosh --port 27017 -u admin -p SecureAdminPassword123! --authenticationDatabase admin

// Set default write concern
db.adminCommand({
  setDefaultRWConcern: 1,
  defaultWriteConcern: {
    w: "majority",
    j: true,
    wtimeout: 5000
  }
})

// Verify
db.adminCommand({ getDefaultRWConcern: 1 })
```

### 3.2 Test Write Concerns

```javascript
use production

// Write with majority concern (default)
db.orders.insertOne(
  { orderId: 1, amount: 100 },
  { writeConcern: { w: "majority", j: true } }
)

// Write with custom concern
db.orders.insertOne(
  { orderId: 2, amount: 200 },
  { writeConcern: { w: 2, j: true, wtimeout: 3000 } }
)
```

---

## 4. Setup Monitoring

### 4.1 Create Monitoring Script

**monitor.js:**
```javascript
// Production monitoring script

function getReplicaSetStatus() {
  const status = rs.status()
  
  print("\n=== Replica Set Status ===")
  print("Set:", status.set)
  print("Date:", status.date)
  
  status.members.forEach(member => {
    print(`\n${member.name}:`)
    print(`  State: ${member.stateStr}`)
    print(`  Health: ${member.health}`)
    print(`  Uptime: ${member.uptime}s`)
    
    if (member.stateStr === "PRIMARY") {
      print(`  Optime: ${member.optime.ts}`)
    } else if (member.stateStr === "SECONDARY") {
      const primary = status.members.find(m => m.stateStr === "PRIMARY")
      if (primary) {
        const lag = (primary.optime.ts.getTime() - member.optime.ts.getTime()) / 1000
        print(`  Replication Lag: ${lag.toFixed(2)}s`)
      }
    }
  })
}

function getServerStatus() {
  const status = db.serverStatus()
  
  print("\n=== Server Status ===")
  print("Connections:")
  print(`  Current: ${status.connections.current}`)
  print(`  Available: ${status.connections.available}`)
  
  print("\nMemory:")
  print(`  Resident: ${status.mem.resident} MB`)
  print(`  Virtual: ${status.mem.virtual} MB`)
  
  if (status.wiredTiger) {
    const cache = status.wiredTiger.cache
    const cacheUsed = Math.round(cache["bytes currently in the cache"] / 1024 / 1024)
    const cacheMax = Math.round(cache["maximum bytes configured"] / 1024 / 1024)
    print(`  Cache: ${cacheUsed}/${cacheMax} MB`)
  }
  
  print("\nOperations:")
  print(`  Insert: ${status.opcounters.insert}`)
  print(`  Query: ${status.opcounters.query}`)
  print(`  Update: ${status.opcounters.update}`)
  print(`  Delete: ${status.opcounters.delete}`)
}

function getSlowQueries() {
  print("\n=== Slow Queries (last 10) ===")
  
  db.system.profile.find({
    millis: { $gt: 100 }
  }).sort({ ts: -1 }).limit(10).forEach(query => {
    print(`\nTime: ${query.ts}`)
    print(`Duration: ${query.millis}ms`)
    print(`Operation: ${query.op}`)
    print(`Namespace: ${query.ns}`)
    if (query.command) {
      print(`Command: ${JSON.stringify(query.command).substring(0, 100)}...`)
    }
  })
}

function checkHealth() {
  print("\n=== Health Check ===")
  
  // Check replica set
  try {
    const rsStatus = rs.status()
    const primary = rsStatus.members.find(m => m.stateStr === "PRIMARY")
    
    if (primary) {
      print("✅ Primary found:", primary.name)
    } else {
      print("❌ No primary found!")
    }
    
    const unhealthy = rsStatus.members.filter(m => m.health !== 1)
    if (unhealthy.length > 0) {
      print("⚠️  Unhealthy members:", unhealthy.map(m => m.name).join(", "))
    } else {
      print("✅ All members healthy")
    }
  } catch (e) {
    print("❌ Replica set error:", e.message)
  }
  
  // Check connections
  const status = db.serverStatus()
  const connPercent = (status.connections.current / (status.connections.current + status.connections.available)) * 100
  
  if (connPercent > 80) {
    print(`⚠️  High connection usage: ${connPercent.toFixed(1)}%`)
  } else {
    print(`✅ Connection usage: ${connPercent.toFixed(1)}%`)
  }
  
  // Check replication lag
  try {
    const rsStatus = rs.status()
    const primary = rsStatus.members.find(m => m.stateStr === "PRIMARY")
    const secondaries = rsStatus.members.filter(m => m.stateStr === "SECONDARY")
    
    let maxLag = 0
    secondaries.forEach(sec => {
      const lag = (primary.optime.ts.getTime() - sec.optime.ts.getTime()) / 1000
      if (lag > maxLag) maxLag = lag
    })
    
    if (maxLag > 10) {
      print(`⚠️  High replication lag: ${maxLag.toFixed(2)}s`)
    } else {
      print(`✅ Replication lag: ${maxLag.toFixed(2)}s`)
    }
  } catch (e) {
    // Not a replica set or error
  }
}

// Run all checks
function monitorAll() {
  print("=".repeat(60))
  print("MongoDB Production Monitoring")
  print("Time:", new Date().toLocaleString())
  print("=".repeat(60))
  
  getReplicaSetStatus()
  getServerStatus()
  getSlowQueries()
  checkHealth()
  
  print("\n" + "=".repeat(60))
}

// Run monitoring
monitorAll()
```

**Usage:**
```bash
mongosh --port 27017 -u admin -p SecureAdminPassword123! --authenticationDatabase admin monitor.js
```

---

## 5. Setup Automated Backups

### 5.1 Create Backup Script

**backup.sh:**
```bash
#!/bin/bash

# Configuration
BACKUP_DIR="/backup/mongodb"
MONGO_HOST="localhost:27017"
MONGO_USER="backupUser"
MONGO_PASS="BackupPassword123!"
RETENTION_DAYS=7
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_NAME="mongodb_backup_${DATE}"

# Create backup directory
mkdir -p ${BACKUP_DIR}

# Log function
log() {
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" | tee -a ${BACKUP_DIR}/backup.log
}

log "Starting backup: ${BACKUP_NAME}"

# Perform backup
mongodump \
  --host=${MONGO_HOST} \
  --username=${MONGO_USER} \
  --password=${MONGO_PASS} \
  --authenticationDatabase=admin \
  --out=${BACKUP_DIR}/${BACKUP_NAME} \
  --gzip \
  2>&1 | tee -a ${BACKUP_DIR}/backup.log

# Check if backup was successful
if [ $? -eq 0 ]; then
  log "Backup completed successfully"
  
  # Create archive
  cd ${BACKUP_DIR}
  tar -czf ${BACKUP_NAME}.tar.gz ${BACKUP_NAME}
  rm -rf ${BACKUP_NAME}
  
  log "Archive created: ${BACKUP_NAME}.tar.gz"
  
  # Calculate size
  SIZE=$(du -h ${BACKUP_DIR}/${BACKUP_NAME}.tar.gz | cut -f1)
  log "Backup size: ${SIZE}"
  
  # Remove old backups
  log "Removing backups older than ${RETENTION_DAYS} days"
  find ${BACKUP_DIR} -name "mongodb_backup_*.tar.gz" -mtime +${RETENTION_DAYS} -delete
  
  log "Backup process completed"
else
  log "ERROR: Backup failed!"
  exit 1
fi
```

**Make executable:**
```bash
chmod +x backup.sh
```

**Test backup:**
```bash
./backup.sh
```

### 5.2 Schedule Backups with Cron

```bash
# Edit crontab
crontab -e

# Add daily backup at 2 AM
0 2 * * * /path/to/backup.sh

# Add weekly backup on Sunday at 3 AM
0 3 * * 0 /path/to/backup.sh
```

### 5.3 Test Restore

```bash
# Extract backup
cd /backup/mongodb
tar -xzf mongodb_backup_20250119_020000.tar.gz

# Restore to test database
mongorestore \
  --host=localhost:27017 \
  --username=admin \
  --password=SecureAdminPassword123! \
  --authenticationDatabase=admin \
  --nsFrom='production.*' \
  --nsTo='production_restore.*' \
  --gzip \
  mongodb_backup_20250119_020000/

# Verify restore
mongosh --port 27017 -u admin -p SecureAdminPassword123! --authenticationDatabase admin

use production_restore
db.users.countDocuments()
```

---

## 6. Test Failover Scenarios

### 6.1 Simulate Primary Failure

```javascript
// Connect to primary
mongosh --port 27017 -u admin -p SecureAdminPassword123! --authenticationDatabase admin

// Check current primary
rs.status().members.filter(m => m.stateStr === "PRIMARY")

// Step down primary (simulate failure)
rs.stepDown(60)  // Step down for 60 seconds

// Watch election process
// Connect to another member
mongosh --port 27018 -u admin -p SecureAdminPassword123! --authenticationDatabase admin

// Monitor status
while (true) {
  const status = rs.status()
  const primary = status.members.find(m => m.stateStr === "PRIMARY")
  
  if (primary) {
    print("New primary:", primary.name)
    break
  }
  
  print("Waiting for new primary...")
  sleep(1000)
}

// Typical failover time: 10-30 seconds
```

### 6.2 Test Application Resilience

**test-failover.js:**
```javascript
const { MongoClient } = require('mongodb')

const uri = "mongodb://appUser:AppPassword123!@localhost:27017,localhost:27018,localhost:27019/production?replicaSet=rs0&retryWrites=true"

async function testFailover() {
  const client = new MongoClient(uri)
  
  try {
    await client.connect()
    console.log("Connected to replica set")
    
    const db = client.db("production")
    const collection = db.collection("failover_test")
    
    // Continuous writes
    let count = 0
    const interval = setInterval(async () => {
      try {
        await collection.insertOne({
          count: count++,
          timestamp: new Date()
        })
        console.log(`Write ${count} successful`)
      } catch (error) {
        console.error(`Write ${count} failed:`, error.message)
      }
    }, 1000)
    
    // Run for 5 minutes
    setTimeout(() => {
      clearInterval(interval)
      client.close()
      console.log("Test completed")
    }, 300000)
    
  } catch (error) {
    console.error("Connection error:", error)
  }
}

testFailover()
```

**Run test:**
```bash
node test-failover.js

# In another terminal, step down primary
mongosh --port 27017 -u admin -p SecureAdminPassword123! --authenticationDatabase admin --eval "rs.stepDown(60)"

# Observe application behavior
# Should see brief interruption, then automatic reconnection
```

---

## 7. Performance Optimization

### 7.1 Enable Profiling

```javascript
// Connect to primary
mongosh --port 27017 -u admin -p SecureAdminPassword123! --authenticationDatabase admin

use production

// Enable profiling for slow queries
db.setProfilingLevel(1, { slowms: 100 })

// Check profiling status
db.getProfilingStatus()

// Generate some load
for (let i = 0; i < 1000; i++) {
  db.test.insertOne({ value: i })
  db.test.find({ value: { $gt: Math.random() * 1000 } }).toArray()
}

// View slow queries
db.system.profile.find().sort({ ts: -1 }).limit(10).pretty()
```

### 7.2 Analyze and Optimize Indexes

```javascript
// Check index usage
db.test.aggregate([{ $indexStats: {} }])

// Find unused indexes
db.getCollectionNames().forEach(collName => {
  print(`\nCollection: ${collName}`)
  
  db[collName].aggregate([
    { $indexStats: {} },
    { $match: { "accesses.ops": 0 } }
  ]).forEach(idx => {
    print(`  Unused index: ${idx.name}`)
  })
})

// Analyze query performance
db.test.find({ value: { $gt: 500 } }).explain("executionStats")

// Create optimal index
db.test.createIndex({ value: 1 })

// Re-analyze
db.test.find({ value: { $gt: 500 } }).explain("executionStats")
```

---

## 8. Connection Pool Configuration

### 8.1 Application Connection String

```javascript
// Node.js example
const { MongoClient } = require('mongodb')

const uri = "mongodb://appUser:AppPassword123!@localhost:27017,localhost:27018,localhost:27019/production?replicaSet=rs0"

const client = new MongoClient(uri, {
  maxPoolSize: 50,
  minPoolSize: 10,
  maxIdleTimeMS: 30000,
  serverSelectionTimeoutMS: 5000,
  socketTimeoutMS: 45000,
  retryWrites: true,
  retryReads: true,
  readPreference: 'secondaryPreferred',
  w: 'majority',
  journal: true
})

async function connect() {
  try {
    await client.connect()
    console.log("Connected to MongoDB")
    
    // Test connection
    await client.db("admin").command({ ping: 1 })
    console.log("Ping successful")
    
  } catch (error) {
    console.error("Connection error:", error)
  }
}

connect()
```

---

## 9. Production Monitoring Dashboard

### 9.1 Create Real-time Dashboard

**dashboard.js:**
```javascript
function clearScreen() {
  print("\033[2J\033[H")
}

function dashboard() {
  while (true) {
    clearScreen()
    
    print("╔════════════════════════════════════════════════════════════╗")
    print("║         MongoDB Production Dashboard                       ║")
    print("╠════════════════════════════════════════════════════════════╣")
    print("║ Time:", new Date().toLocaleString().padEnd(48), "║")
    print("╚════════════════════════════════════════════════════════════╝")
    print()
    
    // Replica Set Status
    const rsStatus = rs.status()
    print("┌─ REPLICA SET ───────────────────────────────────────────┐")
    print("│ Set:", rsStatus.set.padEnd(50), "│")
    
    rsStatus.members.forEach(member => {
      const status = member.stateStr === "PRIMARY" ? "🟢" : 
                     member.stateStr === "SECONDARY" ? "🔵" : "⚪"
      print(`│ ${status} ${member.name.padEnd(30)} ${member.stateStr.padEnd(15)} │`)
    })
    print("└─────────────────────────────────────────────────────────┘")
    print()
    
    // Server Status
    const status = db.serverStatus()
    print("┌─ SERVER STATUS ─────────────────────────────────────────┐")
    print(`│ Connections: ${status.connections.current}/${status.connections.current + status.connections.available}`.padEnd(58), "│")
    print(`│ Memory: ${status.mem.resident} MB (resident)`.padEnd(58), "│")
    
    if (status.wiredTiger) {
      const cache = status.wiredTiger.cache
      const cacheUsed = Math.round(cache["bytes currently in the cache"] / 1024 / 1024)
      const cacheMax = Math.round(cache["maximum bytes configured"] / 1024 / 1024)
      print(`│ Cache: ${cacheUsed}/${cacheMax} MB`.padEnd(58), "│")
    }
    print("└─────────────────────────────────────────────────────────┘")
    print()
    
    print("Press Ctrl+C to exit")
    print("Refreshing in 5 seconds...")
    
    sleep(5000)
  }
}

dashboard()
```

**Run dashboard:**
```bash
mongosh --port 27017 -u admin -p SecureAdminPassword123! --authenticationDatabase admin dashboard.js
```

---

## 📝 Tóm Tắt

### Production Setup Completed

```
✅ Replica set configured (3 members)
✅ Authentication enabled
✅ Users and roles created
✅ Write concerns configured
✅ Monitoring scripts created
✅ Automated backups setup
✅ Failover tested
✅ Performance optimized
✅ Connection pooling configured
```

### Key Commands

```bash
# Start replica set
mongod --config /etc/mongod.conf

# Initialize
rs.initiate()

# Check status
rs.status()

# Backup
mongodump --host=... --out=...

# Restore
mongorestore --host=... --dir=...

# Monitor
mongostat
mongotop
```

---

**Next:** [03-exercises.md](./03-exercises.md) - Deployment exercises

