# Module 3.3: Backup & Recovery - Practice

## 🎯 Mục Tiêu

Trong bài thực hành này, bạn sẽ:
- ✅ Perform backups với mongodump
- ✅ Restore databases và collections
- ✅ Setup automated backup scripts
- ✅ Test point-in-time recovery
- ✅ Implement backup monitoring
- ✅ Practice disaster recovery

---

## 1. Setup Test Environment

### 1.1 Create Test Data

```bash
# Start MongoDB
mongod --dbpath data/db --port 27017
```

```javascript
// Connect and create test data
mongosh --port 27017

use testdb

// Insert users
for (let i = 1; i <= 1000; i++) {
  db.users.insertOne({
    userId: i,
    name: `User ${i}`,
    email: `user${i}@example.com`,
    createdAt: new Date()
  })
}

// Insert orders
for (let i = 1; i <= 5000; i++) {
  db.orders.insertOne({
    orderId: i,
    userId: Math.floor(Math.random() * 1000) + 1,
    amount: Math.floor(Math.random() * 1000) + 10,
    status: ["pending", "completed", "cancelled"][Math.floor(Math.random() * 3)],
    orderDate: new Date()
  })
}

// Insert products
for (let i = 1; i <= 100; i++) {
  db.products.insertOne({
    productId: i,
    name: `Product ${i}`,
    price: Math.floor(Math.random() * 500) + 10,
    stock: Math.floor(Math.random() * 100)
  })
}

// Verify data
db.users.countDocuments()    // 1000
db.orders.countDocuments()   // 5000
db.products.countDocuments() // 100
```

---

## 2. Basic Backup with mongodump

### 2.1 Full Database Backup

```bash
# Create backup directory
mkdir -p backup

# Backup entire database
mongodump --uri="mongodb://localhost:27017" --out=backup/full-backup-$(date +%Y%m%d-%H%M%S)

# Check backup
ls -lh backup/
```

**Output:**
```
backup/full-backup-20250115-140530/
├── admin/
├── config/
├── local/
└── testdb/
    ├── users.bson
    ├── users.metadata.json
    ├── orders.bson
    ├── orders.metadata.json
    ├── products.bson
    └── products.metadata.json
```

### 2.2 Specific Database Backup

```bash
# Backup specific database
mongodump --uri="mongodb://localhost:27017" \
  --db=testdb \
  --out=backup/testdb-backup-$(date +%Y%m%d-%H%M%S)

# Check size
du -sh backup/testdb-backup-*
```

### 2.3 Specific Collection Backup

```bash
# Backup specific collection
mongodump --uri="mongodb://localhost:27017" \
  --db=testdb \
  --collection=users \
  --out=backup/users-backup-$(date +%Y%m%d-%H%M%S)

# Verify
ls -lh backup/users-backup-*/testdb/
```

### 2.4 Compressed Backup

```bash
# Backup with gzip compression
mongodump --uri="mongodb://localhost:27017" \
  --db=testdb \
  --gzip \
  --out=backup/compressed-backup-$(date +%Y%m%d-%H%M%S)

# Compare sizes
du -sh backup/testdb-backup-*
du -sh backup/compressed-backup-*
```

### 2.5 Backup with Query Filter

```bash
# Backup only completed orders
mongodump --uri="mongodb://localhost:27017" \
  --db=testdb \
  --collection=orders \
  --query='{"status":"completed"}' \
  --out=backup/completed-orders-$(date +%Y%m%d-%H%M%S)
```

---

## 3. Restore with mongorestore

### 3.1 Full Database Restore

```bash
# Drop existing database
mongosh --eval "use testdb; db.dropDatabase()"

# Restore from backup
mongorestore --uri="mongodb://localhost:27017" \
  --dir=backup/full-backup-20250115-140530

# Verify restore
mongosh --eval "
  use testdb
  print('Users:', db.users.countDocuments())
  print('Orders:', db.orders.countDocuments())
  print('Products:', db.products.countDocuments())
"
```

### 3.2 Restore Specific Database

```bash
# Restore specific database
mongorestore --uri="mongodb://localhost:27017" \
  --db=testdb \
  --dir=backup/testdb-backup-20250115-140530/testdb

# Verify
mongosh --eval "use testdb; db.getCollectionNames()"
```

