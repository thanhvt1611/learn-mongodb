# Module 3.5: Advanced Indexing - Practice

## 🎯 Mục Tiêu

Trong bài thực hành này, bạn sẽ:
- ✅ Create và test sparse indexes
- ✅ Implement partial indexes
- ✅ Setup TTL indexes
- ✅ Use wildcard indexes
- ✅ Optimize indexes với ESR rule
- ✅ Create covering indexes
- ✅ Monitor index usage

---

## 1. Setup Test Environment

### 1.1 Create Test Data

```javascript
mongosh --port 27017

use advancedIndexing

// Users collection (with optional fields)
for (let i = 1; i <= 1000; i++) {
  const doc = {
    userId: i,
    username: `user${i}`,
    email: `user${i}@example.com`,
    status: ["active", "inactive", "suspended"][i % 3],
    age: Math.floor(Math.random() * 50) + 18,
    country: ["Vietnam", "USA", "UK", "Japan"][i % 4],
    createdAt: new Date()
  }
  
  // Optional fields (only for some users)
  if (i % 2 === 0) {
    doc.phone = `090${String(i).padStart(7, '0')}`
  }
  
  if (i % 3 === 0) {
    doc.ssn = `SSN-${String(i).padStart(6, '0')}`
  }
  
  db.users.insertOne(doc)
}

print("Users created:", db.users.countDocuments())
```

---

## 2. Sparse Indexes

### 2.1 Create Sparse Index

```javascript
// Check documents with/without phone
db.users.countDocuments({ phone: { $exists: true } })   // 500
db.users.countDocuments({ phone: { $exists: false } })  // 500

// Create regular index
db.users.createIndex({ phone: 1 })

// Check index size
db.users.stats().indexSizes
// phone_1: includes all 1000 documents (with null for missing)

// Drop regular index
db.users.dropIndex("phone_1")

// Create sparse index
db.users.createIndex({ phone: 1 }, { sparse: true })

// Check index size (should be smaller)
db.users.stats().indexSizes
// phone_1: includes only 500 documents (with phone field)
```

### 2.2 Test Sparse Index Behavior

```javascript
// Query with phone filter: uses sparse index
db.users.find({ phone: "0900000002" }).explain("executionStats")
// Check: stage: "IXSCAN", indexName: "phone_1"

// Query without phone filter: may not use sparse index
db.users.find().explain("executionStats")
// Check: may use COLLSCAN

// Query for missing phone: doesn't use sparse index
db.users.find({ phone: { $exists: false } }).explain("executionStats")
// Check: uses COLLSCAN (sparse index doesn't include null values)

// Count with sparse index
db.users.find({ phone: { $exists: true } }).count()  // 500
```

---

## 3. Partial Indexes

### 3.1 Create Partial Index

```javascript
// Scenario: Index only active users
// Most queries filter by status: "active"

// Create partial index
db.users.createIndex(
  { email: 1 },
  {
    partialFilterExpression: {
      status: "active"
    }
  }
)

// Check index size
db.users.stats().indexSizes
// email_1: smaller than full index (only ~333 documents)
```

### 3.2 Test Partial Index Usage

```javascript
// ✅ Uses partial index (includes status: "active")
db.users.find({
  email: "user3@example.com",
  status: "active"
}).explain("executionStats")
// Check: stage: "IXSCAN", indexName: "email_1"

// ❌ Doesn't use partial index (missing status filter)
db.users.find({
  email: "user3@example.com"
}).explain("executionStats")
// Check: stage: "COLLSCAN"

// ✅ Uses partial index (filter is superset)
db.users.find({
  email: "user3@example.com",
  status: "active",
  age: { $gt: 25 }
}).explain("executionStats")
// Check: stage: "IXSCAN"
```

### 3.3 Partial Index for High-Value Data

```javascript
// Create orders collection
for (let i = 1; i <= 10000; i++) {
  db.orders.insertOne({
    orderId: i,
    userId: Math.floor(Math.random() * 1000) + 1,
    amount: Math.floor(Math.random() * 10000) + 10,
    status: ["pending", "completed", "cancelled"][i % 3],
    orderDate: new Date(2025, 0, Math.floor(Math.random() * 30) + 1)
  })
}

// Index only high-value orders (> $5000)
db.orders.createIndex(
  { orderDate: 1 },
  {
    partialFilterExpression: {
      amount: { $gt: 5000 }
    }
  }
)

// Query high-value orders
db.orders.find({
  orderDate: { $gte: new Date(2025, 0, 15) },
  amount: { $gt: 5000 }
}).explain("executionStats")
// Uses partial index
```

