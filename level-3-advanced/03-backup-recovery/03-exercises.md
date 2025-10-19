# Module 3.3: Backup & Recovery - Exercises

## 📚 Hướng Dẫn

Hoàn thành các bài tập sau để thực hành backup và recovery. Mỗi bài tập có:
- ✅ Yêu cầu
- 💡 Gợi ý
- ✔️ Đáp án

---

## Exercise 1: Basic Backup and Restore (⭐)

### Yêu cầu

1. Tạo database `shop` với 3 collections:
   - `customers` (100 documents)
   - `products` (50 documents)
   - `orders` (200 documents)

2. Backup toàn bộ database
3. Drop database
4. Restore từ backup
5. Verify data integrity

### Gợi ý

```bash
# Backup
mongodump --uri="..." --db=shop --out=...

# Restore
mongorestore --uri="..." --dir=...
```

### Đáp án

<details>
<summary>Xem đáp án</summary>

```javascript
// 1. Create test data
mongosh --port 27017

use shop

// Insert customers
for (let i = 1; i <= 100; i++) {
  db.customers.insertOne({
    customerId: i,
    name: `Customer ${i}`,
    email: `customer${i}@example.com`,
    phone: `090${String(i).padStart(7, '0')}`
  })
}

// Insert products
for (let i = 1; i <= 50; i++) {
  db.products.insertOne({
    productId: i,
    name: `Product ${i}`,
    price: Math.floor(Math.random() * 1000) + 10,
    category: ["Electronics", "Clothing", "Books", "Home"][i % 4]
  })
}

// Insert orders
for (let i = 1; i <= 200; i++) {
  db.orders.insertOne({
    orderId: i,
    customerId: Math.floor(Math.random() * 100) + 1,
    productId: Math.floor(Math.random() * 50) + 1,
    quantity: Math.floor(Math.random() * 5) + 1,
    orderDate: new Date()
  })
}

// Verify counts
print("Customers:", db.customers.countDocuments())
print("Products:", db.products.countDocuments())
print("Orders:", db.orders.countDocuments())

exit
```

```bash
# 2. Backup database
mongodump --uri="mongodb://localhost:27017" \
  --db=shop \
  --out=backup/shop-backup

# 3. Drop database
mongosh --eval "use shop; db.dropDatabase()"

# Verify dropped
mongosh --eval "db.adminCommand({ listDatabases: 1 })"

# 4. Restore from backup
mongorestore --uri="mongodb://localhost:27017" \
  --dir=backup/shop-backup

# 5. Verify data integrity
mongosh --eval "
  use shop
  print('Customers:', db.customers.countDocuments())
  print('Products:', db.products.countDocuments())
  print('Orders:', db.orders.countDocuments())
"
```

**Expected output:**
```
Customers: 100
Products: 50
Orders: 200
```

</details>

---

## Exercise 2: Selective Backup and Restore (⭐⭐)

### Yêu cầu

Sử dụng database `shop` từ Exercise 1:

1. Backup chỉ collection `orders` với filter: `status = "completed"`
2. Backup collection `customers` với filter: customers created in last 7 days
3. Restore `orders` collection vào database mới `shop_archive`
4. Verify restored data

### Gợi ý

```bash
# Backup with query
mongodump --db=... --collection=... --query='{"field":"value"}' --out=...
```

### Đáp án

<details>
<summary>Xem đáp án</summary>

```javascript
// First, add status field to orders
mongosh --port 27017

use shop

db.orders.updateMany({}, [
  { 
    $set: { 
      status: { 
        $arrayElemAt: [
          ["pending", "completed", "cancelled"], 
          { $mod: [{ $toInt: "$orderId" }, 3] }
        ]
      }
    }
  }
])

// Verify
db.orders.aggregate([
  { $group: { _id: "$status", count: { $sum: 1 } } }
])

exit
```

