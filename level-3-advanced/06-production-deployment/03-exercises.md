# Module 3.6: Production Deployment - Exercises

## 📚 Hướng Dẫn

Hoàn thành các bài tập sau để thực hành production deployment. Mỗi bài tập có:
- ✅ Yêu cầu
- 💡 Gợi ý
- ✔️ Đáp án

---

## Exercise 1: Setup Production Replica Set (⭐⭐)

### Yêu cầu

1. Setup 3-member replica set với authentication
2. Configure optimal settings cho production
3. Create admin và application users
4. Test replication
5. Verify security configuration

### Đáp án

<details>
<summary>Xem đáp án</summary>

```bash
# 1. Create directories
mkdir -p /data/prod-rs/{node1,node2,node3}
mkdir -p /var/log/mongodb

# 2. Create keyfile
openssl rand -base64 756 > /etc/mongodb-keyfile
chmod 400 /etc/mongodb-keyfile
```

**mongod-prod-1.conf:**
```yaml
storage:
  dbPath: /data/prod-rs/node1
  journal:
    enabled: true
  wiredTiger:
    engineConfig:
      cacheSizeGB: 2
      journalCompressor: snappy

replication:
  replSetName: prodRS
  oplogSizeMB: 2048

net:
  port: 27017
  bindIp: 0.0.0.0

security:
  authorization: enabled
  keyFile: /etc/mongodb-keyfile

operationProfiling:
  mode: slowOp
  slowOpThresholdMs: 100

systemLog:
  destination: file
  path: /var/log/mongodb/mongod-prod-1.log
  logAppend: true
```

```bash
# Start instances (adjust ports and paths for node2: 27018, node3: 27019)
mongod --config /etc/mongod-prod-1.conf &
mongod --config /etc/mongod-prod-2.conf &
mongod --config /etc/mongod-prod-3.conf &
```

```javascript
// 3. Initialize replica set
mongosh --port 27017

rs.initiate({
  _id: "prodRS",
  members: [
    { _id: 0, host: "localhost:27017", priority: 3 },
    { _id: 1, host: "localhost:27018", priority: 2 },
    { _id: 2, host: "localhost:27019", priority: 1 }
  ]
})

// Wait for initialization
sleep(5000)

// 4. Create admin user
use admin
db.createUser({
  user: "prodAdmin",
  pwd: "SecureProdPassword123!",
  roles: ["root"]
})

exit

// 5. Reconnect with auth
mongosh --port 27017 -u prodAdmin -p SecureProdPassword123! --authenticationDatabase admin

// 6. Create application users
use myapp

db.createUser({
  user: "appUser",
  pwd: "AppSecurePass123!",
  roles: [
    { role: "readWrite", db: "myapp" }
  ]
})

db.createUser({
  user: "readOnlyUser",
  pwd: "ReadOnlyPass123!",
  roles: [
    { role: "read", db: "myapp" }
  ]
})

// 7. Test replication
use myapp

db.test.insertOne({ message: "Test replication", timestamp: new Date() })

// Connect to secondary
mongosh --port 27018 -u appUser -p AppSecurePass123! --authenticationDatabase myapp

db.getMongo().setReadPref("secondary")
db.test.find()

// Should see the inserted document

// 8. Verify security
use admin
db.runCommand({ connectionStatus: 1 })

// Check authentication
db.runCommand({ getParameter: 1, authenticationMechanisms: 1 })

// 9. Check replica set status
rs.status()

print("\n✅ Production replica set setup completed!")
print("Primary:", rs.status().members.find(m => m.stateStr === "PRIMARY").name)
print("Secondaries:", rs.status().members.filter(m => m.stateStr === "SECONDARY").length)
```

</details>

---

## Exercise 2: Implement Automated Backup System (⭐⭐)

### Yêu cầu

1. Create comprehensive backup script
2. Implement backup rotation (keep 7 daily, 4 weekly)
3. Add backup verification
4. Test restore procedure
5. Schedule with cron

### Đáp án

