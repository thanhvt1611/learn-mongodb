# Module 3.5: Advanced Indexing - Theory

## 📚 Mục Tiêu Học Tập

Sau khi hoàn thành module này, bạn sẽ:
- ✅ Hiểu các advanced index types
- ✅ Implement sparse và partial indexes
- ✅ Use TTL indexes cho auto-deletion
- ✅ Create wildcard indexes
- ✅ Optimize index performance
- ✅ Apply index best practices

---

## 1. Index Overview

### 1.1 Why Indexes?

```
Without Index:
- Collection scan (COLLSCAN)
- O(n) complexity
- Slow for large collections

With Index:
- Index scan (IXSCAN)
- O(log n) complexity
- Fast lookups
```

### 1.2 Index Types Summary

```
Basic Indexes:
- Single field
- Compound
- Multikey (arrays)

Advanced Indexes:
- Sparse
- Partial
- TTL
- Unique
- Text
- Geospatial (2d, 2dsphere)
- Hashed
- Wildcard
```

---

## 2. Sparse Indexes

### 2.1 What is Sparse Index?

**Sparse index** chỉ index documents có field được index.

```javascript
// Collection with optional field
{
  _id: 1,
  name: "User 1",
  email: "user1@example.com"
}
{
  _id: 2,
  name: "User 2"
  // No email field
}

// Regular index: indexes all documents (including null)
db.users.createIndex({ email: 1 })

// Sparse index: only indexes documents with email field
db.users.createIndex({ email: 1 }, { sparse: true })
```

### 2.2 When to Use Sparse Index?

```
✅ Field is optional (not present in all documents)
✅ Want to save index space
✅ Queries always filter by the indexed field

❌ Need to find documents without the field
❌ Need complete index coverage
```

### 2.3 Sparse Index Behavior

```javascript
// Create sparse index
db.users.createIndex({ email: 1 }, { sparse: true })

// Query with email: uses sparse index
db.users.find({ email: "user1@example.com" })
// ✅ Uses index, returns matching documents

// Query without email filter: may not use index
db.users.find()
// ⚠️ May not use sparse index (depends on query planner)

// Query for missing field: doesn't use sparse index
db.users.find({ email: { $exists: false } })
// ❌ Cannot use sparse index
```

---

## 3. Partial Indexes

### 3.1 What is Partial Index?

**Partial index** chỉ index documents thỏa mãn filter expression.

```javascript
// Index only active users
db.users.createIndex(
  { email: 1 },
  { 
    partialFilterExpression: { 
      status: "active" 
    } 
  }
)

// Index only high-value orders
db.orders.createIndex(
  { orderDate: 1 },
  {
    partialFilterExpression: {
      amount: { $gt: 1000 }
    }
  }
)
```

### 3.2 Partial Filter Expressions

**Supported operators:**
```javascript
// Equality
{ status: "active" }

// Comparison
{ age: { $gt: 18 } }
{ amount: { $gte: 1000, $lt: 10000 } }

// Exists
{ email: { $exists: true } }

// Type
{ value: { $type: "string" } }

// AND conditions
{ 
  status: "active",
  age: { $gte: 18 }
}
```

**NOT supported:**
```javascript
// $or, $nor
{ $or: [{ status: "active" }, { status: "pending" }] }

// $regex
{ name: { $regex: /^A/ } }

// $elemMatch
{ tags: { $elemMatch: { $eq: "featured" } } }
```

### 3.3 When to Use Partial Index?

```
✅ Index subset of documents (e.g., active users only)
✅ Reduce index size
✅ Improve write performance
✅ Queries always include filter condition

Example use cases:
- Active users only
- Recent orders (last 30 days)
- High-value transactions
- Published articles
```

### 3.4 Partial Index Query Requirements