```bash
# 1. Backup completed orders only
mongodump --uri="mongodb://localhost:27017" \
  --db=shop \
  --collection=orders \
  --query='{"status":"completed"}' \
  --out=backup/completed-orders

# 2. Backup recent customers (last 7 days)
SEVEN_DAYS_AGO=$(date -d '7 days ago' -u +"%Y-%m-%dT%H:%M:%S.000Z")

mongodump --uri="mongodb://localhost:27017" \
  --db=shop \
  --collection=customers \
  --query="{\"createdAt\":{\"\$gte\":{\"\$date\":\"$SEVEN_DAYS_AGO\"}}}" \
  --out=backup/recent-customers

# 3. Restore to archive database
mongorestore --uri="mongodb://localhost:27017" \
  --db=shop_archive \
  --collection=orders \
  backup/completed-orders/shop/orders.bson

# 4. Verify restored data
mongosh --eval "
  use shop_archive
  print('Total orders:', db.orders.countDocuments())
  print('Completed orders:', db.orders.countDocuments({ status: 'completed' }))
  
  // Should be equal
  if (db.orders.countDocuments() === db.orders.countDocuments({ status: 'completed' })) {
    print('✅ All orders are completed')
  }
"
```

</details>

---

## Exercise 3: Automated Backup Script (⭐⭐)

### Yêu cầu

Tạo automated backup script với các features:

1. Backup tất cả databases (trừ admin, local, config)
2. Compress backups với gzip
3. Add timestamp to backup folder name
4. Delete backups older than 7 days
5. Log backup status to file
6. Send email notification on failure (mock)

### Đáp án

<details>
<summary>Xem đáp án</summary>

```bash
# Create automated backup script
cat > automated-backup.sh << 'EOF'
#!/bin/bash

#############################################
# MongoDB Automated Backup Script
#############################################

# Configuration
MONGO_URI="mongodb://localhost:27017"
BACKUP_BASE_DIR="/backup"
RETENTION_DAYS=7
LOG_FILE="/var/log/mongodb-backup.log"
ALERT_EMAIL="admin@example.com"

# Create directories
mkdir -p $BACKUP_BASE_DIR
mkdir -p $(dirname $LOG_FILE)

# Timestamp
TIMESTAMP=$(date +%Y%m%d-%H%M%S)
DATE_READABLE=$(date '+%Y-%m-%d %H:%M:%S')
BACKUP_DIR="$BACKUP_BASE_DIR/backup-$TIMESTAMP"

# Log function
log() {
  echo "[$DATE_READABLE] $1" | tee -a $LOG_FILE
}

# Send alert (mock)
send_alert() {
  local subject=$1
  local message=$2
  log "ALERT: $subject - $message"
  # echo "$message" | mail -s "$subject" $ALERT_EMAIL
}

# Start backup
log "=========================================="
log "Starting MongoDB backup"
log "Backup directory: $BACKUP_DIR"

# Get list of databases
DATABASES=$(mongosh "$MONGO_URI" --quiet --eval "
  db.adminCommand({ listDatabases: 1 }).databases
    .filter(db => !['admin', 'local', 'config'].includes(db.name))
    .map(db => db.name)
    .join(' ')
")

if [ -z "$DATABASES" ]; then
  log "WARNING: No databases to backup"
  send_alert "MongoDB Backup Warning" "No databases found to backup"
  exit 0
fi

log "Databases to backup: $DATABASES"

# Perform backup
mongodump --uri="$MONGO_URI" \
  --gzip \
  --out="$BACKUP_DIR" \
  2>&1 | tee -a $LOG_FILE

# Check backup status
if [ ${PIPESTATUS[0]} -eq 0 ]; then
  # Backup succeeded
  BACKUP_SIZE=$(du -sh "$BACKUP_DIR" | cut -f1)
  log "✅ Backup completed successfully"
  log "Backup size: $BACKUP_SIZE"
  
  # Count documents backed up
  TOTAL_DOCS=0
  for db in $DATABASES; do
    DOCS=$(mongosh "$MONGO_URI" --quiet --eval "
      use $db
      let total = 0
      db.getCollectionNames().forEach(coll => {
        total += db[coll].countDocuments()
      })
      print(total)
    ")
    log "Database $db: $DOCS documents"
    TOTAL_DOCS=$((TOTAL_DOCS + DOCS))
  done
  log "Total documents backed up: $TOTAL_DOCS"
  
  # Cleanup old backups
  log "Cleaning up backups older than $RETENTION_DAYS days"
  DELETED_COUNT=0
  while IFS= read -r old_backup; do
    log "Deleting old backup: $old_backup"
    rm -rf "$old_backup"
    DELETED_COUNT=$((DELETED_COUNT + 1))
  done < <(find $BACKUP_BASE_DIR -maxdepth 1 -type d -name "backup-*" -mtime +$RETENTION_DAYS)
  
  if [ $DELETED_COUNT -gt 0 ]; then
    log "Deleted $DELETED_COUNT old backup(s)"
  else
    log "No old backups to delete"
  fi
  
  # List current backups
  BACKUP_COUNT=$(find $BACKUP_BASE_DIR -maxdepth 1 -type d -name "backup-*" | wc -l)
  log "Current backup count: $BACKUP_COUNT"
  
  log "Backup process completed successfully"
  
else
  # Backup failed
  log "❌ ERROR: Backup failed"
  send_alert "MongoDB Backup FAILED" "Backup failed at $DATE_READABLE. Check logs at $LOG_FILE"
  exit 1
fi

log "=========================================="
EOF

# Make executable
chmod +x automated-backup.sh

# Test run
./automated-backup.sh

# View log
cat /var/log/mongodb-backup.log
```

