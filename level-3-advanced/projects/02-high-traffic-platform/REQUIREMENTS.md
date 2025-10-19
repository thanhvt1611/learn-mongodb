# Project 2 - High-Traffic Platform Requirements

## 📋 Tổng Quan

Document này mô tả chi tiết các yêu cầu chức năng và kỹ thuật cho High-Traffic Platform - một hệ thống có khả năng xử lý hàng triệu người dùng đồng thời với hiệu suất cao.

---

## 🎯 Mục Tiêu Chính

1. **Performance**: Xử lý 10,000+ requests/second với response time < 50ms (p95)
2. **Scalability**: Hỗ trợ 1 million+ concurrent users
3. **Availability**: Uptime 99.99% với failover tự động
4. **Monitoring**: Real-time metrics và alerting
5. **Caching**: Multi-level caching với hit rate > 80%

---

## 📊 Functional Requirements

### FR-1: User Management

**FR-1.1: User Registration**
- Đăng ký với email/username/password
- Validate email format và username uniqueness
- Hash password với bcrypt (10 rounds)
- Auto-generate userId
- Response time: < 200ms (p95)

**FR-1.2: User Authentication**
- Login với email/username + password
- Generate JWT token (24h expiry)
- Create session record
- Support refresh tokens
- Response time: < 100ms (p95)

**FR-1.3: User Profile**
- Get user profile (cached)
- Update profile information
- Upload avatar
- View user statistics
- Response time: < 50ms (p95) for reads

**FR-1.4: User Activity Tracking**
- Track last active timestamp
- Track user sessions
- Monitor active users count
- Auto-expire inactive sessions

---

### FR-2: Post Management

**FR-2.1: Create Post**
- Create text posts with optional media
- Support hashtags và mentions
- Auto-generate postId
- Validate content length
- Response time: < 150ms (p95)

**FR-2.2: View Post**
- Get single post (cached)
- Increment view counter (async)
- Load media lazily
- Response time: < 50ms (p95)

**FR-2.3: List Posts**
- Get user's posts (paginated)
- Get posts by hashtag
- Get trending posts
- Support cursor-based pagination
- Response time: < 100ms (p95)

**FR-2.4: Update/Delete Post**
- Update post content
- Soft delete posts
- Invalidate cache on update
- Response time: < 150ms (p95)

---

### FR-3: Engagement System

**FR-3.1: Like Post**
- Like/unlike posts
- Prevent duplicate likes
- Update counter (async batch)
- Invalidate engagement cache
- Response time: < 50ms (p95)

**FR-3.2: Comment on Post**
- Add comments to posts
- Support nested comments
- Update comment counter
- Response time: < 100ms (p95)

**FR-3.3: Share Post**
- Share posts
- Track share count
- Create share record
- Response time: < 100ms (p95)

**FR-3.4: View Engagement**
- Get likes list (paginated)
- Get comments list (paginated)
- Get engagement statistics
- Cache engagement counts
- Response time: < 50ms (p95)

---

### FR-4: Feed Generation

**FR-4.1: Personalized Feed**
- Generate feed based on:
  - Following relationships
  - User interests
  - Post recency
  - Engagement score
- Pre-compute feeds for active users
- Cache feeds (2 minutes TTL)
- Response time: < 100ms (p95)

**FR-4.2: Trending Feed**
- Show trending posts (last 24h)
- Sort by engagement score
- Update every 5 minutes
- Cache trending list
- Response time: < 50ms (p95)

**FR-4.3: Hashtag Feed**
- Get posts by hashtag
- Sort by recency
- Cache popular hashtags
- Response time: < 100ms (p95)

---

### FR-5: Real-Time Analytics

**FR-5.1: Platform Statistics**
- Total users count
- Active users count
- Total posts count
- Total interactions count
- Cache statistics (5 minutes)

**FR-5.2: User Analytics**
- Posts count
- Followers/following count
- Total likes received
- Engagement rate