```javascript
// Create partial index
db.users.createIndex(
  { email: 1 },
  { partialFilterExpression: { status: "active" } }
)

// ✅ Uses partial index (includes filter)
db.users.find({ 
  email: "user@example.com",
  status: "active"
})

// ❌ Doesn't use partial index (missing filter)
db.users.find({ 
  email: "user@example.com"
})

// ✅ Uses partial index (filter is subset)
db.users.find({ 
  email: "user@example.com",
  status: "active",
  age: { $gt: 18 }
})
```

---

## 4. TTL Indexes

### 4.1 What is TTL Index?

**TTL (Time To Live) index** tự động xóa documents sau một khoảng thời gian.

```javascript
// Delete documents 24 hours after createdAt
db.sessions.createIndex(
  { createdAt: 1 },
  { expireAfterSeconds: 86400 }  // 24 hours
)

// Delete documents at specific date
db.events.createIndex(
  { expireAt: 1 },
  { expireAfterSeconds: 0 }
)
```

### 4.2 TTL Index Requirements

```
✅ Index field must be Date type or array of Dates
✅ Only single-field indexes (not compound)
✅ Cannot be _id field
✅ Background process runs every 60 seconds
```

### 4.3 TTL Index Use Cases

```javascript
// 1. Session management
db.sessions.createIndex(
  { lastActivity: 1 },
  { expireAfterSeconds: 1800 }  // 30 minutes
)

// 2. Temporary data
db.tempData.createIndex(
  { createdAt: 1 },
  { expireAfterSeconds: 3600 }  // 1 hour
)

// 3. Log retention
db.logs.createIndex(
  { timestamp: 1 },
  { expireAfterSeconds: 2592000 }  // 30 days
)

// 4. Cache expiration
db.cache.createIndex(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }  // Expire at specific time
)
```

### 4.4 TTL Index Behavior

```javascript
// Document will be deleted after expireAfterSeconds
{
  _id: 1,
  data: "...",
  createdAt: ISODate("2025-01-15T10:00:00Z")
}

// With TTL index (expireAfterSeconds: 3600)
// Document deleted at: 2025-01-15T11:00:00Z (approximately)

// Note: Deletion may be delayed up to 60 seconds
// Background task runs every 60 seconds
```

---

## 5. Unique Indexes

### 5.1 Unique Index Basics

```javascript
// Unique index on single field
db.users.createIndex({ email: 1 }, { unique: true })

// Unique compound index
db.users.createIndex(
  { username: 1, domain: 1 },
  { unique: true }
)

// Unique sparse index (allows multiple null values)
db.users.createIndex(
  { ssn: 1 },
  { unique: true, sparse: true }
)
```

### 5.2 Unique Index with Partial Filter

```javascript
// Unique email only for active users
db.users.createIndex(
  { email: 1 },
  {
    unique: true,
    partialFilterExpression: { status: "active" }
  }
)

// Allows:
// { email: "user@example.com", status: "active" }
// { email: "user@example.com", status: "inactive" }
// { email: "other@example.com", status: "active" }

// Rejects:
// { email: "user@example.com", status: "active" }  // Duplicate
```

---

## 6. Text Indexes

### 6.1 Text Index Basics

```javascript
// Single field text index
db.articles.createIndex({ content: "text" })

// Multiple fields text index
db.articles.createIndex({
  title: "text",
  content: "text",
  tags: "text"
})

// Weighted text index
db.articles.createIndex(
  {
    title: "text",
    content: "text"
  },
  {
    weights: {
      title: 10,
      content: 5
    }
  }
)
```

### 6.2 Text Search

```javascript
// Basic text search
db.articles.find({ $text: { $search: "mongodb tutorial" } })

// Exact phrase search
db.articles.find({ $text: { $search: "\"mongodb tutorial\"" } })

// Exclude words
db.articles.find({ $text: { $search: "mongodb -sql" } })

// Text score
db.articles.find(
  { $text: { $search: "mongodb" } },
  { score: { $meta: "textScore" } }
).sort({ score: { $meta: "textScore" } })
```

### 6.3 Text Index Limitations

```
❌ Only one text index per collection
❌ Cannot combine with other special indexes (geo, etc.)
❌ Case-insensitive by default
❌ Language-specific stemming
```

