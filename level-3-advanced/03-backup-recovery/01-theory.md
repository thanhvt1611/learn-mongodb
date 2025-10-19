# Module 3.3: Backup & Recovery - Theory

## 📚 Mục Tiêu Học Tập

Sau khi hoàn thành module này, bạn sẽ:
- ✅ Hiểu các backup strategies
- ✅ Implement backup procedures
- ✅ Perform point-in-time recovery
- ✅ Setup automated backups
- ✅ Test disaster recovery plans
- ✅ Monitor backup health

---

## 1. Backup Overview

### 1.1 Why Backup?

```
Reasons for Backup:
❌ Hardware failure
❌ Human error (accidental deletion)
❌ Data corruption
❌ Security breach
❌ Natural disasters
❌ Software bugs
```

### 1.2 Backup Requirements

```
RTO (Recovery Time Objective):
- Maximum acceptable downtime
- Example: 1 hour, 4 hours, 24 hours

RPO (Recovery Point Objective):
- Maximum acceptable data loss
- Example: 5 minutes, 1 hour, 1 day

Backup Frequency:
- Continuous (oplog tailing)
- Hourly
- Daily
- Weekly
```

---

## 2. Backup Methods

### 2.1 mongodump / mongorestore

**Logical backup** - Exports data as BSON/JSON.

```bash
# Backup entire database
mongodump --uri="mongodb://localhost:27017" --out=/backup/dump-2025-01-15

# Backup specific database
mongodump --uri="mongodb://localhost:27017" --db=myapp --out=/backup/myapp

# Backup specific collection
mongodump --uri="mongodb://localhost:27017" --db=myapp --collection=users --out=/backup/users

# Compressed backup
mongodump --uri="mongodb://localhost:27017" --gzip --out=/backup/compressed

# With authentication
mongodump --uri="mongodb://admin:password@localhost:27017/?authSource=admin" --out=/backup/secure
```

**Ưu điểm:**
- ✅ Simple to use
- ✅ Cross-platform
- ✅ Human-readable (BSON)
- ✅ Selective backup (database/collection)

**Nhược điểm:**
- ❌ Slower for large datasets
- ❌ Not point-in-time consistent
- ❌ Requires more storage (uncompressed)

### 2.2 Filesystem Snapshots

**Physical backup** - Copies data files directly.

```bash
# Stop MongoDB or use fsync + lock
mongosh --eval "db.fsyncLock()"

# Create snapshot (LVM example)
lvcreate --size 10G --snapshot --name mongodb-snap /dev/vg0/mongodb

# Unlock MongoDB
mongosh --eval "db.fsyncUnlock()"

# Mount snapshot
mkdir /mnt/mongodb-snap
mount /dev/vg0/mongodb-snap /mnt/mongodb-snap

# Copy files
cp -r /mnt/mongodb-snap /backup/snapshot-2025-01-15

# Cleanup
umount /mnt/mongodb-snap
lvremove /dev/vg0/mongodb-snap
```

**Ưu điểm:**
- ✅ Fast backup and restore
- ✅ Point-in-time consistent
- ✅ Minimal impact on performance

**Nhược điểm:**
- ❌ Requires filesystem support (LVM, ZFS, EBS)
- ❌ Platform-specific
- ❌ All-or-nothing (cannot select specific collections)

### 2.3 Cloud Provider Snapshots

**AWS EBS Snapshots:**

```bash
# Create snapshot
aws ec2 create-snapshot \
  --volume-id vol-1234567890abcdef0 \
  --description "MongoDB backup 2025-01-15"

# List snapshots
aws ec2 describe-snapshots --owner-ids self

# Restore from snapshot
aws ec2 create-volume \
  --snapshot-id snap-1234567890abcdef0 \
  --availability-zone us-east-1a
```

**Ưu điểm:**
- ✅ Automated and managed
- ✅ Incremental backups
- ✅ Fast recovery
- ✅ Geo-redundant

### 2.4 MongoDB Atlas Backups

**Continuous Cloud Backups:**

```
Features:
✅ Continuous backup (oplog)
✅ Point-in-time recovery
✅ Automated scheduling
✅ Geo-redundant storage
✅ One-click restore
✅ Queryable backups
```

