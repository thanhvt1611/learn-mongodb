# Architecture Documentation - Production-Ready E-Commerce System

## 1. System Architecture Overview

### 1.1 High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         Internet/Users                           │
└────────────────────────────┬────────────────────────────────────┘
                             │
                    ┌────────▼────────┐
                    │   CloudFlare    │
                    │   CDN + DDoS    │
                    └────────┬────────┘
                             │
                    ┌────────▼────────┐
                    │    HAProxy      │
                    │ Load Balancer   │
                    └────────┬────────┘
                             │
        ┌────────────────────┼────────────────────┐
        │                    │                    │
┌───────▼────────┐  ┌───────▼────────┐  ┌───────▼────────┐
│  API Server 1  │  │  API Server 2  │  │  API Server 3  │
│  Node.js + PM2 │  │  Node.js + PM2 │  │  Node.js + PM2 │
└───────┬────────┘  └───────┬────────┘  └───────┬────────┘
        │                   │                   │
        └───────────────────┼───────────────────┘
                            │
        ┌───────────────────┼───────────────────┐
        │                   │                   │
   ┌────▼─────┐      ┌─────▼──────┐      ┌────▼─────┐
   │  Redis   │      │  mongos 1  │      │ mongos 2 │
   │ Cluster  │      │  Router    │      │  Router  │
   └──────────┘      └─────┬──────┘      └────┬─────┘
                           │                   │
                    ┌──────┴───────────────────┘
                    │
         ┌──────────▼──────────┐
         │  Config Servers     │
         │  (3 replicas)       │
         │  - config-1:27019   │
         │  - config-2:27019   │
         │  - config-3:27019   │
         └──────────┬──────────┘
                    │
         ┌──────────┴──────────┬──────────┬──────────┐
         │                     │          │          │
    ┌────▼─────┐         ┌────▼────┐  ┌──▼─────┐   │
    │ Shard 1  │         │ Shard 2 │  │Shard 3 │   │
    │ Primary  │         │ Primary │  │Primary │   │
    │Secondary │         │Secondary│  │Second. │   │
    │Secondary │         │Secondary│  │Second. │   │
    └──────────┘         └─────────┘  └────────┘   │
                                                    │
         ┌──────────────────────────────────────────┘
         │
    ┌────▼─────────┐
    │  Monitoring  │
    │  Prometheus  │
    │  Grafana     │
    │  AlertMgr    │
    └──────────────┘
```

### 1.2 Component Responsibilities

#### Load Balancer (HAProxy)
- Distribute traffic across API servers
- Health checks
- SSL termination
- Rate limiting
- DDoS protection

#### API Servers (Node.js)
- Handle HTTP requests
- Business logic
- Authentication/Authorization
- Data validation
- Response formatting

#### Redis Cluster
- Session storage
- Cache layer
- Rate limiting counters
- Real-time data

#### MongoDB Sharded Cluster
- Data persistence
- Horizontal scaling
- High availability
- Data distribution

#### Monitoring Stack
- Metrics collection (Prometheus)
- Visualization (Grafana)
- Alerting (AlertManager)
- Log aggregation

## 2. Data Architecture

### 2.1 Sharding Strategy

#### Shard Key Selection

**Users Collection:**
```javascript
// Shard key: hashed userId
sh.shardCollection("ecommerce.users", { userId: "hashed" })

// Rationale:
// - Even distribution across shards
// - Prevents hotspots
// - Scales linearly
```

**Products Collection:**
```javascript
// Shard key: hashed categoryId
sh.shardCollection("ecommerce.products", { categoryId: "hashed" })

// Rationale:
// - Products grouped by category
// - Efficient category queries
// - Balanced distribution
```

**Orders Collection:**
```javascript
// Shard key: hashed userId
sh.shardCollection("ecommerce.orders", { userId: "hashed" })

// Rationale:
// - User's orders on same shard
// - Efficient user order queries
// - Even distribution
```

**Carts Collection:**
```javascript
// Shard key: hashed userId
sh.shardCollection("ecommerce.carts", { userId: "hashed" })

// Rationale:
// - Cart with user data
// - Single shard queries
// - No scatter-gather
```

### 2.2 Index Strategy

#### Users Collection
```javascript
// Primary indexes
db.users.createIndex({ userId: 1 }, { unique: true })
db.users.createIndex({ email: 1 }, { unique: true })

