# 💪 Module 2.6: Performance Optimization - Bài Tập

## 🎯 Mục Tiêu

Thực hành tối ưu hóa queries và performance.

---

## 📊 Sample Data

```javascript
// Users
db.users.insertMany([
  { _id: 1, name: "Alice", email: "alice@example.com", status: "active" },
  { _id: 2, name: "Bob", email: "bob@example.com", status: "active" },
  { _id: 3, name: "Charlie", email: "charlie@example.com", status: "inactive" }
])

// Posts
db.posts.insertMany([
  { _id: 1, userId: 1, title: "Post 1", createdAt: ISODate() },
  { _id: 2, userId: 1, title: "Post 2", createdAt: ISODate() },
  { _id: 3, userId: 2, title: "Post 3", createdAt: ISODate() }
])

// Orders
db.orders.insertMany([
  { _id: 1, userId: 1, amount: 100, status: "completed" },
  { _id: 2, userId: 2, amount: 200, status: "pending" },
  { _id: 3, userId: 1, amount: 150, status: "completed" }
])
```

---

## 🔥 Bài Tập Cơ Bản (Difficulty: ⭐)

### Bài 1: Create Single Field Index
**Yêu Cầu:** Tạo index trên email field

```javascript
// Viết query ở đây
```

**Đáp Án:**
```javascript
db.users.createIndex({ email: 1 })
```

---

### Bài 2: Query with Index
**Yêu Cầu:** Query users by email, check if index is used

```javascript
// Viết query ở đây
```

**Đáp Án:**
```javascript
db.users.find({ email: "alice@example.com" }).explain("executionStats")
// Check: executionStages.stage should be "IXSCAN"
```

---

### Bài 3: Bulk Insert
**Yêu Cầu:** Insert 100 documents using bulk operations

```javascript
// Viết query ở đây
```

**Đáp Án:**
```javascript
const operations = []
for (let i = 0; i < 100; i++) {
  operations.push({
    insertOne: { document: { name: `User ${i}` } }
  })
}
db.users.bulkWrite(operations)
```

---

## 🔥🔥 Bài Tập Trung Bình (Difficulty: ⭐⭐)

### Bài 4: Compound Index
**Yêu Cầu:** Tạo compound index trên userId và status

```javascript
// Viết query ở đây
```

**Đáp Án:**
```javascript
db.orders.createIndex({ userId: 1, status: 1 })
```

---

### Bài 5: Query with Compound Index
**Yêu Cầu:** Query orders by userId and status, check if compound index is used

```javascript
// Viết query ở đây
```

**Đáp Án:**
```javascript
db.orders.find({ userId: 1, status: "completed" }).explain("executionStats")
// Check: executionStages.stage should be "IXSCAN"
```

---

### Bài 6: Sparse Index
**Yêu Cầu:** Tạo sparse index trên phone field

```javascript
// Viết query ở đây
```

**Đáp Án:**
```javascript
db.users.createIndex({ phone: 1 }, { sparse: true })
```

---

### Bài 7: Partial Index
**Yêu Cầu:** Tạo partial index trên userId cho completed orders

```javascript
// Viết query ở đây
```

**Đáp Án:**
```javascript
db.orders.createIndex(
  { userId: 1 },
  { partialFilterExpression: { status: "completed" } }
)
```

---

## 🔥🔥🔥 Bài Tập Nâng Cao (Difficulty: ⭐⭐⭐)

### Bài 8: Bulk Update
**Yêu Cầu:** Update 3 orders using bulk operations

```javascript
// Viết query ở đây
```

**Đáp Án:**
```javascript
db.orders.bulkWrite([
  { updateOne: { filter: { _id: 1 }, update: { $set: { status: "shipped" } } } },
  { updateOne: { filter: { _id: 2 }, update: { $set: { status: "shipped" } } } },
  { updateOne: { filter: { _id: 3 }, update: { $set: { status: "shipped" } } } }
])
```

---

### Bài 9: Aggregation Pipeline Optimization
**Yêu Cầu:** Tạo aggregation pipeline với $match trước $lookup

```javascript
// Viết query ở đây
```

**Đáp Án:**
```javascript
db.orders.aggregate([
  { $match: { status: "completed" } },
  {
    $lookup: {
      from: "users",
      localField: "userId",
      foreignField: "_id",
      as: "user"
    }
  }
])
```

---

### Bài 10: Query Analysis
**Yêu Cầu:** Analyze query execution, compare with and without index

```javascript
// Viết query ở đây
```

**Đáp Án:**
```javascript
// Without index
db.posts.find({ userId: 1 }).explain("executionStats")

// Create index
db.posts.createIndex({ userId: 1 })

// With index
db.posts.find({ userId: 1 }).explain("executionStats")

// Compare executionTimeMillis
```

---

## 🏆 Bài Tập Thách Thức (Difficulty: ⭐⭐⭐⭐)

### Bài 11: Complex Bulk Operations
**Yêu Cầu:** Bulk operations với insert, update, delete

```javascript
// Viết query ở đây
```

**Đáp Án:**
```javascript
db.users.bulkWrite([
  { insertOne: { document: { name: "David", email: "david@example.com" } } },
  { updateOne: { filter: { _id: 1 }, update: { $set: { status: "inactive" } } } },
  { deleteOne: { filter: { _id: 3 } } }
])
```

---

### Bài 12: Optimized Aggregation Pipeline
**Yêu Cầu:** Tạo optimized aggregation pipeline:
1. $match early
2. $project to reduce fields
3. $limit to reduce documents
4. $lookup

```javascript
// Viết query ở đây
```

**Đáp Án:**
```javascript
db.orders.aggregate([
  { $match: { status: "completed" } },
  { $project: { userId: 1, amount: 1 } },
  { $limit: 100 },
  {
    $lookup: {
      from: "users",
      localField: "userId",
      foreignField: "_id",
      as: "user"
    }
  }
])
```

---

### Bài 13: Index Strategy
**Yêu Cầu:** Tạo optimal index strategy cho queries:
- Find users by email
- Find posts by userId and createdAt
- Find orders by userId and status

```javascript
// Viết query ở đây
```

**Đáp Án:**
```javascript
// Index for users
db.users.createIndex({ email: 1 })

// Index for posts
db.posts.createIndex({ userId: 1, createdAt: -1 })

// Index for orders
db.orders.createIndex({ userId: 1, status: 1 })
```

---

## 📋 Checklist

- [ ] Hoàn thành bài 1-3 (Cơ bản)
- [ ] Hoàn thành bài 4-7 (Trung bình)
- [ ] Hoàn thành bài 8-10 (Nâng cao)
- [ ] Hoàn thành bài 11-13 (Thách thức)

---

**Bài Tập Hoàn Thành ✅**