<details>
<summary>Xem đáp án</summary>

**advanced-backup.sh:**
```bash
#!/bin/bash

# Configuration
BACKUP_DIR="/backup/mongodb"
MONGO_HOST="localhost:27017"
MONGO_USER="backupUser"
MONGO_PASS="BackupPassword123!"
DAILY_RETENTION=7
WEEKLY_RETENTION=4
DATE=$(date +%Y%m%d_%H%M%S)
DAY_OF_WEEK=$(date +%u)  # 1-7 (Monday-Sunday)
BACKUP_TYPE="daily"

# Weekly backup on Sunday
if [ "$DAY_OF_WEEK" -eq 7 ]; then
  BACKUP_TYPE="weekly"
fi

BACKUP_NAME="mongodb_${BACKUP_TYPE}_${DATE}"

# Create directories
mkdir -p ${BACKUP_DIR}/{daily,weekly,logs}

# Log function
log() {
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" | tee -a ${BACKUP_DIR}/logs/backup.log
}

# Error handling
set -e
trap 'log "ERROR: Backup failed at line $LINENO"' ERR

log "=========================================="
log "Starting ${BACKUP_TYPE} backup: ${BACKUP_NAME}"
log "=========================================="

# 1. Perform backup
log "Step 1: Creating backup..."

mongodump \
  --host=${MONGO_HOST} \
  --username=${MONGO_USER} \
  --password=${MONGO_PASS} \
  --authenticationDatabase=admin \
  --out=${BACKUP_DIR}/temp/${BACKUP_NAME} \
  --gzip \
  --oplog \
  2>&1 | tee -a ${BACKUP_DIR}/logs/backup.log

log "Backup created successfully"

# 2. Create archive
log "Step 2: Creating archive..."

cd ${BACKUP_DIR}/temp
tar -czf ${BACKUP_NAME}.tar.gz ${BACKUP_NAME}

# Move to appropriate directory
if [ "$BACKUP_TYPE" = "weekly" ]; then
  mv ${BACKUP_NAME}.tar.gz ${BACKUP_DIR}/weekly/
else
  mv ${BACKUP_NAME}.tar.gz ${BACKUP_DIR}/daily/
fi

# Cleanup temp
rm -rf ${BACKUP_DIR}/temp/${BACKUP_NAME}

log "Archive created successfully"

# 3. Calculate and log size
SIZE=$(du -h ${BACKUP_DIR}/${BACKUP_TYPE}/${BACKUP_NAME}.tar.gz | cut -f1)
log "Backup size: ${SIZE}"

# 4. Verify backup
log "Step 3: Verifying backup..."

tar -tzf ${BACKUP_DIR}/${BACKUP_TYPE}/${BACKUP_NAME}.tar.gz > /dev/null 2>&1

if [ $? -eq 0 ]; then
  log "Backup verification successful"
else
  log "ERROR: Backup verification failed!"
  exit 1
fi

# 5. Generate backup manifest
log "Step 4: Generating manifest..."

cat > ${BACKUP_DIR}/${BACKUP_TYPE}/${BACKUP_NAME}.manifest << EOF
Backup Information
==================
Type: ${BACKUP_TYPE}
Date: $(date)
Size: ${SIZE}
Host: ${MONGO_HOST}
Archive: ${BACKUP_NAME}.tar.gz

Databases:
$(tar -tzf ${BACKUP_DIR}/${BACKUP_TYPE}/${BACKUP_NAME}.tar.gz | grep -E "\.bson\.gz$" | cut -d'/' -f2 | sort -u)

Files:
$(tar -tzf ${BACKUP_DIR}/${BACKUP_TYPE}/${BACKUP_NAME}.tar.gz | wc -l) files
EOF

log "Manifest created"

# 6. Cleanup old backups
log "Step 5: Cleaning up old backups..."

# Remove old daily backups
log "Removing daily backups older than ${DAILY_RETENTION} days"
find ${BACKUP_DIR}/daily -name "mongodb_daily_*.tar.gz" -mtime +${DAILY_RETENTION} -delete
find ${BACKUP_DIR}/daily -name "mongodb_daily_*.manifest" -mtime +${DAILY_RETENTION} -delete

# Remove old weekly backups
log "Removing weekly backups older than $((WEEKLY_RETENTION * 7)) days"
find ${BACKUP_DIR}/weekly -name "mongodb_weekly_*.tar.gz" -mtime +$((WEEKLY_RETENTION * 7)) -delete
find ${BACKUP_DIR}/weekly -name "mongodb_weekly_*.manifest" -mtime +$((WEEKLY_RETENTION * 7)) -delete

# 7. Summary
log "=========================================="
log "Backup Summary:"
log "  Type: ${BACKUP_TYPE}"
log "  Size: ${SIZE}"
log "  Location: ${BACKUP_DIR}/${BACKUP_TYPE}/${BACKUP_NAME}.tar.gz"
log "  Daily backups: $(ls -1 ${BACKUP_DIR}/daily/*.tar.gz 2>/dev/null | wc -l)"
log "  Weekly backups: $(ls -1 ${BACKUP_DIR}/weekly/*.tar.gz 2>/dev/null | wc -l)"
log "=========================================="
log "Backup completed successfully!"

# 8. Send notification (optional)
# echo "Backup completed: ${BACKUP_NAME}" | mail -s "MongoDB Backup Success" admin@example.com

exit 0
```