---

## 7. Wildcard Indexes

### 7.1 What is Wildcard Index?

**Wildcard index** indexes all fields or fields matching a pattern.

```javascript
// Index all fields
db.products.createIndex({ "$**": 1 })

// Index all fields in subdocument
db.products.createIndex({ "attributes.$**": 1 })

// Index specific fields with wildcard
db.products.createIndex(
  { "specs.$**": 1 },
  { 
    wildcardProjection: {
      "specs.weight": 1,
      "specs.dimensions": 1
    }
  }
)
```

### 7.2 When to Use Wildcard Index?

```
✅ Schema is flexible/dynamic
✅ Query patterns are unpredictable
✅ Many optional fields
✅ Embedded documents with varying fields

❌ Schema is fixed
❌ Query patterns are known
❌ Performance is critical (wildcard indexes are slower)
```

### 7.3 Wildcard Index Limitations

```javascript
// ❌ Cannot be compound
db.collection.createIndex({ field1: 1, "$**": 1 })  // Error

// ❌ Cannot be unique
db.collection.createIndex({ "$**": 1 }, { unique: true })  // Error

// ❌ Cannot be TTL
db.collection.createIndex({ "$**": 1 }, { expireAfterSeconds: 3600 })  // Error

// ✅ Can be sparse
db.collection.createIndex({ "$**": 1 }, { sparse: true })

// ✅ Can be partial
db.collection.createIndex(
  { "$**": 1 },
  { partialFilterExpression: { status: "active" } }
)
```

---

## 8. Geospatial Indexes

### 8.1 2dsphere Index

For spherical (Earth-like) geometry.

```javascript
// Create 2dsphere index
db.places.createIndex({ location: "2dsphere" })

// GeoJSON format
{
  name: "Coffee Shop",
  location: {
    type: "Point",
    coordinates: [106.6297, 10.8231]  // [longitude, latitude]
  }
}

// Queries
// Find near
db.places.find({
  location: {
    $near: {
      $geometry: {
        type: "Point",
        coordinates: [106.6297, 10.8231]
      },
      $maxDistance: 1000  // meters
    }
  }
})

// Find within polygon
db.places.find({
  location: {
    $geoWithin: {
      $geometry: {
        type: "Polygon",
        coordinates: [[
          [106.6, 10.8],
          [106.7, 10.8],
          [106.7, 10.9],
          [106.6, 10.9],
          [106.6, 10.8]
        ]]
      }
    }
  }
})
```

### 8.2 2d Index

For flat (planar) geometry.

```javascript
// Create 2d index
db.locations.createIndex({ position: "2d" })

// Legacy coordinate pairs
{
  name: "Location A",
  position: [106.6297, 10.8231]  // [x, y]
}

// Queries
db.locations.find({
  position: {
    $near: [106.6297, 10.8231],
    $maxDistance: 0.01
  }
})
```

---

## 9. Hashed Indexes

### 9.1 Hashed Index Basics

```javascript
// Create hashed index
db.users.createIndex({ userId: "hashed" })

// Use case: Sharding
sh.shardCollection("mydb.users", { userId: "hashed" })
```

### 9.2 Hashed Index Characteristics

```
✅ Even distribution (good for sharding)
✅ Fast equality queries

❌ Cannot support range queries
❌ Cannot be multikey
❌ Cannot support sorting
```

---

## 10. Index Optimization Strategies

### 10.1 ESR Rule (Equality, Sort, Range)

```javascript
// Query
db.users.find({
  status: "active",      // Equality
  age: { $gt: 18 }       // Range
}).sort({ name: 1 })     // Sort

// ❌ Bad index
db.users.createIndex({ age: 1, status: 1, name: 1 })

// ✅ Good index (ESR order)
db.users.createIndex({ status: 1, name: 1, age: 1 })
//                     Equality    Sort     Range
```

### 10.2 Covering Indexes

