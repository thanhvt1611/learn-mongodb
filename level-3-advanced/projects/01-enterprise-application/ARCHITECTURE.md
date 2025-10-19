# Enterprise Multi-Tenant Application - Architecture

## 🏗️ System Architecture

### High-Level Overview

```
┌─────────────────────────────────────────────────────────────┐
│                      Client Layer                            │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐                  │
│  │  Web App │  │ Mobile   │  │  API     │                  │
│  │          │  │  App     │  │ Clients  │                  │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘                  │
└───────┼─────────────┼─────────────┼────────────────────────┘
        │             │             │
        └─────────────┼─────────────┘
                      │
        ┌─────────────▼─────────────┐
        │      Load Balancer         │
        │      (nginx/HAProxy)       │
        └─────────────┬─────────────┘
                      │
        ┌─────────────┴─────────────┐
        │                           │
┌───────▼────────┐         ┌────────▼───────┐
│  API Server 1  │         │  API Server 2  │
│  (Node.js)     │         │  (Node.js)     │
└───────┬────────┘         └────────┬───────┘
        │                           │
        └─────────────┬─────────────┘
                      │
        ┌─────────────▼─────────────┐
        │      mongos (Router)       │
        │      Port: 27017           │
        └─────────────┬─────────────┘
                      │
        ┌─────────────┴─────────────┐
        │                           │
┌───────▼────────┐         ┌────────▼───────┐
│  Shard 1       │         │  Shard 2       │
│  (Replica Set) │         │  (Replica Set) │
│                │         │                │
│  ┌──────────┐  │         │  ┌──────────┐  │
│  │ Primary  │  │         │  │ Primary  │  │
│  │ :27018   │  │         │  │ :27021   │  │
│  └────┬─────┘  │         │  └────┬─────┘  │
│       │        │         │       │        │
│  ┌────▼─────┐  │         │  ┌────▼─────┐  │
│  │Secondary │  │         │  │Secondary │  │
│  │ :27019   │  │         │  │ :27022   │  │
│  └──────────┘  │         │  └──────────┘  │
│  ┌──────────┐  │         │  ┌──────────┐  │
│  │Secondary │  │         │  │Secondary │  │
│  │ :27020   │  │         │  │ :27023   │  │
│  └──────────┘  │         │  └──────────┘  │
└────────────────┘         └────────────────┘
        │                           │
        └───────────┬───────────────┘
                    │
        ┌───────────▼───────────┐
        │   Config Servers      │
        │   (Replica Set)       │
        │   :27024, :27025,     │
        │   :27026              │
        └───────────────────────┘
```

---

## 📊 Data Architecture

### Multi-Tenant Strategy

**Approach**: Shared Database, Separate Collections with orgId

```
Pros:
✅ Cost-effective (shared infrastructure)
✅ Easy to manage
✅ Efficient resource utilization
✅ Simple backup/restore

Cons:
❌ Requires careful query filtering
❌ Potential for data leakage if not careful
❌ Noisy neighbor problem

Mitigation:
- All queries include orgId filter
- Compound indexes starting with orgId
- Application-level validation
- Audit logging for all access
```

### Sharding Strategy

**Shard Key**: `{ orgId: "hashed" }`

```javascript
// Why hashed?
// 1. Even distribution across shards
// 2. Prevents hotspots
// 3. Tenant data co-located on same shard

// Shard distribution example:
Shard 1: org_001, org_003, org_005, ... (hash range: min - 0)
Shard 2: org_002, org_004, org_006, ... (hash range: 0 - max)

// Query routing:
// Targeted query (includes orgId)
db.users.find({ orgId: "org_001", email: "john@acme.com" })
// → Routes to single shard

// Broadcast query (no orgId)
db.users.find({ email: "john@acme.com" })
// → Routes to all shards (avoid!)
```

### Collections Design