**restore.sh:**
```bash
#!/bin/bash

# Restore script
BACKUP_FILE=$1
MONGO_HOST="localhost:27017"
MONGO_USER="admin"
MONGO_PASS="SecureAdminPassword123!"

if [ -z "$BACKUP_FILE" ]; then
  echo "Usage: $0 <backup_file.tar.gz>"
  exit 1
fi

echo "Restoring from: $BACKUP_FILE"

# Extract
TEMP_DIR="/tmp/mongodb_restore_$$"
mkdir -p $TEMP_DIR
tar -xzf $BACKUP_FILE -C $TEMP_DIR

# Restore
mongorestore \
  --host=$MONGO_HOST \
  --username=$MONGO_USER \
  --password=$MONGO_PASS \
  --authenticationDatabase=admin \
  --oplogReplay \
  --dir=$TEMP_DIR/$(basename $BACKUP_FILE .tar.gz)

# Cleanup
rm -rf $TEMP_DIR

echo "Restore completed!"
```

**Make executable:**
```bash
chmod +x advanced-backup.sh restore.sh
```

**Test backup:**
```bash
# Create backup user first
mongosh --port 27017 -u prodAdmin -p SecureProdPassword123! --authenticationDatabase admin

use admin
db.createUser({
  user: "backupUser",
  pwd: "BackupPassword123!",
  roles: ["backup", "restore"]
})

exit

# Run backup
./advanced-backup.sh

# Check backup
ls -lh /backup/mongodb/daily/

# Test restore
./restore.sh /backup/mongodb/daily/mongodb_daily_*.tar.gz
```

**Schedule with cron:**
```bash
crontab -e

# Daily backup at 2 AM
0 2 * * * /path/to/advanced-backup.sh

# Weekly backup on Sunday at 3 AM (handled by script)
```

</details>

---

## Exercise 3: Failover Testing and Recovery (⭐⭐⭐)

### Yêu cầu

1. Create application that continuously writes to database
2. Simulate primary failure
3. Measure failover time
4. Verify data consistency
5. Document recovery procedure

### Đáp án

<details>
<summary>Xem đáp án</summary>

