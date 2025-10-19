#!/bin/bash

# High-Traffic Platform - MongoDB Cluster Setup Script
# This script sets up a sharded MongoDB cluster with replica sets

echo "=========================================="
echo "MongoDB Sharded Cluster Setup"
echo "=========================================="

# Configuration
DATA_DIR="./data"
LOG_DIR="./logs"
KEYFILE="$DATA_DIR/keyfile"

# Create directories
echo ""
echo "Creating directories..."
mkdir -p $DATA_DIR/configsvr/{1,2,3}
mkdir -p $DATA_DIR/shard1/{1,2,3}
mkdir -p $DATA_DIR/shard2/{1,2,3}
mkdir -p $LOG_DIR

# Generate keyfile for authentication
echo ""
echo "Generating keyfile..."
openssl rand -base64 756 > $KEYFILE
chmod 400 $KEYFILE

echo "✅ Directories and keyfile created"

# Start Config Servers
echo ""
echo "=========================================="
echo "Starting Config Servers..."
echo "=========================================="

mongod --configsvr --replSet configReplSet --port 27024 --dbpath $DATA_DIR/configsvr/1 --logpath $LOG_DIR/configsvr1.log --fork --keyFile $KEYFILE
mongod --configsvr --replSet configReplSet --port 27025 --dbpath $DATA_DIR/configsvr/2 --logpath $LOG_DIR/configsvr2.log --fork --keyFile $KEYFILE
mongod --configsvr --replSet configReplSet --port 27026 --dbpath $DATA_DIR/configsvr/3 --logpath $LOG_DIR/configsvr3.log --fork --keyFile $KEYFILE

sleep 5
echo "✅ Config servers started"

# Initialize Config Server Replica Set
echo ""
echo "Initializing config server replica set..."
mongosh --port 27024 --eval '
rs.initiate({
  _id: "configReplSet",
  configsvr: true,
  members: [
    { _id: 0, host: "localhost:27024" },
    { _id: 1, host: "localhost:27025" },
    { _id: 2, host: "localhost:27026" }
  ]
})
'

sleep 10
echo "✅ Config server replica set initialized"

# Start Shard 1
echo ""
echo "=========================================="
echo "Starting Shard 1..."
echo "=========================================="

mongod --shardsvr --replSet shard1ReplSet --port 27018 --dbpath $DATA_DIR/shard1/1 --logpath $LOG_DIR/shard1-1.log --fork --keyFile $KEYFILE
mongod --shardsvr --replSet shard1ReplSet --port 27019 --dbpath $DATA_DIR/shard1/2 --logpath $LOG_DIR/shard1-2.log --fork --keyFile $KEYFILE
mongod --shardsvr --replSet shard1ReplSet --port 27020 --dbpath $DATA_DIR/shard1/3 --logpath $LOG_DIR/shard1-3.log --fork --keyFile $KEYFILE

sleep 5
echo "✅ Shard 1 started"

# Initialize Shard 1 Replica Set
echo ""
echo "Initializing Shard 1 replica set..."
mongosh --port 27018 --eval '
rs.initiate({
  _id: "shard1ReplSet",
  members: [
    { _id: 0, host: "localhost:27018" },
    { _id: 1, host: "localhost:27019" },
    { _id: 2, host: "localhost:27020" }
  ]
})
'

sleep 10
echo "✅ Shard 1 replica set initialized"

# Start Shard 2
echo ""
echo "=========================================="
echo "Starting Shard 2..."
echo "=========================================="

mongod --shardsvr --replSet shard2ReplSet --port 27021 --dbpath $DATA_DIR/shard2/1 --logpath $LOG_DIR/shard2-1.log --fork --keyFile $KEYFILE
mongod --shardsvr --replSet shard2ReplSet --port 27022 --dbpath $DATA_DIR/shard2/2 --logpath $LOG_DIR/shard2-2.log --fork --keyFile $KEYFILE
mongod --shardsvr --replSet shard2ReplSet --port 27023 --dbpath $DATA_DIR/shard2/3 --logpath $LOG_DIR/shard2-3.log --fork --keyFile $KEYFILE

sleep 5
echo "✅ Shard 2 started"

# Initialize Shard 2 Replica Set
echo ""
echo "Initializing Shard 2 replica set..."
mongosh --port 27021 --eval '
rs.initiate({
  _id: "shard2ReplSet",
  members: [
    { _id: 0, host: "localhost:27021" },
    { _id: 1, host: "localhost:27022" },
    { _id: 2, host: "localhost:27023" }
  ]
})
'

sleep 10
echo "✅ Shard 2 replica set initialized"

# Start mongos
echo ""
echo "=========================================="
echo "Starting mongos router..."
echo "=========================================="

mongos --configdb configReplSet/localhost:27024,localhost:27025,localhost:27026 --port 27017 --logpath $LOG_DIR/mongos.log --fork --keyFile $KEYFILE

sleep 5
echo "✅ mongos router started"

# Add shards to cluster
echo ""
echo "Adding shards to cluster..."
mongosh --port 27017 --eval '
sh.addShard("shard1ReplSet/localhost:27018,localhost:27019,localhost:27020")
sh.addShard("shard2ReplSet/localhost:27021,localhost:27022,localhost:27023")
'

sleep 5
echo "✅ Shards added to cluster"

# Display cluster status
echo ""
echo "=========================================="
echo "Cluster Status"
echo "=========================================="
mongosh --port 27017 --eval 'sh.status()'

echo ""
echo "=========================================="
echo "✅ Cluster Setup Complete!"
echo "=========================================="
echo ""
echo "Connection strings:"
echo "  mongos: mongodb://localhost:27017"
echo ""
echo "Ports:"
echo "  mongos: 27017"
echo "  Config servers: 27024-27026"
echo "  Shard 1: 27018-27020"
echo "  Shard 2: 27021-27023"
echo ""
echo "Next steps:"
echo "  1. Run: node scripts/init-database.js"
echo "  2. Run: node scripts/seed-data.js"
echo "  3. Run: npm start"
echo ""

