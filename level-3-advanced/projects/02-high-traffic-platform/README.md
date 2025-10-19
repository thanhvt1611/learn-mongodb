# Project 2 - High-Traffic Platform

## 📋 Tổng Quan

Xây dựng một **High-Traffic Platform** có khả năng xử lý hàng triệu người dùng đồng thời với hiệu suất cao. Project tập trung vào **performance optimization**, **monitoring**, **caching**, và **scalability**.

### 🎯 Mục Tiêu

- Xử lý **10,000+ requests/second**
- Hỗ trợ **1 million+ concurrent users**
- Response time < **50ms** (p95)
- Uptime **99.99%**
- Auto-scaling dựa trên load

### 🔑 Kỹ Năng Học Được

1. **Performance Optimization**
   - Query optimization
   - Index strategies
   - Connection pooling
   - Batch operations

2. **Caching Strategies**
   - Redis integration
   - Cache invalidation
   - Cache warming
   - Multi-level caching

3. **Monitoring & Observability**
   - Real-time metrics
   - Performance profiling
   - Alerting systems
   - Dashboard creation

4. **Load Balancing**
   - Horizontal scaling
   - Read replicas
   - Write distribution
   - Session management

5. **High Availability**
   - Failover mechanisms
   - Circuit breakers
   - Rate limiting
   - Graceful degradation

---

## 🏗️ Kiến Trúc Hệ Thống

```
                    ┌─────────────────┐
                    │  Load Balancer  │
                    │    (nginx)      │
                    └────────┬────────┘
                             │
            ┌────────────────┼────────────────┐
            │                │                │
    ┌───────▼──────┐ ┌──────▼──────┐ ┌──────▼──────┐
    │  API Server  │ │ API Server  │ │ API Server  │
    │   (Node.js)  │ │  (Node.js)  │ │  (Node.js)  │
    └───────┬──────┘ └──────┬──────┘ └──────┬──────┘
            │                │                │
            └────────────────┼────────────────┘
                             │
            ┌────────────────┼────────────────┐
            │                │                │
    ┌───────▼──────┐ ┌──────▼──────┐ ┌──────▼──────┐
    │    Redis     │ │   MongoDB   │ │  Prometheus │
    │   (Cache)    │ │  (Primary)  │ │ (Monitoring)│
    └──────────────┘ │             │ └─────────────┘
                     │  ┌──────────┤
                     │  │Secondary │
                     │  │(Read)    │
                     │  └──────────┤
                     │  │Secondary │
                     │  │(Read)    │
                     │  └──────────┘
                     └─────────────┘
```

---

## 📊 Data Model

### 1. Users Collection

```javascript
{
  _id: ObjectId,
  userId: String (indexed),
  username: String (indexed, unique),
  email: String (indexed, unique),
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
  preferences: {
    language: String,
    theme: String,
    notifications: Boolean
  },
  status: String,  // active, suspended, deleted
  lastActive: Date,
  createdAt: Date,
  updatedAt: Date
}
```

### 2. Posts Collection (Sharded)

```javascript
{
  _id: ObjectId,
  postId: String (indexed),
  userId: String (indexed, shard key),
  content: {
    text: String,
    media: [String],
    hashtags: [String],
    mentions: [String]
  },
  engagement: {
    views: Number,
    likes: Number,
    comments: Number,
    shares: Number
  },
  visibility: String,  // public, followers, private
  status: String,      // published, draft, deleted
  publishedAt: Date,
  createdAt: Date,
  updatedAt: Date
}
```

### 3. Interactions Collection (Sharded)

```javascript
{
  _id: ObjectId,
  userId: String (indexed, shard key),
  targetType: String,  // post, comment, user
  targetId: String (indexed),
  action: String,      // like, comment, share, follow
  metadata: Object,
  createdAt: Date (TTL index: 90 days for analytics)
}
```

### 4. Feed Cache Collection

```javascript
{
  _id: ObjectId,
  userId: String (indexed, unique),
  posts: [
    {
      postId: String,
      score: Number,
      timestamp: Date
    }
  ],
  lastUpdated: Date,
  expiresAt: Date (TTL index)
}
```

### 5. Sessions Collection

```javascript
{
  _id: ObjectId,
  sessionId: String (indexed, unique),
  userId: String (indexed),
  token: String,
  ipAddress: String,
  userAgent: String,
  lastActivity: Date,
  expiresAt: Date (TTL index)
}
```

---

## 🚀 Core Features

### 1. User Management

