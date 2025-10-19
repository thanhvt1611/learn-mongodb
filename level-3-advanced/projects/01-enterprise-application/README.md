# Project 1: Enterprise Multi-Tenant Application

## 📋 Tổng Quan

Enterprise application với multi-tenant architecture, sharding, security, và transactions. Hệ thống quản lý nhiều organizations với data isolation hoàn toàn.

## 🎯 Mục Tiêu Học Tập

- ✅ Implement multi-tenant architecture
- ✅ Setup sharded cluster
- ✅ Implement data isolation strategies
- ✅ Use transactions cho data consistency
- ✅ Apply enterprise security practices
- ✅ Implement audit logging
- ✅ Performance optimization với sharding

## 🏗️ Kiến Trúc Hệ Thống

```
┌─────────────────────────────────────────────────────┐
│                  Application Layer                   │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐          │
│  │  API 1   │  │  API 2   │  │  API N   │          │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘          │
└───────┼─────────────┼─────────────┼────────────────┘
        │             │             │
        └─────────────┼─────────────┘
                      │
        ┌─────────────▼─────────────┐
        │      mongos (Router)       │
        └─────────────┬─────────────┘
                      │
        ┌─────────────┴─────────────┐
        │                           │
┌───────▼────────┐         ┌────────▼───────┐
│  Shard 1       │         │  Shard 2       │
│  (Org 1-500)   │         │  (Org 501-1000)│
│  ┌──────────┐  │         │  ┌──────────┐  │
│  │ Primary  │  │         │  │ Primary  │  │
│  └────┬─────┘  │         │  └────┬─────┘  │
│  ┌────▼─────┐  │         │  ┌────▼─────┐  │
│  │Secondary │  │         │  │Secondary │  │
│  └──────────┘  │         │  └──────────┘  │
└────────────────┘         └────────────────┘
```

## 📊 Data Model

### Multi-Tenant Strategy: Shared Database, Separate Collections

```javascript
// Organizations (tenant metadata)
{
  _id: ObjectId,
  orgId: "org_001",
  name: "Acme Corporation",
  plan: "enterprise",
  status: "active",
  settings: {
    maxUsers: 1000,
    features: ["analytics", "api", "sso"]
  },
  createdAt: ISODate,
  updatedAt: ISODate
}

// Users (per tenant)
{
  _id: ObjectId,
  orgId: "org_001",  // Tenant identifier
  userId: "user_001",
  email: "john@acme.com",
  role: "admin",
  permissions: ["read", "write", "delete"],
  profile: {
    firstName: "John",
    lastName: "Doe"
  },
  createdAt: ISODate
}

// Projects (per tenant)
{
  _id: ObjectId,
  orgId: "org_001",
  projectId: "proj_001",
  name: "Q1 Campaign",
  status: "active",
  team: ["user_001", "user_002"],
  budget: 50000,
  createdBy: "user_001",
  createdAt: ISODate
}

// Tasks (per tenant)
{
  _id: ObjectId,
  orgId: "org_001",
  projectId: "proj_001",
  taskId: "task_001",
  title: "Design mockups",
  assignedTo: "user_002",
  status: "in_progress",
  priority: "high",
  dueDate: ISODate,
  createdAt: ISODate
}

// Audit Logs (per tenant)
{
  _id: ObjectId,
  orgId: "org_001",
  userId: "user_001",
  action: "project.create",
  resource: "proj_001",
  details: {
    name: "Q1 Campaign",
    budget: 50000
  },
  ipAddress: "192.168.1.100",
  userAgent: "Mozilla/5.0...",
  timestamp: ISODate
}
```

## 🔑 Key Features

### 1. Multi-Tenant Data Isolation

```javascript
// All queries must include orgId
db.users.find({ orgId: "org_001", email: "john@acme.com" })

// Compound indexes for tenant isolation
db.users.createIndex({ orgId: 1, email: 1 })
db.projects.createIndex({ orgId: 1, status: 1 })
db.tasks.createIndex({ orgId: 1, projectId: 1 })
```

### 2. Sharding Strategy

```javascript
// Shard key: orgId (hashed for even distribution)
sh.shardCollection("enterprise.users", { orgId: "hashed" })
sh.shardCollection("enterprise.projects", { orgId: "hashed" })
sh.shardCollection("enterprise.tasks", { orgId: "hashed" })

// Benefits:
// - Even distribution across shards
// - Tenant data co-located on same shard
// - Horizontal scalability
```

### 3. Transactions for Data Consistency

```javascript
// Create project with initial tasks (atomic)
const session = client.startSession()

try {
  await session.withTransaction(async () => {
    // Create project
    await db.projects.insertOne({
      orgId: "org_001",
      projectId: "proj_001",
      name: "Q1 Campaign"
    }, { session })
    
    // Create initial tasks
    await db.tasks.insertMany([
      { orgId: "org_001", projectId: "proj_001", title: "Task 1" },
      { orgId: "org_001", projectId: "proj_001", title: "Task 2" }
    ], { session })
    
    // Update organization stats
    await db.organizations.updateOne(
      { orgId: "org_001" },
      { $inc: { projectCount: 1 } },
      { session }
    )
  })
} finally {
  await session.endSession()
}
```

### 4. Security Features

