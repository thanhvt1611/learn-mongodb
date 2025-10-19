# Module 3.5: Advanced Indexing - Exercises

## 📚 Hướng Dẫn

Hoàn thành các bài tập sau để thực hành advanced indexing. Mỗi bài tập có:
- ✅ Yêu cầu
- 💡 Gợi ý
- ✔️ Đáp án

---

## Exercise 1: Sparse vs Regular Index (⭐)

### Yêu cầu

1. Create collection `employees` với 1000 documents
2. Field `phone` chỉ có trong 40% documents
3. Create regular index và sparse index trên `phone`
4. Compare index sizes
5. Test query behavior với cả hai indexes

### Đáp án

<details>
<summary>Xem đáp án</summary>

```javascript
mongosh --port 27017

use indexExercises

// 1. Create employees collection
for (let i = 1; i <= 1000; i++) {
  const doc = {
    employeeId: i,
    name: `Employee ${i}`,
    email: `emp${i}@company.com`,
    department: ["IT", "HR", "Sales", "Marketing"][i % 4]
  }
  
  // Only 40% have phone
  if (i % 10 < 4) {
    doc.phone = `090${String(i).padStart(7, '0')}`
  }
  
  db.employees.insertOne(doc)
}

// Verify
print("Total employees:", db.employees.countDocuments())
print("With phone:", db.employees.countDocuments({ phone: { $exists: true } }))
print("Without phone:", db.employees.countDocuments({ phone: { $exists: false } }))

// 2. Create regular index
db.employees.createIndex({ phone: 1 })

// Check size
const stats1 = db.employees.stats()
print("\nRegular index size:", stats1.indexSizes.phone_1)

// 3. Drop and create sparse index
db.employees.dropIndex("phone_1")
db.employees.createIndex({ phone: 1 }, { sparse: true })

// Check size
const stats2 = db.employees.stats()
print("Sparse index size:", stats2.indexSizes.phone_1)

// 4. Compare
print("\nSize reduction:", 
  ((stats1.indexSizes.phone_1 - stats2.indexSizes.phone_1) / stats1.indexSizes.phone_1 * 100).toFixed(2),
  "%"
)

// 5. Test query behavior

// Query with phone (uses sparse index)
print("\n=== Query with phone ===")
db.employees.find({ phone: "0900000001" }).explain("executionStats")

// Query without phone filter (may not use sparse index)
print("\n=== Query without phone filter ===")
db.employees.find({ department: "IT" }).explain("executionStats")

// Query for missing phone (doesn't use sparse index)
print("\n=== Query for missing phone ===")
db.employees.find({ phone: { $exists: false } }).explain("executionStats")
```

</details>

---

## Exercise 2: Partial Index Optimization (⭐⭐)

### Yêu cầu

Tạo e-commerce system với partial indexes:

1. Create `products` collection (10,000 products)
2. 80% products are `status: "active"`, 20% are `status: "inactive"`
3. Create partial index chỉ cho active products
4. Create partial index cho high-value products (price > $500)
5. Test query performance và index usage

### Đáp án

<details>
<summary>Xem đáp án</summary>