### 2.5 Replica Set Oplog Backup

**Continuous backup** using oplog tailing.

```javascript
// Backup oplog continuously
mongodump --uri="mongodb://localhost:27017" \
  --db=local \
  --collection=oplog.rs \
  --out=/backup/oplog

// Point-in-time restore
// 1. Restore base backup
// 2. Replay oplog to specific timestamp
```

**Ưu điểm:**
- ✅ Continuous backup
- ✅ Point-in-time recovery
- ✅ Minimal data loss (low RPO)

**Nhược điểm:**
- ❌ Complex to implement
- ❌ Requires replica set
- ❌ Storage overhead

---

## 3. Backup Strategies

### 3.1 Full Backup

```
Schedule: Daily at 2 AM
Method: mongodump or snapshot
Retention: 7 days

Pros:
✅ Simple to restore
✅ Complete data copy

Cons:
❌ Storage intensive
❌ Time consuming for large datasets
```

### 3.2 Incremental Backup

```
Schedule:
- Full backup: Sunday 2 AM
- Incremental: Daily 2 AM

Method: Oplog tailing + periodic full backup

Pros:
✅ Reduced storage
✅ Faster backups

Cons:
❌ Complex restore (need full + all incrementals)
❌ Longer recovery time
```

### 3.3 Continuous Backup

```
Method: Oplog tailing + periodic snapshots

Schedule:
- Snapshot: Every 6 hours
- Oplog: Continuous

Pros:
✅ Low RPO (minutes)
✅ Point-in-time recovery

Cons:
❌ Complex setup
❌ Higher storage costs
```

### 3.4 Hybrid Strategy (Recommended)

```
Tier 1 - Hot Backups (Recent):
- Continuous oplog backup
- Hourly snapshots
- Retention: 7 days
- Storage: Fast SSD

Tier 2 - Warm Backups (Medium-term):
- Daily full backups
- Retention: 30 days
- Storage: Standard disk

Tier 3 - Cold Backups (Long-term):
- Weekly full backups
- Retention: 1 year
- Storage: Archive (S3 Glacier, Azure Archive)
```

---

## 4. Backup Best Practices

### 4.1 Backup Checklist

```
✅ Automated backups scheduled
✅ Multiple backup copies (3-2-1 rule)
✅ Offsite/cloud backup
✅ Encrypted backups
✅ Regular restore testing
✅ Monitoring and alerting
✅ Documented procedures
✅ Backup retention policy
```

### 4.2 3-2-1 Backup Rule

```
3 - Three copies of data
    - Production database
    - Local backup
    - Remote backup

2 - Two different media types
    - Disk
    - Cloud storage

1 - One offsite backup
    - Different datacenter
    - Cloud region
```

### 4.3 Backup Security

```javascript
// Encrypt backups
mongodump --uri="mongodb://localhost:27017" \
  --out=/backup/encrypted \
  --gzip

// Then encrypt with GPG
tar -czf backup.tar.gz /backup/encrypted
gpg --encrypt --recipient admin@example.com backup.tar.gz

// Decrypt
gpg --decrypt backup.tar.gz.gpg > backup.tar.gz
tar -xzf backup.tar.gz
```

### 4.4 Backup Validation

```bash
# Test restore regularly
mongorestore --uri="mongodb://localhost:27018" \
  --dir=/backup/test-restore \
  --drop

# Verify data integrity
mongosh --port 27018 --eval "
  db.users.countDocuments()
  db.orders.countDocuments()
"

# Compare with production
diff <(mongosh --port 27017 --quiet --eval "db.users.countDocuments()") \
     <(mongosh --port 27018 --quiet --eval "db.users.countDocuments()")
```

---

## 5. Recovery Procedures

### 5.1 Full Database Restore

```bash
# Stop application
systemctl stop myapp

# Restore database
mongorestore --uri="mongodb://localhost:27017" \
  --dir=/backup/dump-2025-01-15 \
  --drop

# Verify restore
mongosh --eval "
  db.users.countDocuments()
  db.orders.countDocuments()
"

# Start application
systemctl start myapp
```