---

## 4. TTL Indexes

### 4.1 Session Management with TTL

```javascript
// Create sessions collection
db.sessions.insertMany([
  {
    sessionId: "sess1",
    userId: 1,
    data: { cart: ["item1", "item2"] },
    lastActivity: new Date()
  },
  {
    sessionId: "sess2",
    userId: 2,
    data: { cart: ["item3"] },
    lastActivity: new Date()
  }
])

// Create TTL index (expire after 30 minutes of inactivity)
db.sessions.createIndex(
  { lastActivity: 1 },
  { expireAfterSeconds: 1800 }  // 30 minutes
)

// Check TTL index
db.sessions.getIndexes()

// Sessions will be automatically deleted 30 minutes after lastActivity
```

### 4.2 Temporary Data with TTL

```javascript
// Create temp data collection
db.tempData.insertOne({
  data: "temporary data",
  createdAt: new Date()
})

// Create TTL index (expire after 1 hour)
db.tempData.createIndex(
  { createdAt: 1 },
  { expireAfterSeconds: 3600 }
)

// Document will be deleted ~1 hour after creation
```

### 4.3 Log Retention with TTL

```javascript
// Create logs collection
for (let i = 0; i < 100; i++) {
  db.logs.insertOne({
    level: ["info", "warning", "error"][i % 3],
    message: `Log message ${i}`,
    timestamp: new Date(Date.now() - i * 60000)  // Spread over time
  })
}

// Create TTL index (keep logs for 7 days)
db.logs.createIndex(
  { timestamp: 1 },
  { expireAfterSeconds: 604800 }  // 7 days
)

// Logs older than 7 days will be automatically deleted
```

### 4.4 Expire at Specific Time

```javascript
// Create events collection
db.events.insertOne({
  name: "Flash Sale",
  description: "50% off all items",
  expireAt: new Date("2025-01-20T23:59:59Z")
})

// Create TTL index (expire at specific time)
db.events.createIndex(
  { expireAt: 1 },
  { expireAfterSeconds: 0 }
)

// Document will be deleted at expireAt time
```

---

## 5. Wildcard Indexes

### 5.1 Dynamic Schema with Wildcard Index

```javascript
// Create products with dynamic attributes
db.products.insertMany([
  {
    productId: 1,
    name: "Laptop",
    category: "Electronics",
    specs: {
      brand: "Dell",
      cpu: "Intel i7",
      ram: "16GB",
      storage: "512GB SSD"
    }
  },
  {
    productId: 2,
    name: "T-Shirt",
    category: "Clothing",
    specs: {
      brand: "Nike",
      size: "L",
      color: "Blue",
      material: "Cotton"
    }
  },
  {
    productId: 3,
    name: "Book",
    category: "Books",
    specs: {
      author: "John Doe",
      pages: 300,
      publisher: "ABC Publishing",
      isbn: "123-456-789"
    }
  }
])

// Create wildcard index on specs
db.products.createIndex({ "specs.$**": 1 })

// Now can query any field in specs
db.products.find({ "specs.brand": "Dell" })
db.products.find({ "specs.size": "L" })
db.products.find({ "specs.author": "John Doe" })

// All queries use wildcard index
```

### 5.2 Wildcard Index with Projection

```javascript
// Create wildcard index with specific fields
db.products.createIndex(
  { "specs.$**": 1 },
  {
    wildcardProjection: {
      "specs.brand": 1,
      "specs.price": 1
    }
  }
)

// Only specs.brand and specs.price are indexed
// Other fields in specs are not indexed
```

---

## 6. Index Optimization with ESR Rule

### 6.1 ESR Rule Example

```javascript
// Query: Find active users in Vietnam, sorted by name, age > 25
db.users.find({
  status: "active",     // Equality
  country: "Vietnam",   // Equality
  age: { $gt: 25 }      // Range
}).sort({ username: 1 }) // Sort

// ❌ Bad index (wrong order)
db.users.createIndex({ age: 1, status: 1, country: 1, username: 1 })

// ✅ Good index (ESR order)
db.users.createIndex({ 
  status: 1,      // Equality
  country: 1,     // Equality
  username: 1,    // Sort
  age: 1          // Range
})

// Test performance
db.users.find({
  status: "active",
  country: "Vietnam",
  age: { $gt: 25 }
}).sort({ username: 1 }).explain("executionStats")

// Check: executionTimeMillis should be low
```