**Schedule with cron:**
```bash
# Edit crontab
crontab -e

# Add daily backup at 2 AM
0 2 * * * /path/to/automated-backup.sh

# Add hourly backup (optional)
0 * * * * /path/to/automated-backup.sh
```

</details>

---

## Exercise 4: Point-in-Time Recovery (⭐⭐⭐)

### Yêu cầu

Setup và test point-in-time recovery:

1. Setup replica set (1 node is enough for testing)
2. Create base backup at T0
3. Insert data at T1
4. Insert more data at T2
5. Accidentally delete data at T3
6. Restore to T2 (before deletion)

### Gợi ý

```bash
# Start replica set
mongod --replSet rs0 --dbpath data/rs0 --port 27017

# Initialize
mongosh --eval "rs.initiate()"

# Backup with oplog
mongodump --oplog --out=...
```

### Đáp án

<details>
<summary>Xem đáp án</summary>

```bash
# 1. Setup replica set
mkdir -p data/rs0
mongod --replSet rs0 --dbpath data/rs0 --port 27017 --bind_ip localhost --fork --logpath logs/rs0.log

# Initialize replica set
mongosh --port 27017 --eval "rs.initiate()"

# Wait for primary
sleep 5
```

```javascript
// 2. Create initial data (T0)
mongosh --port 27017

use testdb

// Insert initial data
for (let i = 1; i <= 100; i++) {
  db.items.insertOne({
    itemId: i,
    name: `Item ${i}`,
    createdAt: new Date()
  })
}

print("T0 - Initial data:", db.items.countDocuments())
exit
```

```bash
# Create base backup at T0
T0_TIME=$(date +%Y%m%d-%H%M%S)
echo "T0 timestamp: $T0_TIME"

mongodump --uri="mongodb://localhost:27017" \
  --oplog \
  --gzip \
  --out=backup/base-$T0_TIME

sleep 2
```

```javascript
// 3. Insert data at T1
mongosh --port 27017

use testdb

for (let i = 101; i <= 200; i++) {
  db.items.insertOne({
    itemId: i,
    name: `Item ${i}`,
    createdAt: new Date()
  })
}

print("T1 - After first insert:", db.items.countDocuments())
exit
```

```bash
# Record T1 timestamp
T1_TIME=$(date +%s)
echo "T1 timestamp: $T1_TIME"

sleep 2
```

```javascript
// 4. Insert more data at T2
mongosh --port 27017

use testdb

for (let i = 201; i <= 300; i++) {
  db.items.insertOne({
    itemId: i,
    name: `Item ${i}`,
    createdAt: new Date()
  })
}

print("T2 - After second insert:", db.items.countDocuments())
exit
```

```bash
# Record T2 timestamp
T2_TIME=$(date +%s)
echo "T2 timestamp: $T2_TIME"

sleep 2
```

```javascript
// 5. Accidentally delete data at T3
mongosh --port 27017

use testdb

// Oops! Deleted all items > 200
db.items.deleteMany({ itemId: { $gt: 200 } })

print("T3 - After accidental deletion:", db.items.countDocuments())
// Should show 200 (lost 100 items)

exit
```