```javascript
mongosh --port 27017

use indexExercises

// 1. Create products collection
for (let i = 1; i <= 10000; i++) {
  db.products.insertOne({
    productId: i,
    name: `Product ${i}`,
    category: ["Electronics", "Clothing", "Books", "Home"][i % 4],
    price: Math.floor(Math.random() * 1000) + 10,
    status: i % 5 === 0 ? "inactive" : "active",  // 80% active
    stock: Math.floor(Math.random() * 100),
    createdAt: new Date()
  })
}

// Verify distribution
print("Total products:", db.products.countDocuments())
print("Active:", db.products.countDocuments({ status: "active" }))
print("Inactive:", db.products.countDocuments({ status: "inactive" }))
print("High-value (>$500):", db.products.countDocuments({ price: { $gt: 500 } }))

// 2. Create partial index for active products
db.products.createIndex(
  { name: 1 },
  {
    partialFilterExpression: {
      status: "active"
    }
  }
)

// 3. Create partial index for high-value products
db.products.createIndex(
  { category: 1, price: 1 },
  {
    partialFilterExpression: {
      price: { $gt: 500 }
    }
  }
)

// 4. Check index sizes
print("\n=== Index Sizes ===")
const stats = db.products.stats()
Object.keys(stats.indexSizes).forEach(idx => {
  print(`${idx}: ${stats.indexSizes[idx]} bytes`)
})

// 5. Test queries

// Query 1: Active product by name (uses partial index)
print("\n=== Query 1: Active product ===")
const explain1 = db.products.find({
  name: "Product 100",
  status: "active"
}).explain("executionStats")

print("Uses index:", explain1.executionStats.executionStages.indexName)
print("Docs examined:", explain1.executionStats.totalDocsExamined)

// Query 2: Product by name without status (doesn't use partial index)
print("\n=== Query 2: Product without status filter ===")
const explain2 = db.products.find({
  name: "Product 100"
}).explain("executionStats")

print("Stage:", explain2.executionStats.executionStages.stage)

// Query 3: High-value products by category (uses partial index)
print("\n=== Query 3: High-value products ===")
const explain3 = db.products.find({
  category: "Electronics",
  price: { $gt: 500 }
}).explain("executionStats")

print("Uses index:", explain3.executionStats.executionStages.indexName)
print("Docs examined:", explain3.executionStats.totalDocsExamined)

// 6. Performance comparison

// Without partial index
db.products.dropIndex("name_1")
db.products.createIndex({ name: 1 })  // Regular index

const fullIndexSize = db.products.stats().indexSizes.name_1

// With partial index
db.products.dropIndex("name_1")
db.products.createIndex(
  { name: 1 },
  { partialFilterExpression: { status: "active" } }
)

const partialIndexSize = db.products.stats().indexSizes.name_1

print("\n=== Index Size Comparison ===")
print("Full index:", fullIndexSize, "bytes")
print("Partial index:", partialIndexSize, "bytes")
print("Savings:", ((fullIndexSize - partialIndexSize) / fullIndexSize * 100).toFixed(2), "%")
```

</details>

---

## Exercise 3: TTL Index for Session Management (⭐⭐)

### Yêu cầu

Implement session management system với TTL indexes:

1. Create `sessions` collection
2. Setup TTL index (expire after 30 minutes)
3. Create `loginHistory` với TTL (keep for 90 days)
4. Test TTL behavior (simulate time passage)
5. Monitor TTL deletions

### Đáp án

<details>
<summary>Xem đáp án</summary>

