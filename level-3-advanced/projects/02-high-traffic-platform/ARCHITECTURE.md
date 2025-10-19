# Project 2 - High-Traffic Platform Architecture

## 📋 Tổng Quan

Document này mô tả chi tiết kiến trúc của High-Traffic Platform, bao gồm system design, data architecture, caching strategy, và performance optimizations.

---

## 🏗️ System Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Load Balancer                         │
│                          (nginx)                             │
└────────────────────────┬────────────────────────────────────┘
                         │
        ┌────────────────┼────────────────┐
        │                │                │
┌───────▼──────┐ ┌──────▼──────┐ ┌──────▼──────┐
│ API Server 1 │ │ API Server 2│ │ API Server 3│
│  (Node.js)   │ │  (Node.js)  │ │  (Node.js)  │
│  Port: 3000  │ │  Port: 3001 │ │  Port: 3002 │
└───────┬──────┘ └──────┬──────┘ └──────┬──────┘
        │                │                │
        └────────────────┼────────────────┘
                         │
        ┌────────────────┼────────────────┐
        │                │                │
┌───────▼──────┐ ┌──────▼──────┐ ┌──────▼──────┐
│    Redis     │ │   MongoDB   │ │ Prometheus  │
│   (Cache)    │ │  (Sharded)  │ │(Monitoring) │
│  Port: 6379  │ │             │ │ Port: 9090  │
└──────────────┘ │             │ └─────────────┘
                 │  ┌──────────┤
                 │  │ Shard 1  │
                 │  │ (3 nodes)│
                 │  └──────────┤
                 │  │ Shard 2  │
                 │  │ (3 nodes)│
                 │  └──────────┘
                 └─────────────┘
```

### Component Responsibilities

**Load Balancer (nginx)**
- Distribute traffic across API servers
- SSL termination
- Health checks
- Rate limiting (optional)

**API Servers (Node.js + Express)**
- Stateless application servers
- Handle HTTP requests
- Business logic processing
- Cache management
- Metrics collection

**Redis (Cache Layer)**
- Distributed caching
- Session storage
- Rate limiting counters
- Real-time counters

**MongoDB (Data Layer)**
- Sharded cluster for horizontal scaling
- Replica sets for high availability
- Primary data storage
- Full-text search

**Prometheus (Monitoring)**
- Metrics collection
- Time-series database
- Alerting rules
- Integration with Grafana

---

## 💾 Data Architecture

### MongoDB Sharded Cluster

```
                    ┌─────────────┐
                    │   mongos    │
                    │  (Router)   │
                    │  Port: 27017│
                    └──────┬──────┘
                           │
        ┌──────────────────┼──────────────────┐
        │                  │                  │
┌───────▼──────┐  ┌───────▼──────┐  ┌───────▼──────┐
│Config Servers│  │   Shard 1    │  │   Shard 2    │
│  (3 nodes)   │  │              │  │              │
│ 27024-27026  │  │  Primary     │  │  Primary     │
└──────────────┘  │  27018       │  │  27021       │
                  │              │  │              │
                  │  Secondary   │  │  Secondary   │
                  │  27019       │  │  27022       │
                  │              │  │              │
                  │  Secondary   │  │  Secondary   │
                  │  27020       │  │  27023       │
                  └──────────────┘  └──────────────┘
```

### Sharding Strategy

**Shard Key Selection:**
- **posts**: `{ userId: "hashed" }`
- **interactions**: `{ userId: "hashed" }`

**Rationale:**
- Even distribution across shards
- Co-locate user's data on same shard
- Efficient targeted queries
- Avoid broadcast queries

**Collections:**
- **users**: Not sharded (relatively small)
- **posts**: Sharded by userId
- **interactions**: Sharded by userId
- **feedCache**: Not sharded (temporary data)
- **sessions**: Not sharded (TTL collection)

---

## 🗄️ Database Schema Design

### 1. Users Collection

```javascript
{
  _id: ObjectId,
  userId: String,              // Indexed, unique
  username: String,            // Indexed, unique
  email: String,               // Indexed, unique
  passwordHash: String,
  profile: {
    displayName: String,
    avatar: String,
    bio: String,
    location: String
  },
  stats: {
    postsCount: Number,
    followersCount: Number,
    followingCount: Number,
    likesReceived: Number
  },
  preferences: Object,
  status: String,              // Indexed
  lastActive: Date,            // Indexed (partial)
  createdAt: Date,
  updatedAt: Date
}