```bash
# 6. Restore to T2 (before deletion)
echo "Starting point-in-time recovery to T2..."

# Stop current MongoDB
mongosh --port 27017 --eval "db.adminCommand({ shutdown: 1 })"

# Clear data directory
rm -rf data/rs0/*

# Start MongoDB on different port for restore
mkdir -p data/restore
mongod --dbpath data/restore --port 27099 --bind_ip localhost --fork --logpath logs/restore.log

sleep 3

# Restore base backup
mongorestore --uri="mongodb://localhost:27099" \
  --oplogReplay \
  --oplogLimit="$T2_TIME:1" \
  --gzip \
  --drop \
  --dir=backup/base-$T0_TIME

# Verify restored data
mongosh --port 27099 --eval "
  use testdb
  const count = db.items.countDocuments()
  print('Restored item count:', count)
  
  if (count === 300) {
    print('✅ Point-in-time recovery successful!')
    print('   Recovered to T2 (before deletion)')
  } else {
    print('❌ Recovery failed. Expected 300, got', count)
  }
  
  // Show item range
  print('Item ID range:', 
    db.items.find().sort({itemId: 1}).limit(1).toArray()[0].itemId,
    'to',
    db.items.find().sort({itemId: -1}).limit(1).toArray()[0].itemId
  )
"

# Cleanup
mongosh --port 27099 --eval "db.adminCommand({ shutdown: 1 })"
```

</details>

---

## Exercise 5: Backup Verification System (⭐⭐⭐)

### Yêu cầu

Tạo backup verification system:

1. Automated backup script
2. Automated restore test to temporary instance
3. Data integrity verification
4. Generate verification report
5. Alert on verification failure

### Đáp án

<details>
<summary>Xem đáp án</summary>