**failover-test.js:**
```javascript
const { MongoClient } = require('mongodb')

const uri = "mongodb://appUser:AppSecurePass123!@localhost:27017,localhost:27018,localhost:27019/myapp?replicaSet=prodRS&retryWrites=true"

class FailoverTest {
  constructor() {
    this.client = null
    this.stats = {
      totalWrites: 0,
      successfulWrites: 0,
      failedWrites: 0,
      errors: [],
      failoverDetected: false,
      failoverStartTime: null,
      failoverEndTime: null
    }
  }
  
  async connect() {
    this.client = new MongoClient(uri, {
      maxPoolSize: 50,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000
    })
    
    await this.client.connect()
    console.log("✅ Connected to replica set")
    
    // Monitor topology changes
    this.client.on('topologyDescriptionChanged', (event) => {
      console.log("\n🔄 Topology changed:")
      console.log("  Previous:", event.previousDescription.type)
      console.log("  New:", event.newDescription.type)
      
      if (!this.stats.failoverDetected) {
        this.stats.failoverDetected = true
        this.stats.failoverStartTime = new Date()
        console.log("⚠️  Failover detected at:", this.stats.failoverStartTime.toISOString())
      }
    })
  }
  
  async runTest(durationSeconds = 300) {
    const db = this.client.db("myapp")
    const collection = db.collection("failover_test")
    
    console.log(`\n🚀 Starting failover test (${durationSeconds}s)`)
    console.log("📝 Writing continuously...")
    console.log("💡 Trigger failover in another terminal:\n")
    console.log("   mongosh --port 27017 -u prodAdmin -p SecureProdPassword123! --authenticationDatabase admin --eval \"rs.stepDown(120)\"\n")
    
    const startTime = Date.now()
    const endTime = startTime + (durationSeconds * 1000)
    
    while (Date.now() < endTime) {
      this.stats.totalWrites++
      
      try {
        const doc = {
          writeId: this.stats.totalWrites,
          timestamp: new Date(),
          data: `Test data ${this.stats.totalWrites}`
        }
        
        await collection.insertOne(doc, {
          writeConcern: { w: "majority", j: true }
        })
        
        this.stats.successfulWrites++
        
        // Check if failover completed
        if (this.stats.failoverDetected && !this.stats.failoverEndTime) {
          this.stats.failoverEndTime = new Date()
          const failoverTime = (this.stats.failoverEndTime - this.stats.failoverStartTime) / 1000
          console.log(`\n✅ Failover completed in ${failoverTime.toFixed(2)}s`)
        }
        
        process.stdout.write(`\r✅ Writes: ${this.stats.successfulWrites}/${this.stats.totalWrites} (${this.stats.failedWrites} failed)`)
        
      } catch (error) {
        this.stats.failedWrites++
        this.stats.errors.push({
          writeId: this.stats.totalWrites,
          timestamp: new Date(),
          error: error.message
        })
        
        process.stdout.write(`\r❌ Writes: ${this.stats.successfulWrites}/${this.stats.totalWrites} (${this.stats.failedWrites} failed)`)
      }
      
      await new Promise(resolve => setTimeout(resolve, 100))
    }
    
    console.log("\n\n📊 Test completed!")
    this.printReport()
  }
  
  printReport() {
    console.log("\n" + "=".repeat(60))
    console.log("FAILOVER TEST REPORT")
    console.log("=".repeat(60))
    
    console.log("\n📈 Statistics:")
    console.log(`  Total writes attempted: ${this.stats.totalWrites}`)
    console.log(`  Successful writes: ${this.stats.successfulWrites}`)
    console.log(`  Failed writes: ${this.stats.failedWrites}`)
    console.log(`  Success rate: ${(this.stats.successfulWrites / this.stats.totalWrites * 100).toFixed(2)}%`)
    
    if (this.stats.failoverDetected) {
      console.log("\n⏱️  Failover Timing:")
      console.log(`  Start: ${this.stats.failoverStartTime.toISOString()}`)
      console.log(`  End: ${this.stats.failoverEndTime.toISOString()}`)
      
      const failoverDuration = (this.stats.failoverEndTime - this.stats.failoverStartTime) / 1000
      console.log(`  Duration: ${failoverDuration.toFixed(2)}s`)
      
      // Count errors during failover
      const failoverErrors = this.stats.errors.filter(e => 
        e.timestamp >= this.stats.failoverStartTime && 
        e.timestamp <= this.stats.failoverEndTime
      )
      console.log(`  Errors during failover: ${failoverErrors.length}`)
    }
    
    if (this.stats.errors.length > 0) {
      console.log("\n❌ Errors:")
      this.stats.errors.slice(0, 5).forEach(err => {
        console.log(`  [${err.timestamp.toISOString()}] Write ${err.writeId}: ${err.error}`)
      })
      if (this.stats.errors.length > 5) {
        console.log(`  ... and ${this.stats.errors.length - 5} more errors`)
      }
    }
    
    console.log("\n" + "=".repeat(60))
  }
  
  async verifyDataConsistency() {
    console.log("\n🔍 Verifying data consistency...")
    
    const db = this.client.db("myapp")
    const collection = db.collection("failover_test")
    
    // Count documents
    const count = await collection.countDocuments()
    console.log(`  Documents in database: ${count}`)
    console.log(`  Expected (successful writes): ${this.stats.successfulWrites}`)
    
    if (count === this.stats.successfulWrites) {
      console.log("  ✅ Data consistency verified!")
    } else {
      console.log(`  ⚠️  Mismatch: ${Math.abs(count - this.stats.successfulWrites)} documents`)
    }
    
    // Check for gaps in writeId sequence
    const docs = await collection.find().sort({ writeId: 1 }).toArray()
    let gaps = []
    
    for (let i = 1; i < docs.length; i++) {
      const expectedId = docs[i-1].writeId + 1
      if (docs[i].writeId !== expectedId) {
        gaps.push({ expected: expectedId, actual: docs[i].writeId })
      }
    }
    
    if (gaps.length === 0) {
      console.log("  ✅ No gaps in write sequence")
    } else {
      console.log(`  ⚠️  Found ${gaps.length} gaps in sequence`)
    }
  }
  
  async close() {
    await this.client.close()
    console.log("\n👋 Connection closed")
  }
}

// Run test
async function main() {
  const test = new FailoverTest()
  
  try {
    await test.connect()
    await test.runTest(300)  // 5 minutes
    await test.verifyDataConsistency()
  } catch (error) {
    console.error("Test error:", error)
  } finally {
    await test.close()
  }
}

main()
```