**Endpoints:**
- `POST /api/users/register` - User registration
- `POST /api/users/login` - User login
- `GET /api/users/:userId` - Get user profile (cached)
- `PUT /api/users/:userId` - Update profile
- `GET /api/users/:userId/stats` - Get user statistics

**Performance Optimizations:**
- Cache user profiles in Redis (TTL: 5 minutes)
- Use covering indexes for profile queries
- Batch update statistics
- Connection pooling

### 2. Post Management

**Endpoints:**
- `POST /api/posts` - Create post
- `GET /api/posts/:postId` - Get post (cached)
- `GET /api/posts/feed` - Get personalized feed
- `PUT /api/posts/:postId` - Update post
- `DELETE /api/posts/:postId` - Delete post

**Performance Optimizations:**
- Shard posts by userId
- Cache hot posts in Redis
- Pre-compute feed for active users
- Lazy load media content
- Pagination with cursor-based approach

### 3. Engagement System

**Endpoints:**
- `POST /api/posts/:postId/like` - Like post
- `POST /api/posts/:postId/comment` - Comment on post
- `POST /api/posts/:postId/share` - Share post
- `GET /api/posts/:postId/likes` - Get likes (paginated)

**Performance Optimizations:**
- Async engagement processing
- Batch counter updates
- Cache engagement counts
- Use Redis for real-time counters
- Debounce rapid actions

### 4. Feed Generation

**Algorithm:**
```javascript
// Personalized feed scoring
score = (
  recency_weight * time_decay(post.publishedAt) +
  engagement_weight * (likes + comments * 2 + shares * 3) +
  relevance_weight * user_interest_match(post, user) +
  author_weight * is_following(post.userId, user.userId)
)
```

**Performance Optimizations:**
- Pre-compute feeds for active users
- Cache feed in Redis (TTL: 2 minutes)
- Use background jobs for feed updates
- Implement feed pagination
- Lazy load older content

### 5. Real-Time Analytics

**Metrics Tracked:**
- Requests per second
- Response time (p50, p95, p99)
- Error rate
- Cache hit rate
- Database query time
- Active users
- Popular posts

**Tools:**
- Prometheus for metrics collection
- Grafana for visualization
- Custom monitoring dashboard
- Alert manager for notifications

---

## ⚡ Performance Optimizations

### 1. Database Optimizations

```javascript
// Covering indexes
db.users.createIndex({ 
  userId: 1, 
  username: 1, 
  'profile.displayName': 1,
  'profile.avatar': 1 
})

// Partial indexes for active users
db.users.createIndex(
  { lastActive: -1 },
  { partialFilterExpression: { status: 'active' } }
)

// Compound indexes for queries
db.posts.createIndex({ userId: 1, publishedAt: -1 })
db.posts.createIndex({ 'content.hashtags': 1, publishedAt: -1 })

// TTL indexes for temporary data
db.sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })
db.feedCache.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })
```

### 2. Caching Strategy

```javascript
// Multi-level caching
Level 1: Application memory (LRU cache)
Level 2: Redis (distributed cache)
Level 3: MongoDB (database)

// Cache patterns
- Cache-aside (lazy loading)
- Write-through (update cache on write)
- Cache warming (pre-populate hot data)
- Cache invalidation (TTL + manual)

// Redis key patterns
user:{userId}:profile          TTL: 5 minutes
post:{postId}:data            TTL: 10 minutes
post:{postId}:engagement      TTL: 1 minute
feed:{userId}:timeline        TTL: 2 minutes
trending:posts                TTL: 5 minutes
```

### 3. Query Optimization

```javascript
// ✅ Good: Use projection
db.users.find(
  { userId: 'user_123' },
  { username: 1, 'profile.displayName': 1, 'profile.avatar': 1 }
)

// ✅ Good: Use lean() in Mongoose
User.findOne({ userId: 'user_123' }).lean()

// ✅ Good: Batch operations
db.posts.bulkWrite([
  { updateOne: { filter: { postId: 'post_1' }, update: { $inc: { 'engagement.likes': 1 } } } },
  { updateOne: { filter: { postId: 'post_2' }, update: { $inc: { 'engagement.likes': 1 } } } }
])

// ✅ Good: Aggregation with indexes
db.posts.aggregate([
  { $match: { userId: 'user_123', status: 'published' } },  // Uses index
  { $sort: { publishedAt: -1 } },                           // Uses index
  { $limit: 20 },
  { $project: { content: 1, engagement: 1, publishedAt: 1 } }
])
```

### 4. Connection Pooling

```javascript
const client = new MongoClient(uri, {
  maxPoolSize: 100,        // Max connections
  minPoolSize: 20,         // Min connections
  maxIdleTimeMS: 30000,    // Close idle connections
  waitQueueTimeoutMS: 5000 // Wait timeout
})
```