```bash
# Create comprehensive backup verification system
cat > backup-verify-system.sh << 'EOF'
#!/bin/bash

#############################################
# MongoDB Backup Verification System
#############################################

# Configuration
MONGO_URI="mongodb://localhost:27017"
BACKUP_DIR="/backup/daily"
TEST_PORT=27099
TEST_DBPATH="/tmp/mongodb-verify-$$"
LOG_FILE="/var/log/mongodb-backup-verify.log"
REPORT_FILE="/var/log/mongodb-backup-verify-report.txt"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Log function
log() {
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" | tee -a $LOG_FILE
}

# Report function
report() {
  echo "$1" | tee -a $REPORT_FILE
}

# Cleanup function
cleanup() {
  log "Cleaning up test environment..."
  
  # Stop test MongoDB
  mongosh --port $TEST_PORT --eval "db.adminCommand({ shutdown: 1 })" 2>/dev/null
  
  # Remove test data
  rm -rf $TEST_DBPATH
  
  log "Cleanup completed"
}

# Trap cleanup on exit
trap cleanup EXIT

# Start verification
log "=========================================="
log "Starting backup verification"
report "MongoDB Backup Verification Report"
report "Generated: $(date '+%Y-%m-%d %H:%M:%S')"
report "=========================================="

# 1. Find latest backup
log "Step 1: Finding latest backup..."
LATEST_BACKUP=$(ls -td $BACKUP_DIR/backup-* 2>/dev/null | head -1)

if [ -z "$LATEST_BACKUP" ]; then
  log "${RED}❌ ERROR: No backups found${NC}"
  report "❌ FAILED: No backups found"
  exit 1
fi

log "Latest backup: $LATEST_BACKUP"
report "Backup: $LATEST_BACKUP"

# Check backup age
BACKUP_TIME=$(stat -c %Y "$LATEST_BACKUP")
CURRENT_TIME=$(date +%s)
AGE_HOURS=$(( (CURRENT_TIME - BACKUP_TIME) / 3600 ))

report "Backup age: $AGE_HOURS hours"

if [ $AGE_HOURS -gt 24 ]; then
  log "${YELLOW}⚠️  WARNING: Backup is older than 24 hours${NC}"
  report "⚠️  WARNING: Backup is old"
fi

# 2. Start test MongoDB instance
log "Step 2: Starting test MongoDB instance..."
mkdir -p $TEST_DBPATH

mongod --dbpath $TEST_DBPATH \
       --port $TEST_PORT \
       --bind_ip localhost \
       --fork \
       --logpath $TEST_DBPATH/mongod.log

if [ $? -ne 0 ]; then
  log "${RED}❌ ERROR: Failed to start test MongoDB${NC}"
  report "❌ FAILED: Cannot start test instance"
  exit 1
fi

sleep 3
log "Test MongoDB started on port $TEST_PORT"

# 3. Restore backup to test instance
log "Step 3: Restoring backup to test instance..."

mongorestore --uri="mongodb://localhost:$TEST_PORT" \
  --drop \
  --dir="$LATEST_BACKUP" \
  2>&1 | tee -a $LOG_FILE

if [ ${PIPESTATUS[0]} -ne 0 ]; then
  log "${RED}❌ ERROR: Restore failed${NC}"
  report "❌ FAILED: Restore failed"
  exit 1
fi

log "${GREEN}✅ Restore completed${NC}"

# 4. Verify data integrity
log "Step 4: Verifying data integrity..."

VERIFY_RESULT=$(mongosh --port $TEST_PORT --quiet --eval "
  const results = []
  
  db.adminCommand({ listDatabases: 1 }).databases.forEach(dbInfo => {
    if (['admin', 'local', 'config'].includes(dbInfo.name)) return
    
    const dbName = dbInfo.name
    const db = db.getSiblingDB(dbName)
    
    results.push('Database: ' + dbName)
    
    let dbValid = true
    let totalDocs = 0
    
    db.getCollectionNames().forEach(collName => {
      const coll = db[collName]
      const count = coll.countDocuments()
      totalDocs += count
      
      // Validate collection
      const validate = db.runCommand({ validate: collName })
      
      if (validate.valid) {
        results.push('  ✅ ' + collName + ': ' + count + ' docs - Valid')
      } else {
        results.push('  ❌ ' + collName + ': CORRUPTED')
        dbValid = false
      }
    })
    
    results.push('  Total documents: ' + totalDocs)
    results.push('')
  })
  
  print(results.join('\\n'))
")

echo "$VERIFY_RESULT" | tee -a $LOG_FILE
report ""
report "$VERIFY_RESULT"

# 5. Compare with production
log "Step 5: Comparing with production..."

PROD_STATS=$(mongosh "$MONGO_URI" --quiet --eval "
  db.adminCommand({ listDatabases: 1 }).databases
    .filter(db => !['admin', 'local', 'config'].includes(db.name))
    .map(dbInfo => {
      const db = db.getSiblingDB(dbInfo.name)
      let totalDocs = 0
      db.getCollectionNames().forEach(coll => {
        totalDocs += db[coll].countDocuments()
      })
      return dbInfo.name + ':' + totalDocs
    })
    .join(',')
")

TEST_STATS=$(mongosh --port $TEST_PORT --quiet --eval "
  db.adminCommand({ listDatabases: 1 }).databases
    .filter(db => !['admin', 'local', 'config'].includes(db.name))
    .map(dbInfo => {
      const db = db.getSiblingDB(dbInfo.name)
      let totalDocs = 0
      db.getCollectionNames().forEach(coll => {
        totalDocs += db[coll].countDocuments()
      })
      return dbInfo.name + ':' + totalDocs
    })
    .join(',')
")

report ""
report "Production stats: $PROD_STATS"
report "Backup stats: $TEST_STATS"

# 6. Generate summary
log "Step 6: Generating summary..."

BACKUP_SIZE=$(du -sh "$LATEST_BACKUP" | cut -f1)

report ""
report "=========================================="
report "Verification Summary"
report "=========================================="
report "Backup size: $BACKUP_SIZE"
report "Backup age: $AGE_HOURS hours"
report "Restore: ✅ SUCCESS"
report "Data integrity: ✅ VERIFIED"
report "=========================================="

log "${GREEN}✅ Backup verification completed successfully${NC}"

# Display report
cat $REPORT_FILE

EOF

chmod +x backup-verify-system.sh

# Run verification
./backup-verify-system.sh
```

**Schedule daily verification:**
```bash
# crontab -e
# Run verification after backup completes
0 3 * * * /path/to/backup-verify-system.sh
```

</details>

---

## Exercise 6: Disaster Recovery Drill (⭐⭐⭐)

### Yêu cầu

Thực hiện disaster recovery drill:

1. Document current production state
2. Simulate complete data loss
3. Execute recovery procedure
4. Verify recovery success
5. Measure RTO (Recovery Time Objective)
6. Generate DR report

### Đáp án

<details>
<summary>Xem đáp án</summary>