### 3.3 Restore Specific Collection

```bash
# Restore specific collection
mongorestore --uri="mongodb://localhost:27017" \
  --db=testdb \
  --collection=users \
  backup/users-backup-20250115-140530/testdb/users.bson

# Verify
mongosh --eval "use testdb; db.users.countDocuments()"
```

### 3.4 Restore with Drop

```bash
# Drop existing collections before restore
mongorestore --uri="mongodb://localhost:27017" \
  --db=testdb \
  --drop \
  --dir=backup/testdb-backup-20250115-140530/testdb
```

### 3.5 Restore to Different Database

```bash
# Restore to different database name
mongorestore --uri="mongodb://localhost:27017" \
  --db=testdb_restored \
  --dir=backup/testdb-backup-20250115-140530/testdb

# Verify
mongosh --eval "use testdb_restored; db.getCollectionNames()"
```

---

## 4. Automated Backup Script

### 4.1 Daily Backup Script

```bash
# Create backup script
cat > backup-daily.sh << 'EOF'
#!/bin/bash

# Configuration
MONGO_URI="mongodb://localhost:27017"
BACKUP_DIR="/backup/daily"
RETENTION_DAYS=7
LOG_FILE="/var/log/mongodb-backup.log"

# Create backup directory
mkdir -p $BACKUP_DIR

# Timestamp
TIMESTAMP=$(date +%Y%m%d-%H%M%S)
BACKUP_PATH="$BACKUP_DIR/backup-$TIMESTAMP"

# Log function
log() {
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" | tee -a $LOG_FILE
}

# Start backup
log "Starting backup to $BACKUP_PATH"

# Perform backup
mongodump --uri="$MONGO_URI" \
  --gzip \
  --out="$BACKUP_PATH" \
  2>&1 | tee -a $LOG_FILE

# Check if backup succeeded
if [ $? -eq 0 ]; then
  log "Backup completed successfully"
  
  # Calculate backup size
  BACKUP_SIZE=$(du -sh $BACKUP_PATH | cut -f1)
  log "Backup size: $BACKUP_SIZE"
  
  # Delete old backups
  log "Cleaning up backups older than $RETENTION_DAYS days"
  find $BACKUP_DIR -type d -name "backup-*" -mtime +$RETENTION_DAYS -exec rm -rf {} \;
  
  log "Backup process completed"
else
  log "ERROR: Backup failed"
  exit 1
fi
EOF

# Make executable
chmod +x backup-daily.sh

# Test run
./backup-daily.sh
```

### 4.2 Schedule with Cron

```bash
# Edit crontab
crontab -e

# Add daily backup at 2 AM
0 2 * * * /path/to/backup-daily.sh

# Add hourly backup
0 * * * * /path/to/backup-hourly.sh

# View scheduled jobs
crontab -l
```

### 4.3 Backup with Notification

```bash
# Create backup script with email notification
cat > backup-with-notification.sh << 'EOF'
#!/bin/bash

MONGO_URI="mongodb://localhost:27017"
BACKUP_DIR="/backup/daily"
TIMESTAMP=$(date +%Y%m%d-%H%M%S)
BACKUP_PATH="$BACKUP_DIR/backup-$TIMESTAMP"
EMAIL="admin@example.com"

# Perform backup
mongodump --uri="$MONGO_URI" --gzip --out="$BACKUP_PATH"

if [ $? -eq 0 ]; then
  SUBJECT="MongoDB Backup Success - $TIMESTAMP"
  BODY="Backup completed successfully at $BACKUP_PATH"
  echo "$BODY" | mail -s "$SUBJECT" $EMAIL
else
  SUBJECT="MongoDB Backup FAILED - $TIMESTAMP"
  BODY="Backup failed. Please check logs."
  echo "$BODY" | mail -s "$SUBJECT" $EMAIL
  exit 1
fi
EOF

chmod +x backup-with-notification.sh
```

---

## 5. Point-in-Time Recovery

### 5.1 Setup Oplog Backup

```bash
# Start replica set (required for oplog)
mongod --replSet rs0 --dbpath data/rs0 --port 27017 --bind_ip localhost

# Initialize replica set
mongosh --port 27017 --eval "rs.initiate()"

# Wait for primary
sleep 5
```