**package.json:**
```json
{
  "name": "failover-test",
  "version": "1.0.0",
  "dependencies": {
    "mongodb": "^6.0.0"
  }
}
```

**Run test:**
```bash
# Install dependencies
npm install

# Start test
node failover-test.js

# In another terminal, trigger failover
mongosh --port 27017 -u prodAdmin -p SecureProdPassword123! --authenticationDatabase admin --eval "rs.stepDown(120)"

# Observe:
# - Brief interruption in writes
# - Automatic reconnection
# - Failover time measurement
# - Data consistency verification
```

**Recovery Procedure Document:**
```markdown
# MongoDB Failover Recovery Procedure

## 1. Detection
- Monitor alerts for primary failure
- Check replica set status: `rs.status()`
- Verify application connectivity

## 2. Automatic Failover
- Wait for automatic election (10-30 seconds)
- New primary elected automatically
- Applications reconnect automatically

## 3. Verification
- Check new primary: `rs.status()`
- Verify replication: Check lag on secondaries
- Test application connectivity
- Verify data consistency

## 4. Investigation
- Check logs on failed primary
- Identify root cause
- Document incident

## 5. Recovery
- Fix issues on failed node
- Restart MongoDB on failed node
- Node rejoins as secondary
- Monitor replication catch-up

## 6. Post-Incident
- Review monitoring alerts
- Update runbooks if needed
- Conduct post-mortem
```

</details>

---

## Exercise 4: Production Monitoring System (⭐⭐⭐)

### Yêu cầu

1. Create comprehensive monitoring system
2. Implement alerting thresholds
3. Generate performance reports
4. Create health check endpoint
5. Setup automated monitoring

### Đáp án

<details>
<summary>Xem đáp án</summary>