```javascript
mongosh --port 27017

use indexExercises

// 1. Create sessions collection
db.sessions.insertMany([
  {
    sessionId: "sess_001",
    userId: 1,
    data: { cart: ["item1", "item2"] },
    lastActivity: new Date()
  },
  {
    sessionId: "sess_002",
    userId: 2,
    data: { cart: ["item3"] },
    lastActivity: new Date(Date.now() - 35 * 60 * 1000)  // 35 minutes ago
  },
  {
    sessionId: "sess_003",
    userId: 3,
    data: { cart: [] },
    lastActivity: new Date(Date.now() - 25 * 60 * 1000)  // 25 minutes ago
  }
])

// 2. Create TTL index (30 minutes)
db.sessions.createIndex(
  { lastActivity: 1 },
  { expireAfterSeconds: 1800 }  // 30 minutes
)

print("Sessions created:", db.sessions.countDocuments())
print("TTL index created")

// 3. Create login history with TTL (90 days)
for (let i = 0; i < 100; i++) {
  db.loginHistory.insertOne({
    userId: Math.floor(Math.random() * 10) + 1,
    loginTime: new Date(Date.now() - i * 24 * 60 * 60 * 1000),  // Spread over days
    ipAddress: `192.168.1.${Math.floor(Math.random() * 255)}`,
    userAgent: "Mozilla/5.0"
  })
}

// Create TTL index (90 days)
db.loginHistory.createIndex(
  { loginTime: 1 },
  { expireAfterSeconds: 7776000 }  // 90 days
)

print("Login history created:", db.loginHistory.countDocuments())

// 4. Check TTL index info
print("\n=== TTL Indexes ===")
db.sessions.getIndexes().forEach(idx => {
  if (idx.expireAfterSeconds !== undefined) {
    print("Collection: sessions")
    print("  Field:", Object.keys(idx.key)[0])
    print("  Expire after:", idx.expireAfterSeconds, "seconds")
    print("  =", Math.floor(idx.expireAfterSeconds / 60), "minutes")
  }
})

db.loginHistory.getIndexes().forEach(idx => {
  if (idx.expireAfterSeconds !== undefined) {
    print("Collection: loginHistory")
    print("  Field:", Object.keys(idx.key)[0])
    print("  Expire after:", idx.expireAfterSeconds, "seconds")
    print("  =", Math.floor(idx.expireAfterSeconds / 86400), "days")
  }
})

// 5. Monitor sessions
print("\n=== Current Sessions ===")
db.sessions.find().forEach(sess => {
  const age = (Date.now() - sess.lastActivity.getTime()) / 1000 / 60
  print(`${sess.sessionId}: ${age.toFixed(1)} minutes old`)
})

// Note: TTL deletion happens in background (every 60 seconds)
// sess_002 should be deleted soon (35 minutes old > 30 minutes TTL)

print("\n⏰ TTL background task runs every 60 seconds")
print("   sess_002 will be deleted soon (expired)")
print("   sess_003 will be deleted in ~5 minutes")
print("   sess_001 will be deleted in ~30 minutes")

// 6. Create monitoring function
function monitorTTL() {
  print("\n=== TTL Monitoring ===")
  print("Time:", new Date().toLocaleString())
  print("Active sessions:", db.sessions.countDocuments())
  
  db.sessions.find().forEach(sess => {
    const age = (Date.now() - sess.lastActivity.getTime()) / 1000 / 60
    const remaining = 30 - age
    print(`  ${sess.sessionId}: ${remaining.toFixed(1)} minutes remaining`)
  })
}

monitorTTL()

// Run this periodically to see TTL in action
// setInterval(monitorTTL, 60000)  // Every minute
```

</details>

---

## Exercise 4: ESR Rule Optimization (⭐⭐⭐)

### Yêu cầu

Optimize indexes using ESR rule:

1. Create `orders` collection (50,000 orders)
2. Query: Find completed orders in Vietnam, sorted by orderDate, amount > $500
3. Create 3 different indexes (wrong order, partial ESR, correct ESR)
4. Compare performance
5. Identify best index strategy

### Đáp án

<details>
<summary>Xem đáp án</summary>