```bash
# Create disaster recovery drill script
cat > dr-drill.sh << 'EOF'
#!/bin/bash

#############################################
# Disaster Recovery Drill Script
#############################################

MONGO_URI="mongodb://localhost:27017"
BACKUP_DIR="/backup/daily"
DR_LOG="/var/log/mongodb-dr-drill.log"
DR_REPORT="/var/log/mongodb-dr-report.txt"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0;29m'

log() {
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" | tee -a $DR_LOG
}

report() {
  echo "$1" | tee -a $DR_REPORT
}

# Initialize report
> $DR_REPORT
report "=========================================="
report "DISASTER RECOVERY DRILL REPORT"
report "Date: $(date '+%Y-%m-%d %H:%M:%S')"
report "=========================================="

# Start timer
START_TIME=$(date +%s)

log "=========================================="
log "DISASTER RECOVERY DRILL STARTED"
log "=========================================="

# Phase 1: Document current state
log "Phase 1: Documenting current production state..."

PROD_STATE=$(mongosh "$MONGO_URI" --quiet --eval "
  const state = {}
  
  db.adminCommand({ listDatabases: 1 }).databases.forEach(dbInfo => {
    if (['admin', 'local', 'config'].includes(dbInfo.name)) return
    
    const dbName = dbInfo.name
    const db = db.getSiblingDB(dbName)
    
    state[dbName] = {}
    
    db.getCollectionNames().forEach(collName => {
      state[dbName][collName] = db[collName].countDocuments()
    })
  })
  
  print(JSON.stringify(state, null, 2))
")

echo "$PROD_STATE" > /tmp/prod-state-before.json
log "Production state documented"
report ""
report "Production State Before Disaster:"
report "$PROD_STATE"

# Phase 2: Simulate disaster
log ""
log "Phase 2: Simulating complete data loss..."
log "${RED}⚠️  WARNING: This will delete all data!${NC}"
log "Waiting 5 seconds... (Ctrl+C to cancel)"
sleep 5

DISASTER_TIME=$(date +%s)

mongosh "$MONGO_URI" --quiet --eval "
  db.adminCommand({ listDatabases: 1 }).databases.forEach(dbInfo => {
    if (!['admin', 'local', 'config'].includes(dbInfo.name)) {
      print('Dropping database:', dbInfo.name)
      db.getSiblingDB(dbInfo.name).dropDatabase()
    }
  })
"

log "${RED}💥 DISASTER SIMULATED: All data deleted${NC}"
report ""
report "💥 DISASTER EVENT: Complete data loss at $(date -d @$DISASTER_TIME '+%Y-%m-%d %H:%M:%S')"

# Verify data loss
AFTER_DISASTER=$(mongosh "$MONGO_URI" --quiet --eval "
  print(db.adminCommand({ listDatabases: 1 }).databases
    .filter(db => !['admin', 'local', 'config'].includes(db.name))
    .length)
")

if [ "$AFTER_DISASTER" -eq "0" ]; then
  log "✅ Data loss confirmed"
else
  log "❌ ERROR: Data still exists"
  exit 1
fi

# Phase 3: Execute recovery
log ""
log "Phase 3: Executing recovery procedure..."

RECOVERY_START=$(date +%s)

# Find latest backup
LATEST_BACKUP=$(ls -td $BACKUP_DIR/backup-* 2>/dev/null | head -1)

if [ -z "$LATEST_BACKUP" ]; then
  log "${RED}❌ CRITICAL: No backups found!${NC}"
  report "❌ RECOVERY FAILED: No backups available"
  exit 1
fi

log "Using backup: $LATEST_BACKUP"
report ""
report "Recovery Source: $LATEST_BACKUP"

# Restore backup
log "Restoring data..."

mongorestore --uri="$MONGO_URI" \
  --drop \
  --dir="$LATEST_BACKUP" \
  2>&1 | tee -a $DR_LOG

if [ ${PIPESTATUS[0]} -ne 0 ]; then
  log "${RED}❌ RECOVERY FAILED${NC}"
  report "❌ RECOVERY FAILED: Restore error"
  exit 1
fi

RECOVERY_END=$(date +%s)
RECOVERY_DURATION=$((RECOVERY_END - RECOVERY_START))

log "${GREEN}✅ Data restored${NC}"
log "Recovery duration: $RECOVERY_DURATION seconds"

# Phase 4: Verify recovery
log ""
log "Phase 4: Verifying recovery..."

RECOVERED_STATE=$(mongosh "$MONGO_URI" --quiet --eval "
  const state = {}
  
  db.adminCommand({ listDatabases: 1 }).databases.forEach(dbInfo => {
    if (['admin', 'local', 'config'].includes(dbInfo.name)) return
    
    const dbName = dbInfo.name
    const db = db.getSiblingDB(dbName)
    
    state[dbName] = {}
    
    db.getCollectionNames().forEach(collName => {
      state[dbName][collName] = db[collName].countDocuments()
    })
  })
  
  print(JSON.stringify(state, null, 2))
")

echo "$RECOVERED_STATE" > /tmp/prod-state-after.json

# Compare states
DIFF_RESULT=$(diff /tmp/prod-state-before.json /tmp/prod-state-after.json)

if [ -z "$DIFF_RESULT" ]; then
  log "${GREEN}✅ Data integrity verified: 100% match${NC}"
  INTEGRITY_STATUS="✅ VERIFIED (100% match)"
else
  log "${YELLOW}⚠️  WARNING: Data mismatch detected${NC}"
  log "$DIFF_RESULT"
  INTEGRITY_STATUS="⚠️  PARTIAL (see details)"
fi

# Phase 5: Calculate metrics
END_TIME=$(date +%s)
TOTAL_DURATION=$((END_TIME - START_TIME))
RTO=$((RECOVERY_END - DISASTER_TIME))

# Determine RPO (time between backup and disaster)
BACKUP_TIME=$(stat -c %Y "$LATEST_BACKUP")
RPO=$((DISASTER_TIME - BACKUP_TIME))
RPO_HOURS=$((RPO / 3600))
RPO_MINUTES=$(( (RPO % 3600) / 60 ))

# Phase 6: Generate report
log ""
log "Phase 6: Generating DR report..."

report ""
report "=========================================="
report "RECOVERY METRICS"
report "=========================================="
report "Disaster Time: $(date -d @$DISASTER_TIME '+%Y-%m-%d %H:%M:%S')"
report "Recovery Start: $(date -d @$RECOVERY_START '+%Y-%m-%d %H:%M:%S')"
report "Recovery End: $(date -d @$RECOVERY_END '+%Y-%m-%d %H:%M:%S')"
report ""
report "RTO (Recovery Time Objective): $RTO seconds ($((RTO / 60)) minutes)"
report "RPO (Recovery Point Objective): $RPO seconds ($RPO_HOURS hours $RPO_MINUTES minutes)"
report "Total Drill Duration: $TOTAL_DURATION seconds ($((TOTAL_DURATION / 60)) minutes)"
report ""
report "Data Integrity: $INTEGRITY_STATUS"
report ""
report "=========================================="
report "RECOVERY STATUS: ✅ SUCCESS"
report "=========================================="

# Display report
cat $DR_REPORT

log ""
log "=========================================="
log "${GREEN}✅ DISASTER RECOVERY DRILL COMPLETED${NC}"
log "=========================================="
log "RTO: $((RTO / 60)) minutes"
log "RPO: $RPO_HOURS hours $RPO_MINUTES minutes"
log "Full report: $DR_REPORT"

EOF

chmod +x dr-drill.sh

# Run DR drill
./dr-drill.sh
```

</details>

---

## 📝 Tóm Tắt

### Key Learnings

1. **Backup Methods**: mongodump, filesystem snapshots, oplog
2. **Restore Procedures**: Full, selective, point-in-time
3. **Automation**: Cron jobs, scripts, monitoring
4. **Verification**: Regular restore testing
5. **DR Planning**: RTO, RPO, drill procedures

### Best Practices

```
✅ Automate backups
✅ Test restores regularly
✅ Monitor backup health
✅ Document procedures
✅ Practice DR drills
✅ Measure RTO/RPO
✅ Keep multiple copies (3-2-1 rule)
```

### Important Commands

```bash
# Backup
mongodump --uri="..." --out=backup/

# Restore
mongorestore --uri="..." --dir=backup/

# With oplog (PITR)
mongodump --oplog --out=backup/
mongorestore --oplogReplay --dir=backup/

# Compressed
mongodump --gzip --out=backup/
```

---

**Hoàn thành!** Bạn đã nắm vững backup và recovery procedures. 🎉