// Indexes
db.users.createIndex({ userId: 1 }, { unique: true })
db.users.createIndex({ username: 1 }, { unique: true })
db.users.createIndex({ email: 1 }, { unique: true })
db.users.createIndex({ status: 1 })
db.users.createIndex(
  { lastActive: -1 },
  { partialFilterExpression: { status: 'active' } }
)
// Covering index for profile queries
db.users.createIndex({
  userId: 1,
  username: 1,
  'profile.displayName': 1,
  'profile.avatar': 1
})
```

### 2. Posts Collection (Sharded)

```javascript
{
  _id: ObjectId,
  postId: String,              // Indexed, unique
  userId: String,              // Shard key (hashed)
  content: {
    text: String,
    media: [String],
    hashtags: [String],        // Indexed
    mentions: [String]
  },
  engagement: {
    views: Number,
    likes: Number,
    comments: Number,
    shares: Number
  },
  visibility: String,
  status: String,              // Indexed
  publishedAt: Date,           // Indexed
  createdAt: Date,
  updatedAt: Date
}

// Indexes
db.posts.createIndex({ postId: 1 }, { unique: true })
db.posts.createIndex({ userId: 1, publishedAt: -1 })
db.posts.createIndex({ status: 1, publishedAt: -1 })
db.posts.createIndex({ 'content.hashtags': 1, publishedAt: -1 })
db.posts.createIndex({ publishedAt: -1 })
// Partial index for trending
db.posts.createIndex(
  { publishedAt: -1, 'engagement.likes': -1 },
  { partialFilterExpression: { status: 'published' } }
)

// Shard collection
sh.shardCollection('hightraffic.posts', { userId: 'hashed' })
```

### 3. Interactions Collection (Sharded)

```javascript
{
  _id: ObjectId,
  userId: String,              // Shard key (hashed)
  targetType: String,          // post, comment, user
  targetId: String,            // Indexed
  action: String,              // like, comment, share, follow
  metadata: Object,
  createdAt: Date              // TTL index
}

// Indexes
db.interactions.createIndex({ userId: 1, createdAt: -1 })
db.interactions.createIndex({ targetId: 1, action: 1 })
db.interactions.createIndex(
  { userId: 1, targetId: 1, action: 1 },
  { unique: true }
)
// TTL index (90 days)
db.interactions.createIndex(
  { createdAt: 1 },
  { expireAfterSeconds: 7776000 }
)

// Shard collection
sh.shardCollection('hightraffic.interactions', { userId: 'hashed' })
```

### 4. Feed Cache Collection

```javascript
{
  _id: ObjectId,
  userId: String,              // Indexed, unique
  posts: [
    {
      postId: String,
      score: Number,
      timestamp: Date
    }
  ],
  lastUpdated: Date,
  expiresAt: Date              // TTL index
}

// Indexes
db.feedCache.createIndex({ userId: 1 }, { unique: true })
db.feedCache.createIndex({ lastUpdated: -1 })
db.feedCache.createIndex(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
)
```

### 5. Sessions Collection

```javascript
{
  _id: ObjectId,
  sessionId: String,           // Indexed, unique
  userId: String,              // Indexed
  token: String,
  ipAddress: String,
  userAgent: String,
  lastActivity: Date,
  expiresAt: Date,             // TTL index
  createdAt: Date
}

// Indexes
db.sessions.createIndex({ sessionId: 1 }, { unique: true })
db.sessions.createIndex({ userId: 1 })
db.sessions.createIndex({ lastActivity: -1 })
db.sessions.createIndex(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
)
```

---

## 🚀 Caching Architecture

### Multi-Level Caching Strategy

```
Request Flow:
┌─────────────┐
│   Request   │
└──────┬──────┘
       │
       ▼
┌─────────────────────┐
│  Level 1: Memory    │  ← LRU Cache (1000 items, 5 min)
│  (In-Process)       │    Fastest, but not shared
└──────┬──────────────┘
       │ Miss
       ▼
┌─────────────────────┐
│  Level 2: Redis     │  ← Distributed Cache
│  (Shared)           │    Shared across servers
└──────┬──────────────┘
       │ Miss
       ▼