### 5.2 Selective Restore

```bash
# Restore specific database
mongorestore --uri="mongodb://localhost:27017" \
  --db=myapp \
  --dir=/backup/dump-2025-01-15/myapp

# Restore specific collection
mongorestore --uri="mongodb://localhost:27017" \
  --db=myapp \
  --collection=users \
  /backup/dump-2025-01-15/myapp/users.bson
```

### 5.3 Point-in-Time Recovery

```bash
# 1. Restore base backup (e.g., midnight backup)
mongorestore --uri="mongodb://localhost:27017" \
  --dir=/backup/base-2025-01-15 \
  --drop

# 2. Replay oplog to specific timestamp
mongorestore --uri="mongodb://localhost:27017" \
  --oplogReplay \
  --oplogLimit="1736928000:1" \
  --dir=/backup/oplog
```

### 5.4 Disaster Recovery

```
Scenario: Complete datacenter failure

Steps:
1. Activate DR site
2. Restore latest backup to DR MongoDB
3. Update application connection strings
4. Verify data integrity
5. Resume operations
6. Communicate with stakeholders

RTO Target: 4 hours
RPO Target: 1 hour
```

---

## 6. Backup for Different Deployments

### 6.1 Standalone

```bash
# Simple mongodump
mongodump --uri="mongodb://localhost:27017" --out=/backup/standalone

# Or filesystem snapshot
mongosh --eval "db.fsyncLock()"
cp -r /data/db /backup/snapshot
mongosh --eval "db.fsyncUnlock()"
```

### 6.2 Replica Set

```bash
# Backup from secondary (recommended)
mongodump --uri="mongodb://secondary:27017/?readPreference=secondary" \
  --out=/backup/replica

# Or use hidden member for backups
# Config: { priority: 0, hidden: true, votes: 0 }
```

**Best Practices:**
- ✅ Backup from secondary to avoid impacting primary
- ✅ Use hidden member dedicated for backups
- ✅ Ensure oplog is large enough

### 6.3 Sharded Cluster

```bash
# Stop balancer
mongosh --eval "sh.stopBalancer()"

# Backup config servers
mongodump --uri="mongodb://config1:27019" --out=/backup/config

# Backup each shard
mongodump --uri="mongodb://shard1:27018" --out=/backup/shard1
mongodump --uri="mongodb://shard2:27020" --out=/backup/shard2

# Start balancer
mongosh --eval "sh.startBalancer()"
```

**Challenges:**
- ❌ Consistent backup across shards
- ❌ Balancer must be stopped
- ❌ Complex restore procedure

**Solution:** Use MongoDB Ops Manager or Atlas for automated sharded backups.

---

## 7. Backup Monitoring

### 7.1 Backup Health Checks

```javascript
// backup-monitor.js

function checkBackupHealth() {
  const fs = require('fs')
  const path = require('path')
  
  const backupDir = '/backup'
  const maxAge = 24 * 60 * 60 * 1000 // 24 hours
  
  // Check if backup exists
  if (!fs.existsSync(backupDir)) {
    console.error('❌ Backup directory not found')
    return false
  }
  
  // Get latest backup
  const backups = fs.readdirSync(backupDir)
    .filter(f => f.startsWith('dump-'))
    .map(f => ({
      name: f,
      path: path.join(backupDir, f),
      mtime: fs.statSync(path.join(backupDir, f)).mtime
    }))
    .sort((a, b) => b.mtime - a.mtime)
  
  if (backups.length === 0) {
    console.error('❌ No backups found')
    return false
  }
  
  const latest = backups[0]
  const age = Date.now() - latest.mtime.getTime()
  
  if (age > maxAge) {
    console.error(`❌ Latest backup is too old: ${Math.floor(age / 3600000)} hours`)
    return false
  }
  
  console.log(`✅ Latest backup: ${latest.name}`)
  console.log(`   Age: ${Math.floor(age / 3600000)} hours`)
  
  return true
}

checkBackupHealth()
```

### 7.2 Backup Alerts

