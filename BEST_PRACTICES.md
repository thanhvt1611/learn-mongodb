# 🏆 MongoDB Best Practices - Tổng Hợp

Tổng hợp best practices cho MongoDB từ cơ bản đến production-ready.

## 🔐 Security Best Practices

### Authentication & Authorization
```javascript
// ✅ GOOD: Enable authentication
mongod --auth

// ✅ GOOD: Use strong passwords
db.createUser({
  user: "appUser",
  pwd: "strongPassword123!@#",
  roles: ["readWrite"]
})

// ❌ BAD: Weak passwords
db.createUser({
  user: "user",
  pwd: "123456",
  roles: ["root"]
})
```

### Encryption
- **At-rest:** Enable encryption at rest for sensitive data
- **In-transit:** Use TLS/SSL for all connections
- **Application-level:** Encrypt sensitive fields before storing

### RBAC (Role-Based Access Control)
```javascript
// ✅ GOOD: Principle of least privilege
db.createRole({
  role: "readOnlyUser",
  privileges: [{
    resource: { db: "myapp", collection: "users" },
    actions: ["find"]
  }],
  roles: []
})

// ❌ BAD: Excessive permissions
db.createUser({
  user: "appUser",
  pwd: "password",
  roles: ["root"]  // Too much access
})
```

### Audit Logging
- Enable audit logging for compliance
- Monitor and alert on suspicious activities
- Regularly review audit logs

---

## ⚡ Performance Best Practices

### Indexing Strategy
```javascript
// ✅ GOOD: Create indexes for frequently queried fields
db.users.createIndex({ email: 1 })
db.users.createIndex({ createdAt: -1 })
db.users.createIndex({ email: 1, status: 1 })  // Compound index

// ❌ BAD: Too many indexes
db.users.createIndex({ field1: 1 })
db.users.createIndex({ field2: 1 })
db.users.createIndex({ field3: 1 })
// ... creates overhead
```

### Query Optimization
```javascript
// ✅ GOOD: Use projection to limit fields
db.users.find({ status: "active" }, { name: 1, email: 1 })

// ✅ GOOD: Use $match early in aggregation
db.users.aggregate([
  { $match: { status: "active" } },
  { $group: { _id: "$role", count: { $sum: 1 } } }
])

// ❌ BAD: Retrieve all fields
db.users.find({ status: "active" })

// ❌ BAD: $match at the end
db.users.aggregate([
  { $group: { _id: "$role", count: { $sum: 1 } } },
  { $match: { status: "active" } }
])
```

### Bulk Operations
```javascript
// ✅ GOOD: Use bulk operations for multiple writes
const bulk = db.users.initializeUnorderedBulkOp()
bulk.insert({ name: "User1" })
bulk.insert({ name: "User2" })
bulk.execute()

// ❌ BAD: Individual inserts
db.users.insertOne({ name: "User1" })
db.users.insertOne({ name: "User2" })
```

### Connection Pooling
- Use connection pooling to reuse connections
- Set appropriate pool size based on workload
- Monitor connection usage

---

## 📊 Schema Design Best Practices

### Embedding vs Referencing
```javascript
// ✅ GOOD: Embed for frequently accessed related data
{
  _id: ObjectId,
  name: "John",
  address: {
    street: "123 Main St",
    city: "NYC",
    zip: "10001"
  }
}

// ✅ GOOD: Reference for large or frequently updated data
{
  _id: ObjectId,
  name: "John",
  addressId: ObjectId("...")
}

// ❌ BAD: Embed large arrays that grow unbounded
{
  _id: ObjectId,
  name: "John",
  comments: [/* 1 million comments */]  // Document size limit
}
```

### Document Size
- Keep documents under 16MB (BSON limit)
- Avoid unbounded array growth
- Use references for large related data

### Field Naming
```javascript
// ✅ GOOD: Descriptive, consistent naming
{
  userId: ObjectId,
  userName: "john_doe",
  createdAt: ISODate,
  updatedAt: ISODate
}

// ❌ BAD: Inconsistent naming
{
  uid: ObjectId,
  name: "john_doe",
  created: ISODate,
  modified: ISODate
}
```

---

## 🔄 Data Consistency Best Practices

### Transactions
```javascript
// ✅ GOOD: Use transactions for multi-document operations
const session = db.getMongo().startSession()
session.startTransaction()
try {
  db.accounts.updateOne({ _id: 1 }, { $inc: { balance: -100 } }, { session })
  db.accounts.updateOne({ _id: 2 }, { $inc: { balance: 100 } }, { session })
  session.commitTransaction()
} catch (error) {
  session.abortTransaction()
}
```

### Validation
```javascript
// ✅ GOOD: Enable schema validation
db.createCollection("users", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["email", "name"],
      properties: {
        email: { bsonType: "string" },
        name: { bsonType: "string" },
        age: { bsonType: "int", minimum: 0 }
      }
    }
  }
})
```

---

## 📈 Monitoring & Maintenance

### Key Metrics to Monitor
- Query performance (slow queries)
- Index usage and efficiency
- Replication lag
- Memory and disk usage
- Connection count
- Lock contention

### Regular Maintenance
- Monitor slow query log
- Rebuild indexes periodically
- Analyze query patterns
- Update statistics
- Review and optimize queries

### Backup Strategy
- Regular automated backups
- Test restore procedures
- Keep backups in multiple locations
- Document recovery procedures
- Monitor backup completion

---

## 🚀 Production Deployment Best Practices

### High Availability
- Use replica sets (minimum 3 nodes)
- Configure automatic failover
- Monitor replica set health
- Test failover procedures

### Scalability
- Use sharding for large datasets
- Choose appropriate shard key
- Monitor shard distribution
- Plan for growth

### Deployment
- Use configuration management
- Automate deployment process
- Test in staging environment
- Plan rollback procedures
- Monitor after deployment

---

## 🛡️ Common Pitfalls to Avoid

❌ **Don't:**
- Use weak passwords
- Skip authentication
- Create too many indexes
- Embed unbounded arrays
- Ignore monitoring
- Skip backups
- Use default configurations in production
- Ignore replication lag
- Store sensitive data unencrypted
- Forget to test disaster recovery

✅ **Do:**
- Use strong authentication
- Plan indexing strategy
- Monitor performance
- Regular backups
- Test recovery procedures
- Use replica sets
- Enable encryption
- Document procedures
- Review security regularly
- Plan for growth

---

## 📚 Additional Resources

- [MongoDB Security Checklist](https://docs.mongodb.com/manual/security/)
- [MongoDB Performance Best Practices](https://docs.mongodb.com/manual/administration/analyzing-mongodb-performance/)
- [MongoDB Schema Design](https://docs.mongodb.com/manual/core/data-model-design/)
- [MongoDB Replication](https://docs.mongodb.com/manual/replication/)
- [MongoDB Sharding](https://docs.mongodb.com/manual/sharding/)

---

**Áp dụng những best practices này để xây dựng MongoDB systems an toàn, hiệu quả, và scalable! 🎯**