// Query optimization
db.users.createIndex({ status: 1, createdAt: -1 })
db.users.createIndex({ role: 1 })

// Partial index for active users
db.users.createIndex(
  { email: 1 },
  { partialFilterExpression: { status: "active" } }
)
```

#### Products Collection
```javascript
// Primary indexes
db.products.createIndex({ productId: 1 }, { unique: true })
db.products.createIndex({ categoryId: 1, status: 1 })

// Search optimization
db.products.createIndex(
  { name: "text", description: "text" },
  { weights: { name: 10, description: 5 } }
)

// Query optimization
db.products.createIndex({ categoryId: 1, price: 1 })
db.products.createIndex({ "rating.average": -1 })
db.products.createIndex({ tags: 1 })

// Covering index for list queries
db.products.createIndex({
  categoryId: 1,
  status: 1,
  price: 1,
  "rating.average": -1
})
```

#### Orders Collection
```javascript
// Primary indexes
db.orders.createIndex({ orderId: 1 }, { unique: true })
db.orders.createIndex({ userId: 1, createdAt: -1 })

// Status tracking
db.orders.createIndex({ status: 1, createdAt: -1 })

// Admin queries
db.orders.createIndex({ createdAt: -1 })
db.orders.createIndex({ "payment.status": 1 })
```

#### Carts Collection
```javascript
// Primary index
db.carts.createIndex({ userId: 1 }, { unique: true })

// TTL index for expiration
db.carts.createIndex(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
)
```

### 2.3 Data Flow

#### Write Operations
```
Client Request
    ↓
API Server (validation)
    ↓
Cache Invalidation (if needed)
    ↓
mongos Router
    ↓
Shard Selection (based on shard key)
    ↓
Primary Node (write)
    ↓
Replication to Secondaries
    ↓
Write Concern Acknowledgment
    ↓
Response to Client
```

#### Read Operations
```
Client Request
    ↓
API Server
    ↓
Check Cache (Redis)
    ├─ Hit → Return cached data
    └─ Miss ↓
mongos Router
    ↓
Query Routing (targeted or scatter-gather)
    ↓
Shard(s) Query Execution
    ↓
Result Aggregation (if scatter-gather)
    ↓
Cache Result (Redis)
    ↓
Response to Client
```

## 3. Security Architecture

### 3.1 Authentication Flow

```
1. User Login Request
   ↓
2. Validate Credentials
   ↓
3. Generate JWT Token
   - Access Token (24h)
   - Refresh Token (30d)
   ↓
4. Store Refresh Token (Redis)
   ↓
5. Return Tokens to Client
   ↓
6. Client Stores Tokens
   - Access Token: Memory
   - Refresh Token: HttpOnly Cookie
```

### 3.2 Authorization Layers

```javascript
// Layer 1: Authentication Middleware
const authenticate = async (req, res, next) => {
  // Verify JWT token
  // Attach user to request
}

// Layer 2: Role-Based Authorization
const authorize = (...roles) => {
  return (req, res, next) => {
    // Check user role
  }
}

// Layer 3: Resource Ownership
const checkOwnership = async (req, res, next) => {
  // Verify user owns resource
}

// Usage
router.get('/orders/:id',
  authenticate,
  checkOwnership,
  getOrder
)

router.delete('/products/:id',
  authenticate,
  authorize('admin'),
  deleteProduct
)
```

### 3.3 Data Protection

#### Encryption at Rest
- MongoDB encryption enabled
- Encrypted backups
- Secure key management

#### Encryption in Transit
- TLS 1.3 for all connections
- Certificate management
- HTTPS only

#### Sensitive Data Handling
```javascript
// Password hashing
const hash = await bcrypt.hash(password, 10)

// Data masking in logs
logger.info('User login', {
  email: maskEmail(email),
  ip: req.ip
})

// PII encryption
const encrypted = encrypt(sensitiveData, key)
```

## 4. Performance Architecture

### 4.1 Caching Strategy

#### Cache Layers

**Level 1: In-Memory Cache (LRU)**
```javascript
// Fast access for hot data
// Size: 1000 items
// TTL: 5 minutes
const cache = new LRU({
  max: 1000,
  ttl: 5 * 60 * 1000
})
```

**Level 2: Redis Cache**
```javascript
// Distributed cache
// Shared across API servers
// TTL varies by data type

// Product cache: 1 hour
await redis.setex(`product:${id}`, 3600, JSON.stringify(product))