**production-monitor.js:**
```javascript
const { MongoClient } = require('mongodb')
const fs = require('fs')

const uri = "mongodb://prodAdmin:SecureProdPassword123!@localhost:27017,localhost:27018,localhost:27019/admin?replicaSet=prodRS"

class ProductionMonitor {
  constructor() {
    this.client = null
    this.thresholds = {
      cpu: { warning: 70, critical: 90 },
      memory: { warning: 80, critical: 95 },
      connections: { warning: 70, critical: 90 },
      replicationLag: { warning: 10, critical: 60 },
      diskUsage: { warning: 80, critical: 90 }
    }
    this.alerts = []
  }
  
  async connect() {
    this.client = new MongoClient(uri)
    await this.client.connect()
  }
  
  async checkReplicaSetHealth() {
    const admin = this.client.db("admin")
    const rsStatus = await admin.command({ replSetGetStatus: 1 })
    
    const health = {
      name: "Replica Set Health",
      status: "OK",
      details: {}
    }
    
    // Check for primary
    const primary = rsStatus.members.find(m => m.stateStr === "PRIMARY")
    if (!primary) {
      health.status = "CRITICAL"
      health.details.primary = "No primary found!"
      this.addAlert("CRITICAL", "No primary in replica set")
    } else {
      health.details.primary = primary.name
    }
    
    // Check member health
    const unhealthy = rsStatus.members.filter(m => m.health !== 1)
    if (unhealthy.length > 0) {
      health.status = "WARNING"
      health.details.unhealthyMembers = unhealthy.map(m => m.name)
      this.addAlert("WARNING", `Unhealthy members: ${unhealthy.map(m => m.name).join(", ")}`)
    }
    
    // Check replication lag
    if (primary) {
      const secondaries = rsStatus.members.filter(m => m.stateStr === "SECONDARY")
      let maxLag = 0
      
      secondaries.forEach(sec => {
        const lag = (primary.optimeDate - sec.optimeDate) / 1000
        if (lag > maxLag) maxLag = lag
      })
      
      health.details.maxReplicationLag = `${maxLag.toFixed(2)}s`
      
      if (maxLag > this.thresholds.replicationLag.critical) {
        health.status = "CRITICAL"
        this.addAlert("CRITICAL", `High replication lag: ${maxLag.toFixed(2)}s`)
      } else if (maxLag > this.thresholds.replicationLag.warning) {
        if (health.status === "OK") health.status = "WARNING"
        this.addAlert("WARNING", `Replication lag: ${maxLag.toFixed(2)}s`)
      }
    }
    
    return health
  }
  
  async checkServerStatus() {
    const admin = this.client.db("admin")
    const status = await admin.command({ serverStatus: 1 })
    
    const health = {
      name: "Server Status",
      status: "OK",
      details: {}
    }
    
    // Check connections
    const connCurrent = status.connections.current
    const connAvailable = status.connections.available
    const connTotal = connCurrent + connAvailable
    const connPercent = (connCurrent / connTotal) * 100
    
    health.details.connections = `${connCurrent}/${connTotal} (${connPercent.toFixed(1)}%)`
    
    if (connPercent > this.thresholds.connections.critical) {
      health.status = "CRITICAL"
      this.addAlert("CRITICAL", `High connection usage: ${connPercent.toFixed(1)}%`)
    } else if (connPercent > this.thresholds.connections.warning) {
      health.status = "WARNING"
      this.addAlert("WARNING", `Connection usage: ${connPercent.toFixed(1)}%`)
    }
    
    // Check memory
    health.details.memory = {
      resident: `${status.mem.resident} MB`,
      virtual: `${status.mem.virtual} MB`
    }
    
    // Check cache (WiredTiger)
    if (status.wiredTiger) {
      const cache = status.wiredTiger.cache
      const cacheUsed = cache["bytes currently in the cache"]
      const cacheMax = cache["maximum bytes configured"]
      const cachePercent = (cacheUsed / cacheMax) * 100
      
      health.details.cache = `${(cacheUsed / 1024 / 1024).toFixed(0)}/${(cacheMax / 1024 / 1024).toFixed(0)} MB (${cachePercent.toFixed(1)}%)`
      
      if (cachePercent > 95) {
        if (health.status === "OK") health.status = "WARNING"
        this.addAlert("WARNING", `Cache usage high: ${cachePercent.toFixed(1)}%`)
      }
    }
    
    // Check operations
    health.details.operations = {
      insert: status.opcounters.insert,
      query: status.opcounters.query,
      update: status.opcounters.update,
      delete: status.opcounters.delete
    }
    
    return health
  }
  
  async checkSlowQueries() {
    const dbs = await this.client.db().admin().listDatabases()
    const slowQueries = []
    
    for (const dbInfo of dbs.databases) {
      try {
        const db = this.client.db(dbInfo.name)
        const profile = await db.collection("system.profile")
          .find({ millis: { $gt: 1000 } })
          .sort({ ts: -1 })
          .limit(5)
          .toArray()
        
        slowQueries.push(...profile.map(q => ({
          database: dbInfo.name,
          duration: q.millis,
          operation: q.op,
          timestamp: q.ts
        })))
      } catch (e) {
        // Skip if profiling not enabled
      }
    }
    
    const health = {
      name: "Slow Queries",
      status: slowQueries.length > 10 ? "WARNING" : "OK",
      details: {
        count: slowQueries.length,
        queries: slowQueries.slice(0, 5)
      }
    }
    
    if (slowQueries.length > 10) {
      this.addAlert("WARNING", `${slowQueries.length} slow queries detected`)
    }
    
    return health
  }
  
  addAlert(severity, message) {
    this.alerts.push({
      severity,
      message,
      timestamp: new Date()
    })
  }
  
  async generateReport() {
    console.log("\n" + "=".repeat(70))
    console.log("MONGODB PRODUCTION MONITORING REPORT")
    console.log("=".repeat(70))
    console.log("Generated:", new Date().toLocaleString())
    console.log()
    
    // Run all checks
    const checks = [
      await this.checkReplicaSetHealth(),
      await this.checkServerStatus(),
      await this.checkSlowQueries()
    ]
    
    // Print checks
    checks.forEach(check => {
      const statusIcon = check.status === "OK" ? "✅" : 
                        check.status === "WARNING" ? "⚠️" : "❌"
      
      console.log(`${statusIcon} ${check.name}: ${check.status}`)
      console.log(JSON.stringify(check.details, null, 2))
      console.log()
    })
    
    // Print alerts
    if (this.alerts.length > 0) {
      console.log("🚨 ALERTS:")
      this.alerts.forEach(alert => {
        const icon = alert.severity === "CRITICAL" ? "❌" : "⚠️"
        console.log(`  ${icon} [${alert.severity}] ${alert.message}`)
      })
      console.log()
    }
    
    // Overall status
    const overallStatus = checks.some(c => c.status === "CRITICAL") ? "CRITICAL" :
                         checks.some(c => c.status === "WARNING") ? "WARNING" : "OK"
    
    console.log("=".repeat(70))
    console.log(`OVERALL STATUS: ${overallStatus}`)
    console.log("=".repeat(70))
    
    // Save to file
    const report = {
      timestamp: new Date(),
      overallStatus,
      checks,
      alerts: this.alerts
    }
    
    fs.writeFileSync(
      `/var/log/mongodb/health-report-${Date.now()}.json`,
      JSON.stringify(report, null, 2)
    )
    
    return overallStatus
  }
  
  async close() {
    await this.client.close()
  }
}

// Run monitoring
async function main() {
  const monitor = new ProductionMonitor()
  
  try {
    await monitor.connect()
    const status = await monitor.generateReport()
    
    // Exit code based on status
    process.exit(status === "CRITICAL" ? 2 : status === "WARNING" ? 1 : 0)
    
  } catch (error) {
    console.error("Monitoring error:", error)
    process.exit(2)
  } finally {
    await monitor.close()
  }
}

main()
```

