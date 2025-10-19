#!/bin/bash

# Production-Ready MongoDB Sharded Cluster Setup Script
# This script sets up a complete sharded cluster with:
# - 3 Config Servers (replica set)
# - 3 Shards (each with 3 replica nodes)
# - 2 mongos Routers

set -e

echo "=========================================="
echo "MongoDB Sharded Cluster Setup"
echo "=========================================="

# Configuration
DATA_DIR="./mongodb-data"
LOG_DIR="./mongodb-logs"
KEYFILE="$DATA_DIR/mongodb-keyfile"

# Create directories
mkdir -p $DATA_DIR/{config1,config2,config3}
mkdir -p $DATA_DIR/shard1/{node1,node2,node3}
mkdir -p $DATA_DIR/shard2/{node1,node2,node3}
mkdir -p $DATA_DIR/shard3/{node1,node2,node3}
mkdir -p $LOG_DIR

echo "✅ Directories created"

# Generate keyfile for authentication
if [ ! -f "$KEYFILE" ]; then
    openssl rand -base64 756 > $KEYFILE
    chmod 400 $KEYFILE
    echo "✅ Keyfile generated"
fi

# Start Config Servers
echo ""
echo "Starting Config Servers..."
mongod --configsvr --replSet configReplSet --port 27019 --dbpath $DATA_DIR/config1 --logpath $LOG_DIR/config1.log --fork --bind_ip_all
mongod --configsvr --replSet configReplSet --port 27020 --dbpath $DATA_DIR/config2 --logpath $LOG_DIR/config2.log --fork --bind_ip_all
mongod --configsvr --replSet configReplSet --port 27021 --dbpath $DATA_DIR/config3 --logpath $LOG_DIR/config3.log --fork --bind_ip_all

sleep 5
echo "✅ Config servers started"

# Initialize Config Server Replica Set
echo ""
echo "Initializing Config Server Replica Set..."
mongosh --port 27019 --eval '
rs.initiate({
  _id: "configReplSet",
  configsvr: true,
  members: [
    { _id: 0, host: "localhost:27019" },
    { _id: 1, host: "localhost:27020" },
    { _id: 2, host: "localhost:27021" }
  ]
})
'

sleep 10
echo "✅ Config server replica set initialized"

# Start Shard 1
echo ""
echo "Starting Shard 1..."
mongod --shardsvr --replSet shard1 --port 27022 --dbpath $DATA_DIR/shard1/node1 --logpath $LOG_DIR/shard1-node1.log --fork --bind_ip_all
mongod --shardsvr --replSet shard1 --port 27023 --dbpath $DATA_DIR/shard1/node2 --logpath $LOG_DIR/shard1-node2.log --fork --bind_ip_all
mongod --shardsvr --replSet shard1 --port 27024 --dbpath $DATA_DIR/shard1/node3 --logpath $LOG_DIR/shard1-node3.log --fork --bind_ip_all

sleep 5

# Initialize Shard 1 Replica Set
mongosh --port 27022 --eval '
rs.initiate({
  _id: "shard1",
  members: [
    { _id: 0, host: "localhost:27022" },
    { _id: 1, host: "localhost:27023" },
    { _id: 2, host: "localhost:27024" }
  ]
})
'

sleep 10
echo "✅ Shard 1 initialized"

# Start Shard 2
echo ""
echo "Starting Shard 2..."
mongod --shardsvr --replSet shard2 --port 27025 --dbpath $DATA_DIR/shard2/node1 --logpath $LOG_DIR/shard2-node1.log --fork --bind_ip_all
mongod --shardsvr --replSet shard2 --port 27026 --dbpath $DATA_DIR/shard2/node2 --logpath $LOG_DIR/shard2-node2.log --fork --bind_ip_all
mongod --shardsvr --replSet shard2 --port 27027 --dbpath $DATA_DIR/shard2/node3 --logpath $LOG_DIR/shard2-node3.log --fork --bind_ip_all

sleep 5

# Initialize Shard 2 Replica Set
mongosh --port 27025 --eval '
rs.initiate({
  _id: "shard2",
  members: [
    { _id: 0, host: "localhost:27025" },
    { _id: 1, host: "localhost:27026" },
    { _id: 2, host: "localhost:27027" }
  ]
})
'

sleep 10
echo "✅ Shard 2 initialized"

# Start Shard 3
echo ""
echo "Starting Shard 3..."
mongod --shardsvr --replSet shard3 --port 27028 --dbpath $DATA_DIR/shard3/node1 --logpath $LOG_DIR/shard3-node1.log --fork --bind_ip_all
mongod --shardsvr --replSet shard3 --port 27029 --dbpath $DATA_DIR/shard3/node2 --logpath $LOG_DIR/shard3-node2.log --fork --bind_ip_all
mongod --shardsvr --replSet shard3 --port 27030 --dbpath $DATA_DIR/shard3/node3 --logpath $LOG_DIR/shard3-node3.log --fork --bind_ip_all

sleep 5

# Initialize Shard 3 Replica Set
mongosh --port 27028 --eval '
rs.initiate({
  _id: "shard3",
  members: [
    { _id: 0, host: "localhost:27028" },
    { _id: 1, host: "localhost:27029" },
    { _id: 2, host: "localhost:27030" }
  ]
})
'

sleep 10
echo "✅ Shard 3 initialized"

# Start mongos Routers
echo ""
echo "Starting mongos Routers..."
mongos --configdb configReplSet/localhost:27019,localhost:27020,localhost:27021 --port 27017 --logpath $LOG_DIR/mongos1.log --fork --bind_ip_all
mongos --configdb configReplSet/localhost:27019,localhost:27020,localhost:27021 --port 27018 --logpath $LOG_DIR/mongos2.log --fork --bind_ip_all

sleep 5
echo "✅ mongos routers started"

# Add Shards to Cluster
echo ""
echo "Adding shards to cluster..."
mongosh --port 27017 --eval '
sh.addShard("shard1/localhost:27022,localhost:27023,localhost:27024")
sh.addShard("shard2/localhost:27025,localhost:27026,localhost:27027")
sh.addShard("shard3/localhost:27028,localhost:27029,localhost:27030")
'

sleep 5
echo "✅ Shards added to cluster"

# Verify cluster status
echo ""
echo "Verifying cluster status..."
mongosh --port 27017 --eval 'sh.status()'

echo ""
echo "=========================================="
echo "✅ Sharded Cluster Setup Complete!"
echo "=========================================="
echo ""
echo "Connection strings:"
echo "  mongos 1: mongodb://localhost:27017"
echo "  mongos 2: mongodb://localhost:27018"
echo ""
echo "Config Servers:"
echo "  - localhost:27019"
echo "  - localhost:27020"
echo "  - localhost:27021"
echo ""
echo "Shard 1:"
echo "  - localhost:27022 (Primary)"
echo "  - localhost:27023 (Secondary)"
echo "  - localhost:27024 (Secondary)"
echo ""
echo "Shard 2:"
echo "  - localhost:27025 (Primary)"
echo "  - localhost:27026 (Secondary)"
echo "  - localhost:27027 (Secondary)"
echo ""
echo "Shard 3:"
echo "  - localhost:27028 (Primary)"
echo "  - localhost:27029 (Secondary)"
echo "  - localhost:27030 (Secondary)"
echo ""
echo "Next steps:"
echo "  1. Run: node scripts/init-database.js"
echo "  2. Run: node scripts/seed-data.js"
echo "  3. Run: npm start"
echo ""