```javascript
mongosh --port 27017

use indexExercises

// 1. Create orders collection
print("Creating orders...")
for (let i = 1; i <= 50000; i++) {
  db.orders.insertOne({
    orderId: i,
    customerId: Math.floor(Math.random() * 10000) + 1,
    amount: Math.floor(Math.random() * 2000) + 10,
    status: ["pending", "completed", "cancelled"][i % 3],
    country: ["Vietnam", "USA", "UK", "Japan"][i % 4],
    orderDate: new Date(2025, 0, Math.floor(Math.random() * 30) + 1),
    createdAt: new Date()
  })
  
  if (i % 10000 === 0) print(`  ${i} orders created...`)
}

print("Total orders:", db.orders.countDocuments())

// 2. Define test query
const testQuery = {
  status: "completed",      // Equality
  country: "Vietnam",       // Equality
  amount: { $gt: 500 }      // Range
}

const testSort = { orderDate: 1 }  // Sort

// 3. Test different index strategies

print("\n=== Testing Index Strategies ===\n")

// Strategy 1: No index (baseline)
db.orders.dropIndexes()
const explain1 = db.orders.find(testQuery).sort(testSort).explain("executionStats")
print("1. No Index:")
print("   Time:", explain1.executionStats.executionTimeMillis, "ms")
print("   Docs examined:", explain1.executionStats.totalDocsExamined)
print("   Stage:", explain1.executionStats.executionStages.stage)

// Strategy 2: Wrong order (Range first)
db.orders.dropIndexes()
db.orders.createIndex({ amount: 1, status: 1, country: 1, orderDate: 1 })
const explain2 = db.orders.find(testQuery).sort(testSort).explain("executionStats")
print("\n2. Wrong Order (Range first):")
print("   Index: { amount: 1, status: 1, country: 1, orderDate: 1 }")
print("   Time:", explain2.executionStats.executionTimeMillis, "ms")
print("   Docs examined:", explain2.executionStats.totalDocsExamined)

// Strategy 3: Partial ESR (missing sort)
db.orders.dropIndexes()
db.orders.createIndex({ status: 1, country: 1, amount: 1 })
const explain3 = db.orders.find(testQuery).sort(testSort).explain("executionStats")
print("\n3. Partial ESR (no sort field):")
print("   Index: { status: 1, country: 1, amount: 1 }")
print("   Time:", explain3.executionStats.executionTimeMillis, "ms")
print("   Docs examined:", explain3.executionStats.totalDocsExamined)

// Strategy 4: Correct ESR
db.orders.dropIndexes()
db.orders.createIndex({ status: 1, country: 1, orderDate: 1, amount: 1 })
const explain4 = db.orders.find(testQuery).sort(testSort).explain("executionStats")
print("\n4. Correct ESR:")
print("   Index: { status: 1, country: 1, orderDate: 1, amount: 1 }")
print("   Time:", explain4.executionStats.executionTimeMillis, "ms")
print("   Docs examined:", explain4.executionStats.totalDocsExamined)

// 4. Performance comparison
print("\n=== Performance Comparison ===")

const results = [
  { name: "No Index", time: explain1.executionStats.executionTimeMillis },
  { name: "Wrong Order", time: explain2.executionStats.executionTimeMillis },
  { name: "Partial ESR", time: explain3.executionStats.executionTimeMillis },
  { name: "Correct ESR", time: explain4.executionStats.executionTimeMillis }
]

results.sort((a, b) => a.time - b.time)

results.forEach((r, i) => {
  const improvement = i === 0 ? "Fastest" : 
    `${((results[0].time / r.time - 1) * -100).toFixed(1)}% slower`
  print(`${i + 1}. ${r.name}: ${r.time}ms (${improvement})`)
})

// 5. Best practice summary
print("\n=== ESR Rule Summary ===")
print("Query breakdown:")
print("  Equality: status='completed', country='Vietnam'")
print("  Sort: orderDate")
print("  Range: amount > 500")
print("\nOptimal index order:")
print("  1. Equality fields first: status, country")
print("  2. Sort field next: orderDate")
print("  3. Range field last: amount")
print("\nResult: { status: 1, country: 1, orderDate: 1, amount: 1 }")
```

</details>

---

## Exercise 5: Covering Index Implementation (⭐⭐⭐)

### Yêu cầu

Implement covering indexes:

1. Create `users` collection (10,000 users)
2. Query: Get username, email, age by userId (exclude _id)
3. Create covering index
4. Verify query uses covering index (totalDocsExamined = 0)
5. Test different projection scenarios

### Đáp án

<details>
<summary>Xem đáp án</summary>