**FR-5.3: Post Analytics**
- Views count
- Likes/comments/shares count
- Engagement rate
- Reach metrics

---

## 🔧 Technical Requirements

### TR-1: Database Architecture

**TR-1.1: MongoDB Sharded Cluster**
- 2+ shards với replica sets (3 members each)
- Config servers (3 members)
- mongos router
- Shard key: userId (hashed) cho posts và interactions

**TR-1.2: Indexing Strategy**
- Covering indexes cho frequent queries
- Partial indexes cho active data
- TTL indexes cho temporary data
- Compound indexes theo ESR rule

**TR-1.3: Connection Pooling**
- Max pool size: 100
- Min pool size: 20
- Max idle time: 30 seconds
- Query timeout: 30 seconds

---

### TR-2: Caching Strategy

**TR-2.1: Multi-Level Cache**
- **Level 1**: In-memory LRU cache (1000 items, 5 min TTL)
- **Level 2**: Redis distributed cache
- Cache-aside pattern
- Write-through for critical data

**TR-2.2: Cache Keys & TTL**
```
user:{userId}:profile          TTL: 5 minutes
post:{postId}:data            TTL: 10 minutes
post:{postId}:engagement      TTL: 1 minute
feed:{userId}:timeline        TTL: 2 minutes
trending:posts                TTL: 5 minutes
hashtag:{tag}:posts           TTL: 5 minutes
```

**TR-2.3: Cache Invalidation**
- Invalidate on write operations
- Pattern-based invalidation
- TTL-based expiration
- Manual cache warming

**TR-2.4: Cache Performance**
- Target hit rate: > 80%
- Cache response time: < 5ms
- Monitor cache size
- Alert on low hit rate

---

### TR-3: Performance Optimization

**TR-3.1: Query Optimization**
- Use projections to reduce data transfer
- Implement cursor-based pagination
- Batch operations where possible
- Use lean() for read-only queries

**TR-3.2: Async Processing**
- Async counter updates
- Background feed generation
- Async notification sending
- Queue-based processing

**TR-3.3: Read Preferences**
- Primary for writes
- SecondaryPreferred for reads
- Nearest for analytics queries

**TR-3.4: Write Concerns**
- w: "majority" for critical data
- w: 1 for non-critical data
- journal: true for durability

---

### TR-4: Monitoring & Observability

**TR-4.1: Metrics Collection**
- HTTP request metrics (duration, count, status)
- Database query metrics (duration, count, collection)
- Cache metrics (hits, misses, hit rate)
- Error metrics (count, type, endpoint)
- Active users gauge

**TR-4.2: Prometheus Integration**
- Expose /metrics endpoint
- Collect default Node.js metrics
- Custom application metrics
- Histogram for latencies

**TR-4.3: Logging**
- Structured logging với Winston
- Log levels: error, warn, info, debug
- Separate error logs
- Log rotation (5MB, 5 files)

**TR-4.4: Alerting**
- Alert on high error rate (> 1%)
- Alert on slow queries (> 100ms)
- Alert on low cache hit rate (< 70%)
- Alert on high memory usage (> 80%)

---

### TR-5: Scalability

**TR-5.1: Horizontal Scaling**
- Stateless API servers
- Load balancer ready
- Session storage in Redis
- No server-side state

**TR-5.2: Database Scaling**
- Sharding for data distribution
- Read replicas for read scaling
- Connection pooling
- Query optimization

**TR-5.3: Cache Scaling**
- Redis cluster support
- Distributed caching
- Cache warming strategies
- Cache partitioning

---

### TR-6: Security

**TR-6.1: Authentication**
- JWT-based authentication
- Secure password hashing (bcrypt)
- Token expiration
- Refresh token rotation

**TR-6.2: Rate Limiting**
- 100 requests per minute per IP
- Separate limits for different endpoints
- Redis-backed rate limiting
- Graceful degradation

**TR-6.3: Input Validation**
- Joi schema validation
- Sanitize user input
- Prevent injection attacks
- Content length limits