```yaml
# Prometheus alert rules
groups:
  - name: mongodb_backup
    rules:
      - alert: BackupTooOld
        expr: time() - mongodb_last_backup_timestamp > 86400
        for: 1h
        labels:
          severity: critical
        annotations:
          summary: "MongoDB backup is too old"
          description: "Last backup was {{ $value }} seconds ago"
      
      - alert: BackupFailed
        expr: mongodb_backup_status != 0
        for: 5m
        labels:
          severity: critical
        annotations:
          summary: "MongoDB backup failed"
```

---

## 8. Backup Tools Comparison

| Tool | Type | Speed | PITR | Complexity | Cost |
|------|------|-------|------|------------|------|
| mongodump | Logical | Slow | No | Low | Free |
| Filesystem Snapshot | Physical | Fast | Yes | Medium | Free |
| Cloud Snapshots | Physical | Fast | Yes | Low | Paid |
| MongoDB Atlas | Continuous | Fast | Yes | Low | Paid |
| Ops Manager | Continuous | Fast | Yes | Medium | Paid |
| Percona Backup | Physical | Fast | Yes | Medium | Free |

---

## 9. Backup Retention Policy

### 9.1 Sample Policy

```
Hourly Backups:
- Retention: 24 hours
- Storage: Local SSD
- Method: Incremental

Daily Backups:
- Retention: 7 days
- Storage: Local disk
- Method: Full

Weekly Backups:
- Retention: 4 weeks
- Storage: Cloud (S3)
- Method: Full

Monthly Backups:
- Retention: 12 months
- Storage: Archive (Glacier)
- Method: Full

Yearly Backups:
- Retention: 7 years (compliance)
- Storage: Cold archive
- Method: Full
```

### 9.2 Retention Script

```bash
#!/bin/bash
# cleanup-old-backups.sh

BACKUP_DIR="/backup"
DAILY_RETENTION=7
WEEKLY_RETENTION=28
MONTHLY_RETENTION=365

# Delete daily backups older than 7 days
find $BACKUP_DIR/daily -type d -mtime +$DAILY_RETENTION -exec rm -rf {} \;

# Delete weekly backups older than 28 days
find $BACKUP_DIR/weekly -type d -mtime +$WEEKLY_RETENTION -exec rm -rf {} \;

# Delete monthly backups older than 365 days
find $BACKUP_DIR/monthly -type d -mtime +$MONTHLY_RETENTION -exec rm -rf {} \;

echo "Backup cleanup completed at $(date)"
```

---

## 10. Disaster Recovery Planning

### 10.1 DR Checklist

```
✅ Documented recovery procedures
✅ DR site configured and tested
✅ Automated failover process
✅ Regular DR drills (quarterly)
✅ Communication plan
✅ Escalation procedures
✅ Recovery time objectives defined
✅ Recovery point objectives defined
```

### 10.2 DR Testing

```
Test Schedule: Quarterly

Test Scenarios:
1. Single server failure
2. Datacenter failure
3. Data corruption
4. Accidental deletion
5. Ransomware attack

Success Criteria:
- RTO met (< 4 hours)
- RPO met (< 1 hour)
- Data integrity verified
- Application functional
```

---

## 📝 Tóm Tắt

### Backup Methods

1. **mongodump**: Logical, simple, slow
2. **Filesystem Snapshot**: Physical, fast, requires support
3. **Cloud Snapshots**: Managed, automated, paid
4. **Continuous Backup**: Oplog tailing, low RPO, complex

### Best Practices

```
✅ 3-2-1 backup rule
✅ Automated backups
✅ Regular testing
✅ Encrypted backups
✅ Offsite storage
✅ Monitoring and alerts
✅ Documented procedures
```

### Key Metrics

```
RTO (Recovery Time Objective): How fast can you recover?
RPO (Recovery Point Objective): How much data can you lose?
```

---

## 🎯 Câu Hỏi Ôn Tập

1. Sự khác biệt giữa logical và physical backup?
2. Khi nào nên sử dụng mongodump vs filesystem snapshot?
3. 3-2-1 backup rule là gì?
4. Point-in-time recovery hoạt động như thế nào?
5. Tại sao nên backup từ secondary trong replica set?

---

**Next:** [02-practice.md](./02-practice.md) - Backup and restore procedures