```javascript
// 1. organizations (not sharded - small dataset)
{
  _id: ObjectId,
  orgId: String (indexed, unique),
  name: String,
  plan: String,
  status: String,
  settings: Object,
  stats: {
    userCount: Number,
    projectCount: Number,
    taskCount: Number,
    storageUsed: Number
  },
  createdAt: Date,
  updatedAt: Date
}

// 2. users (sharded by orgId)
{
  _id: ObjectId,
  orgId: String (shard key),
  userId: String (indexed),
  email: String,
  passwordHash: String,
  role: String,
  permissions: [String],
  profile: Object,
  status: String,
  lastLogin: Date,
  createdAt: Date
}

// 3. projects (sharded by orgId)
{
  _id: ObjectId,
  orgId: String (shard key),
  projectId: String (indexed),
  name: String,
  description: String,
  status: String,
  team: [String],
  budget: {
    allocated: Number,
    spent: Number
  },
  timeline: {
    startDate: Date,
    endDate: Date
  },
  createdBy: String,
  createdAt: Date,
  updatedAt: Date
}

// 4. tasks (sharded by orgId)
{
  _id: ObjectId,
  orgId: String (shard key),
  projectId: String (indexed),
  taskId: String (indexed),
  title: String,
  description: String,
  assignedTo: String,
  status: String,
  priority: String,
  dependencies: [String],
  dueDate: Date,
  completedAt: Date,
  createdAt: Date,
  updatedAt: Date
}

// 5. auditLogs (sharded by orgId)
{
  _id: ObjectId,
  orgId: String (shard key),
  userId: String,
  action: String,
  resource: String,
  resourceId: String,
  details: Object,
  ipAddress: String,
  userAgent: String,
  timestamp: Date (TTL index: 90 days)
}
```

---

## 🔐 Security Architecture

### Authentication Flow

```
1. User Login
   ↓
2. Validate credentials (bcrypt)
   ↓
3. Generate JWT token
   {
     userId: "user_001",
     orgId: "org_001",
     role: "admin",
     exp: timestamp + 24h
   }
   ↓
4. Return token to client
   ↓
5. Client includes token in Authorization header
   ↓
6. Server validates token on each request
   ↓
7. Extract orgId and userId from token
   ↓
8. Validate user has access to requested resource
```

### Authorization Layers

```
Layer 1: MongoDB Authentication
- Username/password authentication
- Role-based access control
- TLS/SSL encryption

Layer 2: Application Authentication
- JWT token validation
- Token expiration check
- User status check (active/suspended)

Layer 3: Application Authorization
- Role-based permissions
- Resource ownership validation
- Tenant isolation enforcement

Layer 4: Audit Logging
- Log all access attempts
- Log all modifications
- Retain for compliance
```

### Data Isolation

```javascript
// Middleware: Enforce tenant isolation
function tenantIsolation(req, res, next) {
  // Extract orgId from JWT token
  const { orgId } = req.user
  
  // Extract orgId from URL params
  const requestedOrgId = req.params.orgId
  
  // Validate match
  if (orgId !== requestedOrgId) {
    return res.status(403).json({
      error: "Access denied: Cross-tenant access not allowed"
    })
  }
  
  // Attach orgId to request for use in queries
  req.orgId = orgId
  next()
}

// All queries must include orgId
async function getUsers(orgId, filters) {
  return await db.users.find({
    orgId: orgId,  // Always include
    ...filters
  })
}
```

---

## ⚡ Performance Architecture

### Indexing Strategy

```javascript
// 1. Compound indexes starting with orgId
db.users.createIndex({ orgId: 1, email: 1 }, { unique: true })
db.users.createIndex({ orgId: 1, role: 1, status: 1 })
db.projects.createIndex({ orgId: 1, status: 1, createdAt: -1 })
db.tasks.createIndex({ orgId: 1, projectId: 1, status: 1 })

// 2. Covering indexes for common queries
db.users.createIndex({ 
  orgId: 1, 
  email: 1, 
  role: 1, 
  status: 1,
  "profile.firstName": 1,
  "profile.lastName": 1
})

// 3. Partial indexes for active data
db.projects.createIndex(
  { orgId: 1, status: 1 },
  { partialFilterExpression: { status: { $in: ["active", "planning"] } } }
)

// 4. TTL index for audit logs
db.auditLogs.createIndex(
  { timestamp: 1 },
  { expireAfterSeconds: 7776000 }  // 90 days
)
```