// User session: 24 hours
await redis.setex(`session:${token}`, 86400, JSON.stringify(session))

// Cart: 30 days
await redis.setex(`cart:${userId}`, 2592000, JSON.stringify(cart))
```

**Level 3: Database**
```javascript
// Persistent storage
// Optimized with indexes
// Read from secondaries when possible
```

#### Cache Invalidation

```javascript
// Write-through cache
async function updateProduct(productId, updates) {
  // 1. Update database
  await db.products.updateOne({ productId }, { $set: updates })
  
  // 2. Invalidate cache
  await cache.del(`product:${productId}`)
  await redis.del(`product:${productId}`)
  
  // 3. Warm cache (optional)
  const product = await db.products.findOne({ productId })
  await redis.setex(`product:${productId}`, 3600, JSON.stringify(product))
}
```

### 4.2 Query Optimization

#### Use Covering Indexes
```javascript
// Query only uses index, no document fetch
db.products.find(
  { categoryId: "electronics", status: "active" },
  { _id: 0, productId: 1, name: 1, price: 1 }
).hint({ categoryId: 1, status: 1, price: 1 })
```

#### Limit Result Sets
```javascript
// Always use pagination
db.products.find({ categoryId: "electronics" })
  .limit(20)
  .skip(page * 20)
```

#### Use Projections
```javascript
// Only fetch needed fields
db.products.find(
  { categoryId: "electronics" },
  { name: 1, price: 1, images: { $slice: 1 } }
)
```

### 4.3 Connection Pooling

```javascript
const client = new MongoClient(uri, {
  maxPoolSize: 100,
  minPoolSize: 10,
  maxIdleTimeMS: 30000,
  waitQueueTimeoutMS: 5000
})
```

## 5. Monitoring Architecture

### 5.1 Metrics Collection

#### Application Metrics
- Request rate
- Response time
- Error rate
- Active connections
- Cache hit ratio

#### Database Metrics
- Query performance
- Connection pool usage
- Replication lag
- Disk usage
- Index efficiency

#### Business Metrics
- Orders per minute
- Revenue per hour
- Active users
- Cart abandonment rate
- Conversion rate

### 5.2 Alerting Rules

```yaml
# High error rate
- alert: HighErrorRate
  expr: rate(http_requests_total{status=~"5.."}[5m]) > 0.05
  for: 5m
  annotations:
    summary: "High error rate detected"

# Slow queries
- alert: SlowQueries
  expr: mongodb_query_duration_p95 > 100
  for: 5m
  annotations:
    summary: "Database queries are slow"

# Low cache hit ratio
- alert: LowCacheHitRatio
  expr: cache_hit_ratio < 0.8
  for: 10m
  annotations:
    summary: "Cache hit ratio is low"
```

## 6. Deployment Architecture

### 6.1 Environment Strategy

- **Development:** Single node, no sharding
- **Staging:** Minimal sharding (1 shard, 3 nodes)
- **Production:** Full sharding (3 shards, 3 nodes each)

### 6.2 CI/CD Pipeline

```
Code Push → GitHub
    ↓
GitHub Actions Triggered
    ↓
Run Tests (Unit, Integration)
    ↓
Build Docker Image
    ↓
Push to Registry
    ↓
Deploy to Staging
    ↓
Run E2E Tests
    ↓
Manual Approval
    ↓
Deploy to Production (Blue-Green)
    ↓
Health Checks
    ↓
Switch Traffic
```

### 6.3 Disaster Recovery

#### Backup Strategy
- Full backup: Daily at 2 AM
- Incremental backup: Every 6 hours
- Retention: 30 days
- Off-site storage: AWS S3

#### Recovery Procedures
1. Identify failure scope
2. Switch to backup datacenter (if needed)
3. Restore from latest backup
4. Replay oplog for point-in-time recovery
5. Verify data integrity
6. Resume operations

## 7. Scalability Considerations

### 7.1 Horizontal Scaling

- Add more API servers (stateless)
- Add more shards (data growth)
- Add more Redis nodes (cache growth)
- Add more mongos routers (query load)

### 7.2 Vertical Scaling

- Increase server resources
- Optimize queries
- Improve indexes
- Reduce data size

### 7.3 Future Enhancements

- Microservices architecture
- Event-driven architecture
- GraphQL API
- Real-time features (WebSocket)
- Machine learning recommendations