### 6.2 Compare Index Performance

```javascript
// Create test query
const testQuery = () => {
  return db.users.find({
    status: "active",
    country: "Vietnam",
    age: { $gt: 25 }
  }).sort({ username: 1 })
}

// Test without index
db.users.dropIndexes()
const result1 = testQuery().explain("executionStats")
print("Without index:", result1.executionStats.executionTimeMillis, "ms")

// Test with bad index
db.users.createIndex({ age: 1, status: 1, country: 1, username: 1 })
const result2 = testQuery().explain("executionStats")
print("Bad index:", result2.executionStats.executionTimeMillis, "ms")

// Test with good index (ESR)
db.users.dropIndexes()
db.users.createIndex({ status: 1, country: 1, username: 1, age: 1 })
const result3 = testQuery().explain("executionStats")
print("Good index (ESR):", result3.executionStats.executionTimeMillis, "ms")
```

---

## 7. Covering Indexes

### 7.1 Create Covering Index

```javascript
// Query: Get name and age by email
db.users.find(
  { email: "user100@example.com" },
  { username: 1, age: 1, _id: 0 }
)

// Create covering index (includes all queried fields)
db.users.createIndex({ email: 1, username: 1, age: 1 })

// Test covering index
const explain = db.users.find(
  { email: "user100@example.com" },
  { username: 1, age: 1, _id: 0 }
).explain("executionStats")

// Check for PROJECTION_COVERED stage
print("Total docs examined:", explain.executionStats.totalDocsExamined)
// Should be 0 (query satisfied entirely from index)
```

### 7.2 Verify Covering Index

```javascript
// Query with covering index
db.users.find(
  { email: "user100@example.com" },
  { username: 1, age: 1, _id: 0 }
).explain("executionStats")

// Look for:
// - stage: "IXSCAN"
// - totalDocsExamined: 0
// - executionStages contains "PROJECTION_COVERED"

// Query without covering (includes _id)
db.users.find(
  { email: "user100@example.com" },
  { username: 1, age: 1 }  // _id included by default
).explain("executionStats")

// totalDocsExamined: 1 (needs to fetch document for _id)
```

---

## 8. Index Usage Analysis

### 8.1 Monitor Index Usage

```javascript
// Get index statistics
db.users.aggregate([
  { $indexStats: {} }
])

// Output shows:
// - name: index name
// - accesses.ops: number of operations using this index
// - accesses.since: when tracking started

// Find unused indexes
db.users.aggregate([
  { $indexStats: {} },
  { $match: { "accesses.ops": 0 } }
])
```

### 8.2 Analyze Query Performance

```javascript
// Create analysis function
function analyzeQuery(collection, query, projection) {
  const explain = db[collection].find(query, projection || {}).explain("executionStats")
  
  print("\n=== Query Analysis ===")
  print("Collection:", collection)
  print("Query:", JSON.stringify(query))
  
  const stats = explain.executionStats
  print("\nExecution Stats:")
  print("  Time:", stats.executionTimeMillis, "ms")
  print("  Docs examined:", stats.totalDocsExamined)
  print("  Docs returned:", stats.nReturned)
  print("  Index used:", stats.executionStages.indexName || "None")
  
  // Calculate efficiency
  const efficiency = stats.nReturned / (stats.totalDocsExamined || 1)
  print("  Efficiency:", (efficiency * 100).toFixed(2), "%")
  
  // Recommendations
  if (stats.executionStages.stage === "COLLSCAN") {
    print("\n⚠️  WARNING: Collection scan detected!")
    print("   Consider creating an index")
  }
  
  if (efficiency < 0.5) {
    print("\n⚠️  WARNING: Low efficiency!")
    print("   Index may not be optimal")
  }
  
  if (stats.totalDocsExamined === 0) {
    print("\n✅ EXCELLENT: Covering index used!")
  }
}

// Test analysis
analyzeQuery("users", { email: "user100@example.com" }, { username: 1, age: 1, _id: 0 })
```

