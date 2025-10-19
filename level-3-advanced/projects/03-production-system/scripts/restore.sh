#!/bin/bash

# MongoDB Restore Script for Production E-Commerce System
# This script restores MongoDB database from backup

set -e

# Configuration
BACKUP_DIR="${BACKUP_DIR:-./backups}"
MONGODB_URI="${MONGOS_URI:-mongodb://localhost:27017}"
DATABASE_NAME="${DATABASE_NAME:-ecommerce}"

# Logging
LOG_FILE="$BACKUP_DIR/restore.log"

log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" | tee -a "$LOG_FILE"
}

# Check if mongorestore is available
if ! command -v mongorestore &> /dev/null; then
    log "ERROR: mongorestore not found. Please install MongoDB Database Tools."
    exit 1
fi

# List available backups
list_backups() {
    log "Available backups:"
    find "$BACKUP_DIR" -name "*.tar.gz" -type f -printf "%f\n" | sort -r | nl
}

# Get backup file
if [ -z "$1" ]; then
    list_backups
    echo ""
    read -p "Enter backup number to restore (or filename): " BACKUP_INPUT
    
    if [[ "$BACKUP_INPUT" =~ ^[0-9]+$ ]]; then
        # User entered a number
        BACKUP_FILE=$(find "$BACKUP_DIR" -name "*.tar.gz" -type f -printf "%f\n" | sort -r | sed -n "${BACKUP_INPUT}p")
    else
        # User entered a filename
        BACKUP_FILE="$BACKUP_INPUT"
    fi
else
    BACKUP_FILE="$1"
fi

# Validate backup file
if [ ! -f "$BACKUP_DIR/$BACKUP_FILE" ]; then
    log "ERROR: Backup file not found: $BACKUP_FILE"
    exit 1
fi

log "=========================================="
log "MongoDB Restore Started"
log "=========================================="
log "Backup file: $BACKUP_FILE"
log "Database: $DATABASE_NAME"

# Confirm restore
echo ""
echo "⚠️  WARNING: This will replace the current database!"
echo "Database: $DATABASE_NAME"
echo "Backup: $BACKUP_FILE"
echo ""
read -p "Are you sure you want to continue? (yes/no): " CONFIRM

if [ "$CONFIRM" != "yes" ]; then
    log "Restore cancelled by user"
    exit 0
fi

# Create temporary directory
TEMP_DIR=$(mktemp -d)
log "Temporary directory: $TEMP_DIR"

# Extract backup
log "Extracting backup..."
if tar -xzf "$BACKUP_DIR/$BACKUP_FILE" -C "$TEMP_DIR"; then
    log "✅ Backup extracted successfully"
else
    log "❌ Extraction failed"
    rm -rf "$TEMP_DIR"
    exit 1
fi

# Find the backup directory
BACKUP_EXTRACT_DIR=$(find "$TEMP_DIR" -type d -name "$DATABASE_NAME" | head -n 1)
if [ -z "$BACKUP_EXTRACT_DIR" ]; then
    log "ERROR: Database directory not found in backup"
    rm -rf "$TEMP_DIR"
    exit 1
fi

# Create backup of current database (safety measure)
SAFETY_BACKUP="$BACKUP_DIR/pre-restore-$(date +%Y%m%d_%H%M%S)"
log "Creating safety backup of current database..."
if mongodump --uri="$MONGODB_URI" --db="$DATABASE_NAME" --out="$SAFETY_BACKUP" --gzip; then
    log "✅ Safety backup created: $SAFETY_BACKUP"
else
    log "⚠️  Safety backup failed, but continuing..."
fi

# Drop existing database
log "Dropping existing database..."
mongosh "$MONGODB_URI/$DATABASE_NAME" --eval "db.dropDatabase()" > /dev/null 2>&1
log "✅ Database dropped"

# Restore database
log "Restoring database..."
if mongorestore --uri="$MONGODB_URI" --db="$DATABASE_NAME" --gzip "$BACKUP_EXTRACT_DIR"; then
    log "✅ Database restored successfully"
else
    log "❌ Restore failed"
    log "You can restore from safety backup: $SAFETY_BACKUP"
    rm -rf "$TEMP_DIR"
    exit 1
fi

# Verify restore
log "Verifying restore..."
COLLECTION_COUNT=$(mongosh "$MONGODB_URI/$DATABASE_NAME" --quiet --eval "db.getCollectionNames().length")
log "Collections restored: $COLLECTION_COUNT"

if [ "$COLLECTION_COUNT" -gt 0 ]; then
    log "✅ Restore verification successful"
else
    log "⚠️  Warning: No collections found after restore"
fi

# Cleanup
log "Cleaning up temporary files..."
rm -rf "$TEMP_DIR"
log "✅ Cleanup complete"

log "=========================================="
log "MongoDB Restore Completed Successfully"
log "=========================================="
log "Database: $DATABASE_NAME"
log "Collections: $COLLECTION_COUNT"
log "Safety backup: $SAFETY_BACKUP"

# Rebuild indexes (optional)
read -p "Do you want to rebuild indexes? (yes/no): " REBUILD_INDEXES
if [ "$REBUILD_INDEXES" = "yes" ]; then
    log "Rebuilding indexes..."
    node scripts/init-database.js
    log "✅ Indexes rebuilt"
fi

log "Restore complete!"

exit 0