```javascript
// Query
db.users.find(
  { email: "user@example.com" },
  { name: 1, age: 1, _id: 0 }
)

// Covering index (includes all queried fields)
db.users.createIndex({ email: 1, name: 1, age: 1 })

// Query can be satisfied entirely from index
// No need to fetch documents (IXSCAN + PROJECTION_COVERED)
```

### 10.3 Index Intersection

```javascript
// Two separate indexes
db.users.createIndex({ status: 1 })
db.users.createIndex({ age: 1 })

// Query can use both indexes
db.users.find({
  status: "active",
  age: { $gt: 18 }
})

// MongoDB may use index intersection
// But compound index is usually better
```

### 10.4 Index Prefix

```javascript
// Compound index
db.users.createIndex({ country: 1, city: 1, age: 1 })

// Can be used for:
// ✅ { country: "Vietnam" }
// ✅ { country: "Vietnam", city: "Hanoi" }
// ✅ { country: "Vietnam", city: "Hanoi", age: 25 }

// Cannot be used efficiently for:
// ❌ { city: "Hanoi" }
// ❌ { age: 25 }
// ❌ { city: "Hanoi", age: 25 }
```

---

## 11. Index Best Practices

### 11.1 Index Design Guidelines

```
✅ Create indexes for frequent queries
✅ Use compound indexes for multiple fields
✅ Follow ESR rule (Equality, Sort, Range)
✅ Use covering indexes when possible
✅ Consider index size vs. benefit
✅ Monitor index usage
✅ Remove unused indexes

❌ Don't over-index
❌ Don't create redundant indexes
❌ Don't index low-cardinality fields alone
❌ Don't ignore write performance impact
```

### 11.2 Index Maintenance

```javascript
// Check index usage
db.collection.aggregate([{ $indexStats: {} }])

// Find unused indexes
db.collection.aggregate([
  { $indexStats: {} },
  { $match: { "accesses.ops": 0 } }
])

// Rebuild index
db.collection.reIndex()

// Drop unused index
db.collection.dropIndex("index_name")
```

### 11.3 Index Size Considerations

```javascript
// Check index sizes
db.collection.stats().indexSizes

// Index size should fit in RAM for best performance
// Rule of thumb: Total index size < 50% of RAM
```

---

## 12. Index Comparison Table

| Index Type | Use Case | Limitations |
|------------|----------|-------------|
| **Sparse** | Optional fields | Cannot find missing fields |
| **Partial** | Subset of documents | Query must include filter |
| **TTL** | Auto-delete old data | Single field, Date type only |
| **Unique** | Enforce uniqueness | Rejects duplicates |
| **Text** | Full-text search | One per collection |
| **Wildcard** | Dynamic schema | Slower, cannot be compound |
| **Geospatial** | Location queries | Specific query operators |
| **Hashed** | Sharding | No range queries |

---

## 📝 Tóm Tắt

### Advanced Index Types

```javascript
// Sparse: optional fields
{ sparse: true }

// Partial: filtered subset
{ partialFilterExpression: { status: "active" } }

// TTL: auto-deletion
{ expireAfterSeconds: 3600 }

// Unique: no duplicates
{ unique: true }

// Text: full-text search
{ field: "text" }

// Wildcard: dynamic schema
{ "$**": 1 }

// Geospatial: location queries
{ location: "2dsphere" }

// Hashed: sharding
{ field: "hashed" }
```

### Optimization Rules

```
1. ESR Rule: Equality → Sort → Range
2. Covering indexes: Include all queried fields
3. Index prefix: Use leftmost fields
4. Monitor usage: Remove unused indexes
5. Size matters: Keep indexes in RAM
```

---

## 🎯 Câu Hỏi Ôn Tập

1. Sự khác biệt giữa sparse và partial index?
2. Khi nào nên sử dụng TTL index?
3. ESR rule là gì và tại sao quan trọng?
4. Wildcard index có limitations gì?
5. Covering index hoạt động như thế nào?

---

**Next:** [02-practice.md](./02-practice.md) - Advanced index strategies