---

## 9. Index Maintenance

### 9.1 List All Indexes

```javascript
// List indexes for collection
db.users.getIndexes()

// List indexes for all collections
db.getCollectionNames().forEach(collName => {
  print(`\n=== ${collName} ===`)
  db[collName].getIndexes().forEach(idx => {
    print(`  ${idx.name}: ${JSON.stringify(idx.key)}`)
  })
})
```

### 9.2 Drop Unused Indexes

```javascript
// Find and drop unused indexes
db.users.aggregate([
  { $indexStats: {} },
  { $match: { "accesses.ops": 0 } }
]).forEach(idx => {
  if (idx.name !== "_id_") {  // Don't drop _id index
    print("Dropping unused index:", idx.name)
    db.users.dropIndex(idx.name)
  }
})
```

### 9.3 Rebuild Indexes

```javascript
// Rebuild all indexes (use with caution in production)
db.users.reIndex()

// Or rebuild specific index
db.users.dropIndex("email_1")
db.users.createIndex({ email: 1 })
```

---

## 10. Index Performance Testing

### 10.1 Benchmark Index Performance

```javascript
// Create benchmark function
function benchmarkIndex(collection, query, indexDef) {
  // Drop all indexes except _id
  db[collection].dropIndexes()
  
  // Test without index
  const start1 = new Date()
  db[collection].find(query).toArray()
  const time1 = new Date() - start1
  
  // Create index
  db[collection].createIndex(indexDef)
  
  // Test with index
  const start2 = new Date()
  db[collection].find(query).toArray()
  const time2 = new Date() - start2
  
  // Results
  print("\n=== Benchmark Results ===")
  print("Without index:", time1, "ms")
  print("With index:", time2, "ms")
  print("Improvement:", ((time1 - time2) / time1 * 100).toFixed(2), "%")
}

// Test
benchmarkIndex("users", { status: "active", age: { $gt: 30 } }, { status: 1, age: 1 })
```

### 10.2 Compare Multiple Index Strategies

```javascript
// Test different index strategies
function compareIndexes(collection, query, indexes) {
  const results = []
  
  indexes.forEach(idx => {
    // Drop all indexes
    db[collection].dropIndexes()
    
    // Create index
    db[collection].createIndex(idx.def, idx.options || {})
    
    // Test query
    const explain = db[collection].find(query).explain("executionStats")
    
    results.push({
      name: idx.name,
      time: explain.executionStats.executionTimeMillis,
      docsExamined: explain.executionStats.totalDocsExamined
    })
  })
  
  // Print results
  print("\n=== Index Comparison ===")
  results.forEach(r => {
    print(`${r.name}:`)
    print(`  Time: ${r.time} ms`)
    print(`  Docs examined: ${r.docsExamined}`)
  })
}

// Test
compareIndexes("users", 
  { status: "active", country: "Vietnam", age: { $gt: 25 } },
  [
    { name: "Single field", def: { status: 1 } },
    { name: "Compound (bad order)", def: { age: 1, status: 1, country: 1 } },
    { name: "Compound (ESR)", def: { status: 1, country: 1, age: 1 } }
  ]
)
```

---

## 📝 Tóm Tắt

### Index Types Created

```javascript
// Sparse
db.collection.createIndex({ field: 1 }, { sparse: true })

// Partial
db.collection.createIndex(
  { field: 1 },
  { partialFilterExpression: { status: "active" } }
)

// TTL
db.collection.createIndex(
  { timestamp: 1 },
  { expireAfterSeconds: 3600 }
)

// Wildcard
db.collection.createIndex({ "field.$**": 1 })

// Covering
db.collection.createIndex({ field1: 1, field2: 1, field3: 1 })
```

### Optimization Techniques

```
1. ESR Rule: Equality → Sort → Range
2. Covering indexes: Include all queried fields
3. Partial indexes: Index subset of documents
4. Monitor usage: Drop unused indexes
5. Benchmark: Test before deploying
```

### Analysis Commands

```javascript
// Index stats
db.collection.aggregate([{ $indexStats: {} }])

// Query analysis
db.collection.find({...}).explain("executionStats")

// Index sizes
db.collection.stats().indexSizes
```

---

**Next:** [03-exercises.md](./03-exercises.md) - Indexing exercises