┌─────────────────────┐
│  Level 3: MongoDB   │  ← Database
│  (Persistent)       │    Source of truth
└─────────────────────┘
```

### Cache Key Patterns

```javascript
// User data
user:{userId}:profile                    // TTL: 5 min
user:{userId}:stats                      // TTL: 5 min

// Post data
post:{postId}:data                       // TTL: 10 min
post:{postId}:engagement                 // TTL: 1 min

// Feed data
feed:{userId}:timeline                   // TTL: 2 min
feed:{userId}:page:{cursor}              // TTL: 2 min

// Trending data
trending:posts                           // TTL: 5 min
trending:hashtags                        // TTL: 10 min

// Hashtag data
hashtag:{tag}:posts                      // TTL: 5 min

// Platform stats
platform:stats                           // TTL: 5 min
platform:activeUsers                     // TTL: 1 min
```

### Cache Invalidation Strategy

**1. Time-Based (TTL)**
```javascript
// Automatic expiration
await cache.set(key, value, ttl)
```

**2. Event-Based**
```javascript
// On user update
await cache.del(`user:${userId}:profile`)

// On post update
await cache.del(`post:${postId}:data`)
await cache.del(`post:${postId}:engagement`)

// On new post
await cache.del(`feed:${userId}:timeline`)
await cache.del(`trending:posts`)
```

**3. Pattern-Based**
```javascript
// Invalidate all user caches
await cache.deletePattern(`user:${userId}:*`)

// Invalidate all feeds
await cache.deletePattern(`feed:*`)
```

### Cache Warming

```javascript
// On application startup
async function warmCache() {
  // 1. Popular users
  const topUsers = await db.users
    .find({ status: 'active' })
    .sort({ 'stats.followersCount': -1 })
    .limit(1000)
  
  for (const user of topUsers) {
    await cache.set(`user:${user.userId}:profile`, user, 300)
  }
  
  // 2. Trending posts
  const trendingPosts = await db.posts
    .find({ status: 'published' })
    .sort({ 'engagement.likes': -1 })
    .limit(100)
  
  await cache.set('trending:posts', trendingPosts, 300)
  
  // 3. Active user feeds
  // Pre-compute feeds for most active users
}
```

---

## ⚡ Performance Optimizations

### 1. Query Optimization

**Use Covering Indexes**
```javascript
// ✅ Good: Covering index
db.users.find(
  { userId: 'user_123' },
  { username: 1, 'profile.displayName': 1, 'profile.avatar': 1 }
)
// Uses index: { userId: 1, username: 1, 'profile.displayName': 1, 'profile.avatar': 1 }
```

**Use Projections**
```javascript
// ✅ Good: Only fetch needed fields
db.posts.find(
  { userId: 'user_123' },
  { postId: 1, 'content.text': 1, engagement: 1 }
)

// ❌ Bad: Fetch all fields
db.posts.find({ userId: 'user_123' })
```

**Use Lean Queries**
```javascript
// ✅ Good: Plain JavaScript objects
const posts = await Post.find({ userId }).lean()

// ❌ Bad: Mongoose documents (slower)
const posts = await Post.find({ userId })
```

### 2. Batch Operations

**Batch Writes**
```javascript
// ✅ Good: Bulk write
const bulkOps = posts.map(post => ({
  updateOne: {
    filter: { postId: post.postId },
    update: { $inc: { 'engagement.views': 1 } }
  }
}))
await db.posts.bulkWrite(bulkOps)

// ❌ Bad: Individual updates
for (const post of posts) {
  await db.posts.updateOne(
    { postId: post.postId },
    { $inc: { 'engagement.views': 1 } }
  )
}
```

### 3. Async Processing

**Counter Updates**
```javascript
// Increment view counter asynchronously
async function viewPost(postId) {
  // Return post immediately (from cache)
  const post = await cache.getPost(postId)
  
  // Update counter in background
  setImmediate(async () => {
    await db.posts.updateOne(
      { postId },
      { $inc: { 'engagement.views': 1 } }
    )
    // Invalidate engagement cache
    await cache.del(`post:${postId}:engagement`)
  })
  
  return post
}
```

### 4. Connection Pooling

```javascript
const client = new MongoClient(uri, {
  maxPoolSize: 100,        // Max connections
  minPoolSize: 20,         // Min connections
  maxIdleTimeMS: 30000,    // Close idle after 30s
  waitQueueTimeoutMS: 5000 // Wait max 5s for connection
})
```

### 5. Read Preferences

```javascript
// Read from secondaries for analytics
const stats = await db.collection('posts')
  .find({}, { readPreference: 'secondaryPreferred' })
  .toArray()