**TR-6.4: Security Headers**
- Helmet middleware
- CORS configuration
- XSS protection
- CSRF protection

---

## 🧪 Testing Requirements

### TE-1: Load Testing

**TE-1.1: Normal Load**
- 1,000 concurrent users
- 5,000 requests/second
- Duration: 10 minutes
- Target: < 100ms p95 latency

**TE-1.2: Peak Load**
- 10,000 concurrent users
- 50,000 requests/second
- Duration: 5 minutes
- Target: < 250ms p95 latency

**TE-1.3: Stress Testing**
- Gradually increase to 100,000 users
- Find breaking point
- Measure degradation
- Recovery testing

---

### TE-2: Performance Benchmarks

**TE-2.1: Database Queries**
- Simple indexed query: < 10ms
- Compound index query: < 25ms
- Aggregation query: < 50ms
- Write operation: < 50ms

**TE-2.2: API Endpoints**
- GET /users/:id: < 50ms (p95)
- GET /posts/:id: < 50ms (p95)
- POST /posts: < 150ms (p95)
- GET /feed: < 100ms (p95)

**TE-2.3: Cache Performance**
- Cache hit: < 5ms
- Cache miss + DB: < 50ms
- Cache hit rate: > 80%

---

## 📈 Performance Targets

| Metric | Target | Maximum | Alert Threshold |
|--------|--------|---------|-----------------|
| Response Time (p95) | < 50ms | < 100ms | > 100ms |
| Response Time (p99) | < 100ms | < 250ms | > 250ms |
| Throughput | 10,000 req/s | 50,000 req/s | < 5,000 req/s |
| Error Rate | < 0.1% | < 1% | > 1% |
| Cache Hit Rate | > 80% | > 70% | < 70% |
| Database Query Time | < 10ms | < 50ms | > 50ms |
| Uptime | 99.99% | 99.9% | < 99.9% |
| Active Connections | < 80 | < 100 | > 80 |

---

## 📊 Data Requirements

### DA-1: Sample Data

- **Users**: 10,000 users
- **Posts**: 100,000+ posts (5-50 per user)
- **Interactions**: 500,000+ interactions
- **Sessions**: 1,000 active sessions
- **Feed Cache**: 500 pre-computed feeds

### DA-2: Data Distribution

- 80% read operations
- 20% write operations
- 70% cache hits
- 30% database queries

---

## ✅ Success Criteria

### SC-1: Performance
- ✅ p95 response time < 50ms for read operations
- ✅ p95 response time < 150ms for write operations
- ✅ Throughput > 10,000 requests/second
- ✅ Error rate < 0.1%

### SC-2: Scalability
- ✅ Support 1 million+ users
- ✅ Handle 10,000+ concurrent connections
- ✅ Horizontal scaling without downtime
- ✅ Linear performance scaling

### SC-3: Reliability
- ✅ Uptime > 99.99%
- ✅ Automatic failover < 30 seconds
- ✅ Zero data loss on failures
- ✅ Graceful degradation under load

### SC-4: Monitoring
- ✅ Real-time metrics dashboard
- ✅ Automated alerting
- ✅ Slow query detection
- ✅ Performance profiling

### SC-5: Caching
- ✅ Cache hit rate > 80%
- ✅ Cache response time < 5ms
- ✅ Effective cache invalidation
- ✅ Cache warming on startup

---

## 🎓 Learning Outcomes

Sau khi hoàn thành project theo requirements này, bạn sẽ:

1. ✅ Thiết kế và implement high-performance caching strategy
2. ✅ Optimize MongoDB queries cho millions of records
3. ✅ Setup comprehensive monitoring và alerting
4. ✅ Perform load testing và analyze bottlenecks
5. ✅ Implement horizontal scaling architecture
6. ✅ Handle high-traffic scenarios effectively
7. ✅ Design for 99.99% uptime
8. ✅ Measure và improve system performance

---

**Document Version**: 1.0
**Last Updated**: 2024
**Status**: Active