**Schedule monitoring:**
```bash
# Run every 5 minutes
crontab -e

*/5 * * * * /usr/bin/node /path/to/production-monitor.js
```

</details>

---

## Exercise 5: Complete Production Deployment (⭐⭐⭐)

### Yêu cầu

Deploy complete production system:

1. Setup 5-member replica set (3 data + 2 delayed backup)
2. Configure all security features
3. Implement monitoring và alerting
4. Setup automated backups
5. Create runbook documentation
6. Perform disaster recovery drill

### Đáp án

<details>
<summary>Xem đáp án</summary>

**Complete setup script:**

```bash
#!/bin/bash

echo "=== MongoDB Production Deployment ==="
echo

# 1. Create directories
echo "Step 1: Creating directories..."
mkdir -p /data/prod/{data1,data2,data3,backup1,backup2}
mkdir -p /var/log/mongodb
mkdir -p /backup/mongodb/{daily,weekly}
mkdir -p /etc/mongodb

# 2. Create keyfile
echo "Step 2: Creating keyfile..."
openssl rand -base64 756 > /etc/mongodb/keyfile
chmod 400 /etc/mongodb/keyfile

# 3. Create SSL certificates (self-signed for testing)
echo "Step 3: Creating SSL certificates..."
openssl req -newkey rsa:2048 -new -x509 -days 365 -nodes \
  -out /etc/mongodb/mongodb-cert.crt \
  -keyout /etc/mongodb/mongodb-cert.key \
  -subj "/C=US/ST=State/L=City/O=Organization/CN=mongodb"

cat /etc/mongodb/mongodb-cert.key /etc/mongodb/mongodb-cert.crt > /etc/mongodb/mongodb.pem
chmod 400 /etc/mongodb/mongodb.pem

echo "✅ Setup completed!"
echo
echo "Next steps:"
echo "1. Start MongoDB instances"
echo "2. Initialize replica set"
echo "3. Configure users"
echo "4. Enable monitoring"
echo "5. Test failover"
```