// Read from primary for critical data
const user = await db.collection('users')
  .findOne({ userId }, { readPreference: 'primary' })
```

---

## 📊 Monitoring Architecture

### Metrics Collection

```javascript
// HTTP Metrics
- http_request_duration_ms (histogram)
- http_requests_total (counter)
- http_requests_in_progress (gauge)

// Cache Metrics
- cache_hits_total (counter)
- cache_misses_total (counter)
- cache_hit_rate (calculated)

// Database Metrics
- database_query_duration_ms (histogram)
- database_queries_total (counter)
- database_connections_current (gauge)

// Application Metrics
- active_users (gauge)
- errors_total (counter)
```

### Monitoring Dashboard

```
┌─────────────────────────────────────────────────────────┐
│                  System Overview                         │
├─────────────────────────────────────────────────────────┤
│  Requests/sec: 12,543    │  Active Users: 45,231       │
│  Response Time (p95): 42ms│  Error Rate: 0.05%         │
│  Cache Hit Rate: 87%      │  DB Connections: 67/100    │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│              Request Rate (last 1h)                      │
│  15k ┤                                    ╭─╮            │
│  12k ┤                          ╭─╮    ╭─╯ ╰─╮          │
│   9k ┤                    ╭─╮╭─╯ ╰─╮╭─╯     ╰─╮        │
│   6k ┤          ╭─╮    ╭─╯ ╰╯     ╰╯         ╰─╮      │
│   3k ┤    ╭─╮╭─╯ ╰─╮╭─╯                        ╰─╮    │
│   0k ┴────╯─╰╯─────╰╯──────────────────────────────╰────│
└─────────────────────────────────────────────────────────┘
```

---

## 🎯 Scalability Patterns

### Horizontal Scaling

**API Servers:**
- Stateless design
- No server affinity required
- Scale by adding more instances
- Load balancer distributes traffic

**Database:**
- Sharding for write scaling
- Read replicas for read scaling
- Add shards as data grows
- Rebalance chunks automatically

**Cache:**
- Redis cluster for distributed caching
- Consistent hashing for key distribution
- Add nodes as needed
- Client-side sharding

---

## 🔒 Security Architecture

### Authentication Flow

```
1. User Login
   ↓
2. Validate Credentials
   ↓
3. Generate JWT Token
   ↓
4. Create Session Record
   ↓
5. Return Token to Client
   ↓
6. Client Includes Token in Headers
   ↓
7. Server Validates Token
   ↓
8. Process Request
```

### Rate Limiting

```javascript
// Redis-backed rate limiter
const limiter = rateLimit({
  store: new RedisStore({ client: redisClient }),
  windowMs: 60000,        // 1 minute
  max: 100,               // 100 requests per minute
  message: 'Too many requests'
})

app.use('/api/', limiter)
```

---

## 📈 Capacity Planning

### Resource Estimates

**For 1 Million Users:**
- API Servers: 10-20 instances (5,000-10,000 req/s each)
- MongoDB: 4-6 shards (3 nodes each)
- Redis: 2-4 nodes (cluster mode)
- Load Balancer: 2 instances (active-passive)

**Storage:**
- Users: ~500 MB (500 bytes per user)
- Posts: ~50 GB (50 posts per user, 1 KB each)
- Interactions: ~100 GB (100 interactions per user, 1 KB each)
- Total: ~150 GB + indexes (~50 GB) = ~200 GB

**Memory:**
- API Servers: 2-4 GB each
- MongoDB: 8-16 GB per node
- Redis: 4-8 GB per node

---

## 🎓 Best Practices

1. ✅ **Always use indexes** for query fields
2. ✅ **Cache frequently accessed data** with appropriate TTL
3. ✅ **Use projections** to reduce data transfer
4. ✅ **Batch operations** where possible
5. ✅ **Monitor everything** - metrics, logs, traces
6. ✅ **Test under load** before production
7. ✅ **Plan for failures** - implement retries, circuit breakers
8. ✅ **Scale horizontally** - design for distributed systems

---

**Document Version**: 1.0
**Last Updated**: 2024
**Status**: Active