### 5.2 Create Base Backup

```bash
# Create base backup at specific time
BACKUP_TIME=$(date +%Y%m%d-%H%M%S)
mongodump --uri="mongodb://localhost:27017" \
  --oplog \
  --gzip \
  --out=backup/base-$BACKUP_TIME

echo "Base backup created at: $BACKUP_TIME"
```

### 5.3 Continuous Oplog Backup

```bash
# Backup oplog continuously
cat > backup-oplog.sh << 'EOF'
#!/bin/bash

MONGO_URI="mongodb://localhost:27017"
OPLOG_DIR="/backup/oplog"
mkdir -p $OPLOG_DIR

while true; do
  TIMESTAMP=$(date +%Y%m%d-%H%M%S)
  
  mongodump --uri="$MONGO_URI" \
    --db=local \
    --collection=oplog.rs \
    --out="$OPLOG_DIR/oplog-$TIMESTAMP"
  
  sleep 300  # Every 5 minutes
done
EOF

chmod +x backup-oplog.sh

# Run in background
nohup ./backup-oplog.sh &
```

### 5.4 Restore to Point-in-Time

```bash
# Scenario: Restore to 14:30:00 on 2025-01-15

# 1. Restore base backup (e.g., from 14:00:00)
mongorestore --uri="mongodb://localhost:27018" \
  --oplogReplay \
  --drop \
  --dir=backup/base-20250115-140000

# 2. Replay oplog to specific timestamp
# Convert timestamp to seconds since epoch
TARGET_TIME=$(date -d "2025-01-15 14:30:00" +%s)

mongorestore --uri="mongodb://localhost:27018" \
  --oplogReplay \
  --oplogLimit="$TARGET_TIME:1" \
  --dir=backup/oplog/oplog-20250115-143000

# 3. Verify data at that point in time
mongosh --port 27018 --eval "
  use testdb
  db.orders.find().sort({orderDate: -1}).limit(5)
"
```

---

## 6. Backup for Replica Set

### 6.1 Setup Replica Set

```bash
# Start 3 nodes
mongod --replSet rs0 --dbpath data/rs0-1 --port 27017 --bind_ip localhost
mongod --replSet rs0 --dbpath data/rs0-2 --port 27018 --bind_ip localhost
mongod --replSet rs0 --dbpath data/rs0-3 --port 27019 --bind_ip localhost

# Initialize replica set
mongosh --port 27017 --eval '
  rs.initiate({
    _id: "rs0",
    members: [
      { _id: 0, host: "localhost:27017" },
      { _id: 1, host: "localhost:27018" },
      { _id: 2, host: "localhost:27019" }
    ]
  })
'
```

### 6.2 Backup from Secondary

```bash
# Wait for secondary to be ready
sleep 10

# Backup from secondary (recommended)
mongodump --uri="mongodb://localhost:27018/?readPreference=secondary" \
  --oplog \
  --gzip \
  --out=backup/replica-backup-$(date +%Y%m%d-%H%M%S)
```

### 6.3 Backup with Hidden Member

```javascript
// Add hidden member for backups
mongosh --port 27017

rs.add({
  _id: 3,
  host: "localhost:27020",
  priority: 0,
  hidden: true,
  votes: 0
})

// Verify
rs.status()
```

```bash
# Backup from hidden member
mongodump --uri="mongodb://localhost:27020" \
  --oplog \
  --gzip \
  --out=backup/hidden-backup-$(date +%Y%m%d-%H%M%S)
```

---

## 7. Filesystem Snapshot Backup

### 7.1 Using fsync and Lock

```bash
# Lock MongoDB for consistent snapshot
mongosh --eval "db.fsyncLock()"

# Create snapshot (example with cp)
cp -r data/db backup/snapshot-$(date +%Y%m%d-%H%M%S)

# Unlock MongoDB
mongosh --eval "db.fsyncUnlock()"

# Verify MongoDB is unlocked
mongosh --eval "db.currentOp()"
```

### 7.2 LVM Snapshot (Linux)

