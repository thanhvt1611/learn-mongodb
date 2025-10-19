# 🔧 Module 2.6: Performance Optimization - Thực Hành

## 🎯 Mục Tiêu

Thực hành tối ưu hóa queries và performance.

---

## 📊 Sample Data

```javascript
// Users collection
db.users.insertMany([
  { _id: 1, name: "John", email: "john@example.com", status: "active" },
  { _id: 2, name: "Jane", email: "jane@example.com", status: "active" },
  { _id: 3, name: "Bob", email: "bob@example.com", status: "inactive" }
])

// Posts collection
db.posts.insertMany([
  { _id: 1, userId: 1, title: "Post 1", content: "...", createdAt: ISODate() },
  { _id: 2, userId: 1, title: "Post 2", content: "...", createdAt: ISODate() },
  { _id: 3, userId: 2, title: "Post 3", content: "...", createdAt: ISODate() }
])

// Orders collection
db.orders.insertMany([
  { _id: 1, userId: 1, amount: 100, status: "completed" },
  { _id: 2, userId: 2, amount: 200, status: "pending" },
  { _id: 3, userId: 1, amount: 150, status: "completed" }
])
```

---

## 1️⃣ Query Optimization

### Without Index
```javascript
// ❌ Bad: No index, collection scan
db.users.find({ email: "john@example.com" }).explain("executionStats")

// Output: stage: "COLLSCAN"
```

### With Index
```javascript
// ✅ Good: Create index
db.users.createIndex({ email: 1 })

// Query uses index
db.users.find({ email: "john@example.com" }).explain("executionStats")

// Output: stage: "IXSCAN"
```

---

## 2️⃣ Index Strategy

### Single Field Index
```javascript
// Create single field index
db.users.createIndex({ email: 1 })
db.posts.createIndex({ userId: 1 })

// Query that uses index
db.users.find({ email: "john@example.com" })
db.posts.find({ userId: 1 })
```

### Compound Index
```javascript
// Create compound index
db.orders.createIndex({ userId: 1, status: 1 })
db.posts.createIndex({ userId: 1, createdAt: -1 })

// Query that uses compound index
db.orders.find({ userId: 1, status: "completed" })
db.posts.find({ userId: 1, createdAt: { $gte: ISODate() } })
```

### Sparse Index
```javascript
// Create sparse index
db.users.createIndex({ phone: 1 }, { sparse: true })

// Query that uses sparse index
db.users.find({ phone: { $exists: true } })
```

### Partial Index
```javascript
// Create partial index
db.orders.createIndex(
  { userId: 1 },
  { partialFilterExpression: { status: "completed" } }
)

// Query that uses partial index
db.orders.find({ userId: 1, status: "completed" })
```

---

## 3️⃣ Bulk Operations

### Bulk Insert
```javascript
// ✅ Good: Bulk insert
const operations = []
for (let i = 0; i < 1000; i++) {
  operations.push({
    insertOne: { document: { name: `User ${i}` } }
  })
}
db.users.bulkWrite(operations)

// ❌ Bad: Individual insert
for (let i = 0; i < 1000; i++) {
  db.users.insertOne({ name: `User ${i}` })
}
```

### Bulk Update
```javascript
// Bulk update
const operations = [
  { updateOne: { filter: { _id: 1 }, update: { $set: { status: "active" } } } },
  { updateOne: { filter: { _id: 2 }, update: { $set: { status: "inactive" } } } }
]
db.users.bulkWrite(operations)
```

### Bulk Delete
```javascript
// Bulk delete
const operations = [
  { deleteOne: { filter: { _id: 1 } } },
  { deleteOne: { filter: { _id: 2 } } }
]
db.users.bulkWrite(operations)
```

---

## 4️⃣ Aggregation Pipeline Optimization

### $match Early
```javascript
// ✅ Good: $match before $lookup
db.orders.aggregate([
  { $match: { status: "completed" } },
  { $lookup: { from: "users", localField: "userId", foreignField: "_id", as: "user" } }
])

// ❌ Bad: $lookup before $match
db.orders.aggregate([
  { $lookup: { from: "users", localField: "userId", foreignField: "_id", as: "user" } },
  { $match: { status: "completed" } }
])
```

### $project Early
```javascript
// ✅ Good: $project to reduce fields
db.orders.aggregate([
  { $match: { status: "completed" } },
  { $project: { userId: 1, amount: 1 } },
  { $lookup: { from: "users", localField: "userId", foreignField: "_id", as: "user" } }
])
```

### $limit Early
```javascript
// ✅ Good: $limit to reduce documents
db.orders.aggregate([
  { $match: { status: "completed" } },
  { $limit: 1000 },
  { $lookup: { from: "users", localField: "userId", foreignField: "_id", as: "user" } }
])
```

---

## 5️⃣ Query Analysis

### Explain Query
```javascript
// Analyze query execution
db.users.find({ email: "john@example.com" }).explain("executionStats")

// Check key metrics:
// - executionStages.stage: IXSCAN (good) vs COLLSCAN (bad)
// - executionStages.nReturned: documents returned
// - executionStages.totalDocsExamined: documents scanned
```

### Compare Queries
```javascript
// Query 1: Without index
db.users.find({ phone: "555-1234" }).explain("executionStats")

// Query 2: With index
db.users.createIndex({ phone: 1 })
db.users.find({ phone: "555-1234" }).explain("executionStats")

// Compare execution time
```

---

## 📝 Bài Tập Thực Hành

### Bài 1: Create Index
```javascript
// Create index on email field
// Query users by email
// Check if index is used
```

### Bài 2: Compound Index
```javascript
// Create compound index on userId and status
// Query orders by userId and status
// Check if compound index is used
```

### Bài 3: Bulk Operations
```javascript
// Insert 1000 documents using bulk operations
// Measure execution time
// Compare with individual inserts
```

### Bài 4: Pipeline Optimization
```javascript
// Create aggregation pipeline
// Use $match early
// Use $project to reduce fields
// Measure execution time
```

---

**Thực Hành Hoàn Thành ✅**