```javascript
// Role-based access control
const roles = {
  admin: ["read", "write", "delete", "manage_users"],
  manager: ["read", "write", "manage_projects"],
  member: ["read", "write"],
  viewer: ["read"]
}

// Field-level encryption for sensitive data
const encryptedFields = {
  fields: [
    {
      path: "profile.ssn",
      bsonType: "string",
      keyId: [UUID("...")]
    }
  ]
}

// Audit logging for all operations
function logAudit(orgId, userId, action, resource, details) {
  db.auditLogs.insertOne({
    orgId,
    userId,
    action,
    resource,
    details,
    timestamp: new Date()
  })
}
```

### 5. Performance Optimization

```javascript
// Covering indexes for common queries
db.users.createIndex({ 
  orgId: 1, 
  email: 1, 
  role: 1, 
  status: 1 
})

// Partial indexes for active data
db.projects.createIndex(
  { orgId: 1, status: 1 },
  { partialFilterExpression: { status: "active" } }
)

// TTL index for temporary data
db.sessions.createIndex(
  { lastActivity: 1 },
  { expireAfterSeconds: 3600 }
)
```

## 🚀 API Endpoints

### Organizations

```
POST   /api/organizations          - Create organization
GET    /api/organizations/:orgId   - Get organization
PUT    /api/organizations/:orgId   - Update organization
DELETE /api/organizations/:orgId   - Delete organization
GET    /api/organizations/:orgId/stats - Get statistics
```

### Users

```
POST   /api/:orgId/users           - Create user
GET    /api/:orgId/users           - List users
GET    /api/:orgId/users/:userId   - Get user
PUT    /api/:orgId/users/:userId   - Update user
DELETE /api/:orgId/users/:userId   - Delete user
```

### Projects

```
POST   /api/:orgId/projects        - Create project
GET    /api/:orgId/projects        - List projects
GET    /api/:orgId/projects/:projectId - Get project
PUT    /api/:orgId/projects/:projectId - Update project
DELETE /api/:orgId/projects/:projectId - Delete project
```

### Tasks

```
POST   /api/:orgId/projects/:projectId/tasks - Create task
GET    /api/:orgId/projects/:projectId/tasks - List tasks
PUT    /api/:orgId/tasks/:taskId             - Update task
DELETE /api/:orgId/tasks/:taskId             - Delete task
```

### Audit Logs

```
GET    /api/:orgId/audit-logs      - List audit logs
GET    /api/:orgId/audit-logs/export - Export audit logs
```

## 📦 Tech Stack

- **Database**: MongoDB 7.0+ (Sharded Cluster)
- **Backend**: Node.js + Express
- **Authentication**: JWT + bcrypt
- **Validation**: Joi
- **Testing**: Jest
- **Monitoring**: Custom monitoring scripts

## 🔧 Setup Instructions

### 1. Setup Sharded Cluster

```bash
# See scripts/setup-sharded-cluster.sh
./scripts/setup-sharded-cluster.sh
```

### 2. Initialize Database

```bash
# See scripts/init-database.js
node scripts/init-database.js
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment

```bash
cp .env.example .env
# Edit .env with your configuration
```

### 5. Start Application

```bash
npm start
```

## 🧪 Testing

```bash
# Run all tests
npm test

# Run specific test suite
npm test -- users.test.js

# Run with coverage
npm run test:coverage
```

## 📈 Performance Benchmarks

### Target Metrics

```
- Response time: < 100ms (p95)
- Throughput: 10,000 requests/second
- Concurrent users: 100,000+
- Organizations: 10,000+
- Data per org: 1GB average
```

### Load Testing

```bash
# See scripts/load-test.js
node scripts/load-test.js
```

## 🔒 Security Checklist

```
✅ Authentication enabled
✅ TLS/SSL configured
✅ Role-based access control
✅ Data isolation per tenant
✅ Audit logging enabled
✅ Input validation
✅ Rate limiting
✅ SQL injection prevention
✅ XSS protection
✅ CSRF protection
```

## 📊 Monitoring

### Key Metrics

```
- Request rate per organization
- Response time per endpoint
- Error rate
- Database operations per second
- Shard distribution
- Replication lag
- Connection pool usage
```

### Dashboards

```bash
# Real-time monitoring
node scripts/monitor.js

# Generate reports
node scripts/generate-report.js
```

## 🎓 Learning Outcomes

After completing this project, you will understand:

1. **Multi-Tenant Architecture**
   - Data isolation strategies
   - Tenant routing
   - Resource allocation

2. **Sharding**
   - Shard key selection
   - Data distribution
   - Query routing

3. **Transactions**
   - Multi-document transactions
   - Session management
   - Error handling

4. **Security**
   - Authentication & authorization
   - Data encryption
   - Audit logging

5. **Performance**
   - Index optimization
   - Query optimization
   - Caching strategies

## 📚 Additional Resources

- [MongoDB Multi-Tenancy](https://www.mongodb.com/docs/manual/core/multi-tenancy/)
- [Sharding Best Practices](https://www.mongodb.com/docs/manual/sharding/)
- [Transactions Guide](https://www.mongodb.com/docs/manual/core/transactions/)
- [Security Checklist](https://www.mongodb.com/docs/manual/administration/security-checklist/)

## 🎯 Next Steps

1. Complete the implementation
2. Run all tests
3. Perform load testing
4. Deploy to staging
5. Monitor performance
6. Move to Project 2: High-Traffic Platform

---

**Estimated Time**: 3-4 days
**Difficulty**: ⭐⭐⭐ Advanced
**Prerequisites**: Level 3 Modules 1-6 completed