```javascript
mongosh --port 27017

use indexExercises

// 1. Create users collection
print("Creating users...")
for (let i = 1; i <= 10000; i++) {
  db.users.insertOne({
    userId: i,
    username: `user${i}`,
    email: `user${i}@example.com`,
    age: Math.floor(Math.random() * 50) + 18,
    country: ["Vietnam", "USA", "UK", "Japan"][i % 4],
    status: ["active", "inactive"][i % 2],
    createdAt: new Date()
  })
}

print("Users created:", db.users.countDocuments())

// 2. Test query without covering index
print("\n=== Without Covering Index ===")

db.users.createIndex({ userId: 1 })

const explain1 = db.users.find(
  { userId: 100 },
  { username: 1, email: 1, age: 1, _id: 0 }
).explain("executionStats")

print("Docs examined:", explain1.executionStats.totalDocsExamined)
print("Stage:", explain1.executionStats.executionStages.stage)

// 3. Create covering index
print("\n=== Creating Covering Index ===")

db.users.dropIndexes()
db.users.createIndex({ userId: 1, username: 1, email: 1, age: 1 })

print("Covering index created: { userId: 1, username: 1, email: 1, age: 1 }")

// 4. Test with covering index
print("\n=== With Covering Index ===")

const explain2 = db.users.find(
  { userId: 100 },
  { username: 1, email: 1, age: 1, _id: 0 }
).explain("executionStats")

print("Docs examined:", explain2.executionStats.totalDocsExamined)
print("Index used:", explain2.executionStats.executionStages.indexName)

// Check for PROJECTION_COVERED
function hasCoveredProjection(explain) {
  const stages = JSON.stringify(explain.executionStats.executionStages)
  return stages.includes("PROJECTION_COVERED") || 
         explain.executionStats.totalDocsExamined === 0
}

if (hasCoveredProjection(explain2)) {
  print("✅ Query uses covering index!")
} else {
  print("❌ Query does NOT use covering index")
}

// 5. Test different projection scenarios

print("\n=== Projection Scenarios ===")

// Scenario 1: All fields from index, no _id (COVERED)
print("\n1. All fields from index, no _id:")
const s1 = db.users.find(
  { userId: 100 },
  { username: 1, email: 1, age: 1, _id: 0 }
).explain("executionStats")
print("   Docs examined:", s1.executionStats.totalDocsExamined)
print("   Covered:", hasCoveredProjection(s1) ? "✅ Yes" : "❌ No")

// Scenario 2: Include _id (NOT COVERED)
print("\n2. Include _id:")
const s2 = db.users.find(
  { userId: 100 },
  { username: 1, email: 1, age: 1 }
).explain("executionStats")
print("   Docs examined:", s2.executionStats.totalDocsExamined)
print("   Covered:", hasCoveredProjection(s2) ? "✅ Yes" : "❌ No")

// Scenario 3: Include field not in index (NOT COVERED)
print("\n3. Include field not in index (country):")
const s3 = db.users.find(
  { userId: 100 },
  { username: 1, email: 1, age: 1, country: 1, _id: 0 }
).explain("executionStats")
print("   Docs examined:", s3.executionStats.totalDocsExamined)
print("   Covered:", hasCoveredProjection(s3) ? "✅ Yes" : "❌ No")

// Scenario 4: Subset of index fields (COVERED)
print("\n4. Subset of index fields:")
const s4 = db.users.find(
  { userId: 100 },
  { username: 1, email: 1, _id: 0 }
).explain("executionStats")
print("   Docs examined:", s4.executionStats.totalDocsExamined)
print("   Covered:", hasCoveredProjection(s4) ? "✅ Yes" : "❌ No")

// 6. Performance comparison
print("\n=== Performance Comparison ===")

// Without covering
db.users.dropIndexes()
db.users.createIndex({ userId: 1 })

const start1 = Date.now()
for (let i = 0; i < 1000; i++) {
  db.users.find(
    { userId: Math.floor(Math.random() * 10000) + 1 },
    { username: 1, email: 1, age: 1, _id: 0 }
  ).toArray()
}
const time1 = Date.now() - start1

// With covering
db.users.dropIndexes()
db.users.createIndex({ userId: 1, username: 1, email: 1, age: 1 })

const start2 = Date.now()
for (let i = 0; i < 1000; i++) {
  db.users.find(
    { userId: Math.floor(Math.random() * 10000) + 1 },
    { username: 1, email: 1, age: 1, _id: 0 }
  ).toArray()
}
const time2 = Date.now() - start2

print("Without covering index: 1000 queries in", time1, "ms")
print("With covering index: 1000 queries in", time2, "ms")
print("Improvement:", ((time1 - time2) / time1 * 100).toFixed(2), "%")
```

</details>

---

## Exercise 6: Comprehensive Index Strategy (⭐⭐⭐)

### Yêu cầu

Design comprehensive index strategy cho e-commerce platform:

1. Create collections: users, products, orders
2. Analyze common query patterns
3. Design optimal indexes (sparse, partial, compound, covering)
4. Implement và test all indexes
5. Generate index strategy report

### Đáp án

<details>
<summary>Xem đáp án</summary>

```javascript
mongosh --port 27017

use ecommerce

print("=== E-commerce Index Strategy ===\n")

// 1. Create collections with realistic data

print("Creating users...")
for (let i = 1; i <= 5000; i++) {
  const doc = {
    userId: i,
    username: `user${i}`,
    email: `user${i}@example.com`,
    status: i % 10 === 0 ? "inactive" : "active",
    country: ["Vietnam", "USA", "UK"][i % 3],
    createdAt: new Date(2024, Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1)
  }
  
  // Optional phone (60%)
  if (i % 10 < 6) {
    doc.phone = `090${String(i).padStart(7, '0')}`
  }
  
  db.users.insertOne(doc)
}

print("Creating products...")
for (let i = 1; i <= 2000; i++) {
  db.products.insertOne({
    productId: i,
    name: `Product ${i}`,
    category: ["Electronics", "Clothing", "Books"][i % 3],
    price: Math.floor(Math.random() * 1000) + 10,
    status: i % 20 === 0 ? "discontinued" : "active",
    stock: Math.floor(Math.random() * 100),
    featured: i % 10 === 0
  })
}

print("Creating orders...")
for (let i = 1; i <= 20000; i++) {
  db.orders.insertOne({
    orderId: i,
    userId: Math.floor(Math.random() * 5000) + 1,
    productId: Math.floor(Math.random() * 2000) + 1,
    amount: Math.floor(Math.random() * 2000) + 10,
    status: ["pending", "completed", "cancelled"][i % 3],
    orderDate: new Date(2025, 0, Math.floor(Math.random() * 30) + 1),
    createdAt: new Date()
  })
}

print("\n✅ Data created")
print("Users:", db.users.countDocuments())
print("Products:", db.products.countDocuments())
print("Orders:", db.orders.countDocuments())

// 2. Analyze query patterns

print("\n=== Common Query Patterns ===\n")

const queryPatterns = [
  {
    collection: "users",
    description: "Find active user by email",
    query: { email: "user100@example.com", status: "active" },
    projection: { username: 1, email: 1, country: 1, _id: 0 }
  },
  {
    collection: "users",
    description: "Find user by phone (optional field)",
    query: { phone: "0900000100" },
    projection: {}
  },
  {
    collection: "products",
    description: "Find active products by category, sorted by price",
    query: { category: "Electronics", status: "active" },
    sort: { price: 1 },
    projection: {}
  },
  {
    collection: "products",
    description: "Find featured products",
    query: { featured: true, status: "active" },
    projection: {}
  },
  {
    collection: "orders",
    description: "Find completed orders by user, sorted by date",
    query: { userId: 100, status: "completed" },
    sort: { orderDate: -1 },
    projection: {}
  },
  {
    collection: "orders",
    description: "Find high-value orders",
    query: { amount: { $gt: 1000 }, status: "completed" },
    projection: {}
  }
]

queryPatterns.forEach((pattern, i) => {
  print(`${i + 1}. ${pattern.collection}: ${pattern.description}`)
})

// 3. Design optimal indexes

print("\n=== Index Strategy ===\n")

const indexStrategy = [
  {
    collection: "users",
    name: "email_status_covering",
    index: { email: 1, status: 1, username: 1, country: 1 },
    options: { partialFilterExpression: { status: "active" } },
    reason: "Covering index for active user lookups (most common)"
  },
  {
    collection: "users",
    name: "phone_sparse",
    index: { phone: 1 },
    options: { sparse: true },
    reason: "Sparse index for optional phone field"
  },
  {
    collection: "products",
    name: "category_price_active",
    index: { category: 1, status: 1, price: 1 },
    options: { partialFilterExpression: { status: "active" } },
    reason: "ESR index for category browsing (active products only)"
  },
  {
    collection: "products",
    name: "featured_active",
    index: { featured: 1, status: 1 },
    options: { partialFilterExpression: { featured: true, status: "active" } },
    reason: "Partial index for featured products"
  },
  {
    collection: "orders",
    name: "userId_status_date",
    index: { userId: 1, status: 1, orderDate: -1 },
    options: {},
    reason: "ESR index for user order history"
  },
  {
    collection: "orders",
    name: "high_value_completed",
    index: { status: 1, amount: 1 },
    options: { partialFilterExpression: { amount: { $gt: 1000 }, status: "completed" } },
    reason: "Partial index for high-value completed orders"
  }
]

// 4. Implement indexes

print("Implementing indexes...\n")

indexStrategy.forEach(strategy => {
  print(`Creating: ${strategy.collection}.${strategy.name}`)
  print(`  Index: ${JSON.stringify(strategy.index)}`)
  if (Object.keys(strategy.options).length > 0) {
    print(`  Options: ${JSON.stringify(strategy.options)}`)
  }
  print(`  Reason: ${strategy.reason}`)
  
  db[strategy.collection].createIndex(strategy.index, strategy.options)
  print("  ✅ Created\n")
})

// 5. Test indexes

print("=== Testing Indexes ===\n")

queryPatterns.forEach((pattern, i) => {
  print(`Test ${i + 1}: ${pattern.description}`)
  
  let query = db[pattern.collection].find(pattern.query, pattern.projection || {})
  
  if (pattern.sort) {
    query = query.sort(pattern.sort)
  }
  
  const explain = query.explain("executionStats")
  const stats = explain.executionStats
  
  print(`  Time: ${stats.executionTimeMillis}ms`)
  print(`  Docs examined: ${stats.totalDocsExamined}`)
  print(`  Docs returned: ${stats.nReturned}`)
  
  if (stats.executionStages.indexName) {
    print(`  ✅ Uses index: ${stats.executionStages.indexName}`)
  } else {
    print(`  ⚠️  No index used (${stats.executionStages.stage})`)
  }
  
  print()
})

// 6. Generate report

print("=== Index Strategy Report ===\n")

db.getCollectionNames().forEach(collName => {
  if (["users", "products", "orders"].includes(collName)) {
    print(`Collection: ${collName}`)
    print(`Documents: ${db[collName].countDocuments()}`)
    
    const stats = db[collName].stats()
    print(`Total size: ${(stats.size / 1024 / 1024).toFixed(2)} MB`)
    
    print("Indexes:")
    Object.keys(stats.indexSizes).forEach(idxName => {
      const size = (stats.indexSizes[idxName] / 1024).toFixed(2)
      print(`  - ${idxName}: ${size} KB`)
    })
    
    print()
  }
})

print("=== Summary ===")
print("✅ Comprehensive index strategy implemented")
print("✅ All common queries optimized")
print("✅ Partial indexes reduce storage")
print("✅ Covering indexes improve performance")
print("✅ Sparse indexes for optional fields")
```

</details>

---

## 📝 Tóm Tắt

### Key Learnings

1. **Sparse Indexes**: Save space for optional fields
2. **Partial Indexes**: Index subset of documents
3. **TTL Indexes**: Auto-delete old data
4. **ESR Rule**: Equality → Sort → Range
5. **Covering Indexes**: Query from index only
6. **Index Strategy**: Analyze patterns, design, implement, test

### Best Practices

```
✅ Analyze query patterns first
✅ Use partial indexes for subsets
✅ Follow ESR rule for compound indexes
✅ Create covering indexes when possible
✅ Use sparse indexes for optional fields
✅ Monitor index usage regularly
✅ Remove unused indexes
```

### Important Commands

```javascript
// Create advanced indexes
db.collection.createIndex({ field: 1 }, { sparse: true })
db.collection.createIndex({ field: 1 }, { partialFilterExpression: {...} })
db.collection.createIndex({ field: 1 }, { expireAfterSeconds: 3600 })

// Analyze
db.collection.find({...}).explain("executionStats")
db.collection.aggregate([{ $indexStats: {} }])
```

---

**Hoàn thành!** Bạn đã nắm vững advanced indexing strategies. 🎉