```bash
# Lock MongoDB
mongosh --eval "db.fsyncLock()"

# Create LVM snapshot
lvcreate --size 10G --snapshot --name mongodb-snap /dev/vg0/mongodb

# Unlock MongoDB immediately
mongosh --eval "db.fsyncUnlock()"

# Mount snapshot
mkdir /mnt/mongodb-snap
mount /dev/vg0/mongodb-snap /mnt/mongodb-snap

# Copy snapshot data
cp -r /mnt/mongodb-snap /backup/lvm-snapshot-$(date +%Y%m%d-%H%M%S)

# Cleanup
umount /mnt/mongodb-snap
lvremove -f /dev/vg0/mongodb-snap
```

---

## 8. Backup Verification

### 8.1 Test Restore

```bash
# Create test restore script
cat > test-restore.sh << 'EOF'
#!/bin/bash

BACKUP_DIR=$1
TEST_PORT=27099

if [ -z "$BACKUP_DIR" ]; then
  echo "Usage: $0 <backup_directory>"
  exit 1
fi

echo "Testing restore from: $BACKUP_DIR"

# Start test MongoDB instance
mkdir -p data/test-restore
mongod --dbpath data/test-restore --port $TEST_PORT --fork --logpath logs/test-restore.log

# Wait for MongoDB to start
sleep 3

# Restore backup
mongorestore --uri="mongodb://localhost:$TEST_PORT" \
  --drop \
  --dir="$BACKUP_DIR"

# Verify data
mongosh --port $TEST_PORT --eval "
  db.getMongo().getDBNames().forEach(function(dbName) {
    if (dbName !== 'admin' && dbName !== 'local' && dbName !== 'config') {
      print('Database:', dbName)
      db.getSiblingDB(dbName).getCollectionNames().forEach(function(collName) {
        var count = db.getSiblingDB(dbName)[collName].countDocuments()
        print('  Collection:', collName, '- Documents:', count)
      })
    }
  })
"

# Cleanup
mongosh --port $TEST_PORT --eval "db.adminCommand({ shutdown: 1 })"
rm -rf data/test-restore

echo "Test restore completed"
EOF

chmod +x test-restore.sh

# Test a backup
./test-restore.sh backup/full-backup-20250115-140530
```

### 8.2 Data Integrity Check

```bash
# Create integrity check script
cat > check-integrity.sh << 'EOF'
#!/bin/bash

MONGO_URI="mongodb://localhost:27017"

echo "Checking data integrity..."

mongosh "$MONGO_URI" --quiet --eval "
  const databases = db.adminCommand({ listDatabases: 1 }).databases
  
  databases.forEach(dbInfo => {
    if (['admin', 'local', 'config'].includes(dbInfo.name)) return
    
    const dbName = dbInfo.name
    const db = db.getSiblingDB(dbName)
    
    print('Database:', dbName)
    
    db.getCollectionNames().forEach(collName => {
      const coll = db[collName]
      
      // Count documents
      const count = coll.countDocuments()
      
      // Check for corruption
      const validate = db.runCommand({ validate: collName, full: true })
      
      if (validate.valid) {
        print('  ✅', collName, '- Documents:', count, '- Valid')
      } else {
        print('  ❌', collName, '- CORRUPTED')
        print('     Errors:', validate.errors)
      }
    })
  })
"
EOF

chmod +x check-integrity.sh
./check-integrity.sh
```

---

## 9. Backup Monitoring

### 9.1 Monitor Backup Status

```bash
# Create monitoring script
cat > monitor-backups.sh << 'EOF'
#!/bin/bash

BACKUP_DIR="/backup/daily"
MAX_AGE_HOURS=24

echo "=== MongoDB Backup Monitor ==="
echo

# Check if backup directory exists
if [ ! -d "$BACKUP_DIR" ]; then
  echo "❌ Backup directory not found: $BACKUP_DIR"
  exit 1
fi

# Find latest backup
LATEST_BACKUP=$(ls -td $BACKUP_DIR/backup-* 2>/dev/null | head -1)

if [ -z "$LATEST_BACKUP" ]; then
  echo "❌ No backups found"
  exit 1
fi

# Check backup age
BACKUP_TIME=$(stat -c %Y "$LATEST_BACKUP")
CURRENT_TIME=$(date +%s)
AGE_SECONDS=$((CURRENT_TIME - BACKUP_TIME))
AGE_HOURS=$((AGE_SECONDS / 3600))

echo "Latest backup: $LATEST_BACKUP"
echo "Backup age: $AGE_HOURS hours"

if [ $AGE_HOURS -gt $MAX_AGE_HOURS ]; then
  echo "❌ Backup is too old (> $MAX_AGE_HOURS hours)"
  exit 1
else
  echo "✅ Backup is recent"
fi

# Check backup size
BACKUP_SIZE=$(du -sh "$LATEST_BACKUP" | cut -f1)
echo "Backup size: $BACKUP_SIZE"

# List all backups
echo
echo "All backups:"
ls -lh $BACKUP_DIR | grep backup-

echo
echo "✅ Backup monitoring completed"
EOF

chmod +x monitor-backups.sh
./monitor-backups.sh
```

