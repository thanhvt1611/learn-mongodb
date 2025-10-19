#!/bin/bash

# MongoDB Sharded Cluster Setup Script
# This script sets up a 2-shard cluster with replica sets

set -e

echo "=========================================="
echo "MongoDB Sharded Cluster Setup"
echo "=========================================="
echo

# Configuration
BASE_DIR="/data/sharded-cluster"
LOG_DIR="/var/log/mongodb"
CONFIG_DIR="/etc/mongodb"

# Create directories
echo "Step 1: Creating directories..."
mkdir -p ${BASE_DIR}/{config1,config2,config3}
mkdir -p ${BASE_DIR}/shard1/{rs1,rs2,rs3}
mkdir -p ${BASE_DIR}/shard2/{rs1,rs2,rs3}
mkdir -p ${LOG_DIR}
mkdir -p ${CONFIG_DIR}

# Create keyfile for authentication
echo "Step 2: Creating keyfile..."
openssl rand -base64 756 > ${CONFIG_DIR}/keyfile
chmod 400 ${CONFIG_DIR}/keyfile

echo "✅ Directories and keyfile created"
echo

# Start Config Servers
echo "Step 3: Starting Config Servers..."

mongod --configsvr --replSet configRS --port 27024 \
  --dbpath ${BASE_DIR}/config1 \
  --logpath ${LOG_DIR}/config1.log \
  --fork

mongod --configsvr --replSet configRS --port 27025 \
  --dbpath ${BASE_DIR}/config2 \
  --logpath ${LOG_DIR}/config2.log \
  --fork

mongod --configsvr --replSet configRS --port 27026 \
  --dbpath ${BASE_DIR}/config3 \
  --logpath ${LOG_DIR}/config3.log \
  --fork

sleep 5

# Initialize Config Server Replica Set
echo "Step 4: Initializing Config Server Replica Set..."
mongosh --port 27024 --eval '
rs.initiate({
  _id: "configRS",
  configsvr: true,
  members: [
    { _id: 0, host: "localhost:27024" },
    { _id: 1, host: "localhost:27025" },
    { _id: 2, host: "localhost:27026" }
  ]
})
'

sleep 10

echo "✅ Config servers initialized"
echo

# Start Shard 1 Replica Set
echo "Step 5: Starting Shard 1..."

mongod --shardsvr --replSet shard1RS --port 27018 \
  --dbpath ${BASE_DIR}/shard1/rs1 \
  --logpath ${LOG_DIR}/shard1-rs1.log \
  --fork

mongod --shardsvr --replSet shard1RS --port 27019 \
  --dbpath ${BASE_DIR}/shard1/rs2 \
  --logpath ${LOG_DIR}/shard1-rs2.log \
  --fork

mongod --shardsvr --replSet shard1RS --port 27020 \
  --dbpath ${BASE_DIR}/shard1/rs3 \
  --logpath ${LOG_DIR}/shard1-rs3.log \
  --fork

sleep 5

# Initialize Shard 1 Replica Set
echo "Step 6: Initializing Shard 1 Replica Set..."
mongosh --port 27018 --eval '
rs.initiate({
  _id: "shard1RS",
  members: [
    { _id: 0, host: "localhost:27018" },
    { _id: 1, host: "localhost:27019" },
    { _id: 2, host: "localhost:27020" }
  ]
})
'

sleep 10

echo "✅ Shard 1 initialized"
echo

# Start Shard 2 Replica Set
echo "Step 7: Starting Shard 2..."

mongod --shardsvr --replSet shard2RS --port 27021 \
  --dbpath ${BASE_DIR}/shard2/rs1 \
  --logpath ${LOG_DIR}/shard2-rs1.log \
  --fork

mongod --shardsvr --replSet shard2RS --port 27022 \
  --dbpath ${BASE_DIR}/shard2/rs2 \
  --logpath ${LOG_DIR}/shard2-rs2.log \
  --fork

mongod --shardsvr --replSet shard2RS --port 27023 \
  --dbpath ${BASE_DIR}/shard2/rs3 \
  --logpath ${LOG_DIR}/shard2-rs3.log \
  --fork

sleep 5

# Initialize Shard 2 Replica Set
echo "Step 8: Initializing Shard 2 Replica Set..."
mongosh --port 27021 --eval '
rs.initiate({
  _id: "shard2RS",
  members: [
    { _id: 0, host: "localhost:27021" },
    { _id: 1, host: "localhost:27022" },
    { _id: 2, host: "localhost:27023" }
  ]
})
'

sleep 10

echo "✅ Shard 2 initialized"
echo

# Start mongos
echo "Step 9: Starting mongos..."

mongos --configdb configRS/localhost:27024,localhost:27025,localhost:27026 \
  --port 27017 \
  --logpath ${LOG_DIR}/mongos.log \
  --fork

sleep 5

echo "✅ mongos started"
echo

# Add shards to cluster
echo "Step 10: Adding shards to cluster..."

mongosh --port 27017 --eval '
sh.addShard("shard1RS/localhost:27018,localhost:27019,localhost:27020")
sh.addShard("shard2RS/localhost:27021,localhost:27022,localhost:27023")
'

sleep 5

# Verify cluster status
echo "Step 11: Verifying cluster status..."
mongosh --port 27017 --eval 'sh.status()'

echo
echo "=========================================="
echo "✅ Sharded Cluster Setup Complete!"
echo "=========================================="
echo
echo "Cluster Configuration:"
echo "  mongos:         localhost:27017"
echo "  Config Servers: localhost:27024-27026"
echo "  Shard 1:        localhost:27018-27020"
echo "  Shard 2:        localhost:27021-27023"
echo
echo "Next steps:"
echo "  1. Run: node scripts/init-database.js"
echo "  2. Run: npm start"
echo

