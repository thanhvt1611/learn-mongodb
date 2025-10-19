#!/bin/bash

# MongoDB Backup Script for Production E-Commerce System
# This script creates full backups of the MongoDB database

set -e

# Configuration
BACKUP_DIR="${BACKUP_DIR:-./backups}"
MONGODB_URI="${MONGOS_URI:-mongodb://localhost:27017}"
DATABASE_NAME="${DATABASE_NAME:-ecommerce}"
RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-30}"
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_PATH="$BACKUP_DIR/$DATE"

# AWS S3 Configuration (optional)
S3_BUCKET="${AWS_S3_BUCKET:-}"
S3_ENABLED="${S3_BACKUP_ENABLED:-false}"

# Logging
LOG_FILE="$BACKUP_DIR/backup.log"

log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" | tee -a "$LOG_FILE"
}

# Create backup directory
mkdir -p "$BACKUP_DIR"

log "=========================================="
log "MongoDB Backup Started"
log "=========================================="
log "Database: $DATABASE_NAME"
log "Backup Path: $BACKUP_PATH"

# Check if mongodump is available
if ! command -v mongodump &> /dev/null; then
    log "ERROR: mongodump not found. Please install MongoDB Database Tools."
    exit 1
fi

# Create backup
log "Creating backup..."
if mongodump --uri="$MONGODB_URI" --db="$DATABASE_NAME" --out="$BACKUP_PATH" --gzip; then
    log "✅ Backup created successfully"
else
    log "❌ Backup failed"
    exit 1
fi

# Get backup size
BACKUP_SIZE=$(du -sh "$BACKUP_PATH" | cut -f1)
log "Backup size: $BACKUP_SIZE"

# Compress backup
log "Compressing backup..."
cd "$BACKUP_DIR"
if tar -czf "${DATE}.tar.gz" "$DATE"; then
    log "✅ Backup compressed successfully"
    rm -rf "$DATE"
else
    log "❌ Compression failed"
    exit 1
fi

COMPRESSED_SIZE=$(du -sh "${DATE}.tar.gz" | cut -f1)
log "Compressed size: $COMPRESSED_SIZE"

# Upload to S3 (if enabled)
if [ "$S3_ENABLED" = "true" ] && [ -n "$S3_BUCKET" ]; then
    log "Uploading to S3..."
    
    if command -v aws &> /dev/null; then
        if aws s3 cp "${DATE}.tar.gz" "s3://$S3_BUCKET/mongodb-backups/${DATE}.tar.gz"; then
            log "✅ Backup uploaded to S3"
        else
            log "⚠️  S3 upload failed"
        fi
    else
        log "⚠️  AWS CLI not found. Skipping S3 upload."
    fi
fi

# Verify backup
log "Verifying backup..."
if tar -tzf "${DATE}.tar.gz" > /dev/null 2>&1; then
    log "✅ Backup verification successful"
else
    log "❌ Backup verification failed"
    exit 1
fi

# Clean old backups
log "Cleaning old backups (older than $RETENTION_DAYS days)..."
find "$BACKUP_DIR" -name "*.tar.gz" -type f -mtime +$RETENTION_DAYS -delete
DELETED_COUNT=$(find "$BACKUP_DIR" -name "*.tar.gz" -type f -mtime +$RETENTION_DAYS | wc -l)
log "Deleted $DELETED_COUNT old backup(s)"

# List current backups
BACKUP_COUNT=$(find "$BACKUP_DIR" -name "*.tar.gz" -type f | wc -l)
log "Current backups: $BACKUP_COUNT"

log "=========================================="
log "MongoDB Backup Completed Successfully"
log "=========================================="
log "Backup file: ${DATE}.tar.gz"
log "Location: $BACKUP_DIR"

# Send notification (optional)
if command -v mail &> /dev/null && [ -n "$BACKUP_EMAIL" ]; then
    echo "MongoDB backup completed successfully at $(date)" | mail -s "MongoDB Backup Success" "$BACKUP_EMAIL"
fi

exit 0