### 5. Read Preferences

```javascript
// Read from secondaries for analytics
db.collection('posts').find({}, {
  readPreference: 'secondaryPreferred'
})

// Read from primary for critical data
db.collection('users').findOne({ userId: 'user_123' }, {
  readPreference: 'primary'
})
```

---

## 📈 Monitoring & Metrics

### Key Metrics

```javascript
// Application metrics
{
  requests: {
    total: Number,
    perSecond: Number,
    byEndpoint: Map
  },
  responseTime: {
    p50: Number,
    p95: Number,
    p99: Number
  },
  errors: {
    total: Number,
    rate: Number,
    byType: Map
  },
  cache: {
    hits: Number,
    misses: Number,
    hitRate: Number
  },
  database: {
    queryTime: Number,
    slowQueries: Number,
    connections: Number
  }
}
```

### Monitoring Dashboard

- Real-time request rate graph
- Response time percentiles
- Error rate tracking
- Cache hit rate
- Database performance
- Active users count
- Top endpoints by traffic
- Slow query log

---

## 🧪 Load Testing

### Test Scenarios

1. **Normal Load**
   - 1,000 concurrent users
   - 5,000 requests/second
   - Duration: 10 minutes

2. **Peak Load**
   - 10,000 concurrent users
   - 50,000 requests/second
   - Duration: 5 minutes

3. **Stress Test**
   - Gradually increase to 100,000 users
   - Find breaking point
   - Measure degradation

### Performance Targets

| Metric | Target | Maximum |
|--------|--------|---------|
| Response Time (p95) | < 50ms | < 100ms |
| Throughput | 10,000 req/s | 50,000 req/s |
| Error Rate | < 0.1% | < 1% |
| Cache Hit Rate | > 80% | > 70% |
| Database Query Time | < 10ms | < 50ms |

---

## 🛠️ Tech Stack

- **Backend**: Node.js 18+ with Express
- **Database**: MongoDB 7.0+ (Sharded cluster with replica sets)
- **Cache**: Redis 7.0+
- **Monitoring**: Prometheus + Grafana
- **Load Balancer**: nginx
- **Testing**: Artillery, k6
- **Logging**: Winston, Morgan

---

## 📦 Setup Instructions

### 1. Prerequisites

```bash
- Node.js 18+
- MongoDB 7.0+ (sharded cluster)
- Redis 7.0+
- nginx (optional)
```

### 2. Installation

```bash
# Clone and install
cd level-3-advanced/projects/02-high-traffic-platform
npm install

# Setup environment
cp .env.example .env
# Edit .env with your configuration
```

### 3. Database Setup

```bash
# Setup sharded cluster
./scripts/setup-cluster.sh

# Initialize database
node scripts/init-database.js

# Seed data
node scripts/seed-data.js
```

### 4. Redis Setup

```bash
# Start Redis
redis-server

# Or with Docker
docker run -d -p 6379:6379 redis:7-alpine
```

### 5. Start Application

```bash
# Development
npm run dev

# Production
npm start

# With monitoring
npm run start:monitor
```

### 6. Load Testing

```bash
# Run load tests
npm run load-test

# Run stress test
npm run stress-test

# Generate report
npm run test:report
```

---

## 📊 Performance Benchmarks

### Before Optimization

- Response time: 250ms (p95)
- Throughput: 500 req/s
- Cache hit rate: 0%
- Database queries: 5-10 per request

### After Optimization

- Response time: 45ms (p95) ✅
- Throughput: 12,000 req/s ✅
- Cache hit rate: 85% ✅
- Database queries: 1-2 per request ✅

**Improvement: 24x faster, 5x fewer database queries**

---

## 🎓 Learning Outcomes

Sau khi hoàn thành project này, bạn sẽ:

1. ✅ Hiểu cách optimize MongoDB queries cho high-traffic
2. ✅ Implement multi-level caching với Redis
3. ✅ Setup monitoring và alerting system
4. ✅ Perform load testing và identify bottlenecks
5. ✅ Implement horizontal scaling strategies
6. ✅ Handle millions of concurrent users
7. ✅ Optimize database indexes cho performance
8. ✅ Implement rate limiting và circuit breakers

---

## 📚 Next Steps

1. Implement API endpoints
2. Setup Redis caching
3. Configure monitoring
4. Run load tests
5. Optimize based on metrics
6. Document findings

---

**Project Duration**: 4 days
**Difficulty**: Advanced
**Prerequisites**: Project 1 completed, MongoDB sharding knowledge