### Query Optimization

```javascript
// ✅ Good: Targeted query (single shard)
db.users.find({
  orgId: "org_001",
  email: "john@acme.com"
})

// ❌ Bad: Broadcast query (all shards)
db.users.find({
  email: "john@acme.com"
})

// ✅ Good: Projection to reduce data transfer
db.users.find(
  { orgId: "org_001" },
  { email: 1, role: 1, "profile.firstName": 1, _id: 0 }
)

// ✅ Good: Pagination
db.users.find({ orgId: "org_001" })
  .sort({ createdAt: -1 })
  .skip(page * limit)
  .limit(limit)
```

### Caching Strategy

```javascript
// Cache organization settings (rarely change)
const orgCache = new Map()

async function getOrgSettings(orgId) {
  // Check cache
  if (orgCache.has(orgId)) {
    return orgCache.get(orgId)
  }
  
  // Fetch from database
  const org = await db.organizations.findOne({ orgId })
  
  // Cache for 5 minutes
  orgCache.set(orgId, org)
  setTimeout(() => orgCache.delete(orgId), 300000)
  
  return org
}

// Cache user permissions (change infrequently)
const permissionCache = new Map()

async function getUserPermissions(userId) {
  const cacheKey = `permissions:${userId}`
  
  if (permissionCache.has(cacheKey)) {
    return permissionCache.get(cacheKey)
  }
  
  const user = await db.users.findOne({ userId })
  const permissions = user.permissions
  
  permissionCache.set(cacheKey, permissions)
  setTimeout(() => permissionCache.delete(cacheKey), 600000)  // 10 minutes
  
  return permissions
}
```

---

## 🔄 Transaction Architecture

### Transaction Patterns

```javascript
// Pattern 1: Create with related documents
async function createProjectWithTasks(orgId, projectData, tasks) {
  const session = client.startSession()
  
  try {
    await session.withTransaction(async () => {
      // 1. Create project
      const project = await db.projects.insertOne({
        orgId,
        ...projectData
      }, { session })
      
      // 2. Create tasks
      const tasksWithProject = tasks.map(task => ({
        orgId,
        projectId: project.insertedId,
        ...task
      }))
      
      await db.tasks.insertMany(tasksWithProject, { session })
      
      // 3. Update organization stats
      await db.organizations.updateOne(
        { orgId },
        { 
          $inc: { 
            "stats.projectCount": 1,
            "stats.taskCount": tasks.length
          }
        },
        { session }
      )
    })
  } finally {
    await session.endSession()
  }
}

// Pattern 2: Delete with cascade
async function deleteProject(orgId, projectId) {
  const session = client.startSession()
  
  try {
    await session.withTransaction(async () => {
      // 1. Count tasks
      const taskCount = await db.tasks.countDocuments({
        orgId,
        projectId
      }, { session })
      
      // 2. Delete tasks
      await db.tasks.deleteMany({
        orgId,
        projectId
      }, { session })
      
      // 3. Delete project
      await db.projects.deleteOne({
        orgId,
        projectId
      }, { session })
      
      // 4. Update organization stats
      await db.organizations.updateOne(
        { orgId },
        { 
          $inc: { 
            "stats.projectCount": -1,
            "stats.taskCount": -taskCount
          }
        },
        { session }
      )
    })
  } finally {
    await session.endSession()
  }
}

// Pattern 3: Move tasks between projects
async function moveTasks(orgId, taskIds, fromProjectId, toProjectId) {
  const session = client.startSession()
  
  try {
    await session.withTransaction(async () => {
      // 1. Update tasks
      await db.tasks.updateMany(
        { orgId, taskId: { $in: taskIds } },
        { $set: { projectId: toProjectId } },
        { session }
      )
      
      // 2. Update project task counts
      await db.projects.updateOne(
        { orgId, projectId: fromProjectId },
        { $inc: { taskCount: -taskIds.length } },
        { session }
      )
      
      await db.projects.updateOne(
        { orgId, projectId: toProjectId },
        { $inc: { taskCount: taskIds.length } },
        { session }
      )
    })
  } finally {
    await session.endSession()
  }
}
```