### 9.2 Backup Alert Script

```bash
# Create alert script
cat > backup-alert.sh << 'EOF'
#!/bin/bash

BACKUP_DIR="/backup/daily"
MAX_AGE_HOURS=24
ALERT_EMAIL="admin@example.com"

# Check latest backup
LATEST_BACKUP=$(ls -td $BACKUP_DIR/backup-* 2>/dev/null | head -1)

if [ -z "$LATEST_BACKUP" ]; then
  echo "No backups found" | mail -s "MongoDB Backup Alert: No Backups" $ALERT_EMAIL
  exit 1
fi

# Check age
BACKUP_TIME=$(stat -c %Y "$LATEST_BACKUP")
CURRENT_TIME=$(date +%s)
AGE_HOURS=$(( (CURRENT_TIME - BACKUP_TIME) / 3600 ))

if [ $AGE_HOURS -gt $MAX_AGE_HOURS ]; then
  echo "Latest backup is $AGE_HOURS hours old" | \
    mail -s "MongoDB Backup Alert: Backup Too Old" $ALERT_EMAIL
  exit 1
fi

echo "Backup is healthy"
EOF

chmod +x backup-alert.sh

# Schedule hourly check
# crontab -e
# 0 * * * * /path/to/backup-alert.sh
```

---

## 10. Disaster Recovery Drill

### 10.1 DR Scenario: Complete Data Loss

```bash
# Simulate disaster
echo "Simulating complete data loss..."
mongosh --eval "
  db.adminCommand({ listDatabases: 1 }).databases.forEach(dbInfo => {
    if (!['admin', 'local', 'config'].includes(dbInfo.name)) {
      db.getSiblingDB(dbInfo.name).dropDatabase()
    }
  })
"

# Verify data is gone
mongosh --eval "db.adminCommand({ listDatabases: 1 })"

# Restore from latest backup
echo "Starting disaster recovery..."
LATEST_BACKUP=$(ls -td backup/daily/backup-* | head -1)

mongorestore --uri="mongodb://localhost:27017" \
  --drop \
  --dir="$LATEST_BACKUP"

# Verify recovery
mongosh --eval "
  use testdb
  print('Users:', db.users.countDocuments())
  print('Orders:', db.orders.countDocuments())
  print('Products:', db.products.countDocuments())
"

echo "Disaster recovery completed"
```

---

## 📝 Tóm Tắt

### Backup Commands

```bash
# Full backup
mongodump --uri="mongodb://localhost:27017" --out=backup/full

# Compressed backup
mongodump --uri="mongodb://localhost:27017" --gzip --out=backup/compressed

# Specific database
mongodump --uri="mongodb://localhost:27017" --db=mydb --out=backup/mydb

# With oplog (PITR)
mongodump --uri="mongodb://localhost:27017" --oplog --out=backup/pitr
```

### Restore Commands

```bash
# Full restore
mongorestore --uri="mongodb://localhost:27017" --dir=backup/full

# With drop
mongorestore --uri="mongodb://localhost:27017" --drop --dir=backup/full

# Specific collection
mongorestore --uri="mongodb://localhost:27017" --db=mydb --collection=users backup/users.bson

# With oplog replay
mongorestore --uri="mongodb://localhost:27017" --oplogReplay --dir=backup/pitr
```

### Best Practices

```
✅ Automate backups with cron
✅ Backup from secondary in replica set
✅ Test restores regularly
✅ Monitor backup health
✅ Keep multiple backup copies
✅ Encrypt sensitive backups
✅ Document recovery procedures
```

---

**Next:** [03-exercises.md](./03-exercises.md) - Backup exercises