**Runbook documentation:**

```markdown
# MongoDB Production Runbook

## Architecture

- 5-member replica set
- 3 data-bearing members (priority 3, 2, 1)
- 2 delayed backup members (delay: 1 hour, hidden, priority 0)

## Daily Operations

### Morning Checks
- [ ] Check replica set status
- [ ] Review overnight alerts
- [ ] Verify backup completion
- [ ] Check disk space
- [ ] Review slow query log

### Monitoring
- Dashboard: http://monitoring.example.com
- Alerts: Slack #mongodb-alerts
- Logs: /var/log/mongodb/

## Emergency Procedures

### Primary Failure
1. Verify automatic failover completed
2. Check new primary: `rs.status()`
3. Investigate failed node
4. Restart failed node when ready
5. Monitor replication catch-up

### Data Corruption
1. Stop writes to affected database
2. Identify corruption extent
3. Restore from latest backup
4. Apply oplog for point-in-time recovery
5. Verify data integrity
6. Resume operations

### Performance Degradation
1. Check current operations: `db.currentOp()`
2. Kill long-running queries if needed
3. Check for missing indexes
4. Review recent schema changes
5. Scale resources if needed

## Contacts

- On-call: +1-555-0100
- DBA Team: dba@example.com
- Escalation: manager@example.com
```

</details>

---

## 📝 Tóm Tắt

### Key Learnings

1. **Production Setup**: Replica set, authentication, security
2. **Backup Strategy**: Automated, verified, tested
3. **Failover Testing**: Measure, verify, document
4. **Monitoring**: Comprehensive, automated, alerting
5. **Documentation**: Runbooks, procedures, contacts

### Best Practices

```
✅ Always use replica sets (minimum 3 members)
✅ Enable authentication and TLS
✅ Automate backups and test restores
✅ Monitor all key metrics
✅ Test failover regularly
✅ Document everything
✅ Have runbooks ready
✅ Practice disaster recovery
```

---

**Hoàn thành!** Bạn đã nắm vững production deployment. 🎉