---

## 📊 Monitoring Architecture

### Metrics Collection

```javascript
// Application metrics
const metrics = {
  requests: {
    total: 0,
    byOrg: new Map(),
    byEndpoint: new Map()
  },
  responseTime: {
    p50: 0,
    p95: 0,
    p99: 0
  },
  errors: {
    total: 0,
    byType: new Map()
  }
}

// Middleware: Collect metrics
function metricsMiddleware(req, res, next) {
  const start = Date.now()
  
  res.on('finish', () => {
    const duration = Date.now() - start
    
    // Update metrics
    metrics.requests.total++
    
    const orgId = req.user?.orgId
    if (orgId) {
      const orgCount = metrics.requests.byOrg.get(orgId) || 0
      metrics.requests.byOrg.set(orgId, orgCount + 1)
    }
    
    const endpoint = `${req.method} ${req.route?.path}`
    const endpointCount = metrics.requests.byEndpoint.get(endpoint) || 0
    metrics.requests.byEndpoint.set(endpoint, endpointCount + 1)
    
    // Log slow requests
    if (duration > 1000) {
      console.warn(`Slow request: ${endpoint} took ${duration}ms`)
    }
  })
  
  next()
}
```

### Health Checks

```javascript
// Health check endpoint
app.get('/health', async (req, res) => {
  const health = {
    status: 'ok',
    timestamp: new Date(),
    checks: {}
  }
  
  // Check database connection
  try {
    await db.admin().ping()
    health.checks.database = 'ok'
  } catch (error) {
    health.status = 'error'
    health.checks.database = 'error'
  }
  
  // Check replica set status
  try {
    const status = await db.admin().command({ replSetGetStatus: 1 })
    const primary = status.members.find(m => m.stateStr === 'PRIMARY')
    health.checks.replicaSet = primary ? 'ok' : 'no_primary'
  } catch (error) {
    health.checks.replicaSet = 'error'
  }
  
  // Check sharding status
  try {
    const shardStatus = await db.admin().command({ listShards: 1 })
    health.checks.sharding = `${shardStatus.shards.length} shards`
  } catch (error) {
    health.checks.sharding = 'error'
  }
  
  res.status(health.status === 'ok' ? 200 : 503).json(health)
})
```

---

## 🚀 Deployment Architecture

### Environment Configuration

```
Development:
- Single mongod instance
- No sharding
- Minimal security
- Debug logging

Staging:
- 2-shard cluster
- 3-member replica sets
- Full security
- Performance testing

Production:
- 4+ shard cluster
- 3-member replica sets
- Full security + encryption
- Monitoring + alerting
- Automated backups
```

### Scaling Strategy

```
Phase 1: Single Replica Set (0-1000 orgs)
- 3-member replica set
- Vertical scaling

Phase 2: Initial Sharding (1000-5000 orgs)
- 2 shards
- 3-member replica sets per shard
- Horizontal scaling begins

Phase 3: Scale Out (5000-20000 orgs)
- 4-8 shards
- Add shards as needed
- Monitor chunk distribution

Phase 4: Enterprise Scale (20000+ orgs)
- 8+ shards
- Geographic distribution
- Advanced monitoring
```

---

## 📚 Technology Stack

```
Backend:
- Node.js 18+
- Express 4.x
- MongoDB Driver 6.x

Database:
- MongoDB 7.0+
- Sharded Cluster
- Replica Sets

Security:
- JWT (jsonwebtoken)
- bcrypt
- helmet
- express-rate-limit

Testing:
- Jest
- Supertest
- MongoDB Memory Server

Monitoring:
- Custom metrics
- Health checks
- Audit logging
```

---

**Document Version**: 1.0
**Last Updated**: 2025-01-19

