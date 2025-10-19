# MongoDB Indexing Cheatsheet

## 📋 Table of Contents
- [Index Types](#index-types)
- [Creating Indexes](#creating-indexes)
- [Managing Indexes](#managing-indexes)
- [Index Properties](#index-properties)
- [Query Optimization](#query-optimization)
- [Best Practices](#best-practices)

---

## Index Types

### Single Field Index
```javascript
// Create index on single field
db.users.createIndex({ email: 1 })  // Ascending
db.users.createIndex({ age: -1 })   // Descending

// _id index is created automatically
```

### Compound Index
```javascript
// Index on multiple fields (order matters!)
db.users.createIndex({ status: 1, age: -1 })

// Supports queries on:
// - { status: "active" }
// - { status: "active", age: { $gte: 18 } }
// But NOT efficiently on:
// - { age: { $gte: 18 } } alone
```

### Multikey Index
```javascript
// Automatically created for array fields
db.articles.createIndex({ tags: 1 })

// Supports queries like:
db.articles.find({ tags: "mongodb" })
db.articles.find({ tags: { $in: ["mongodb", "database"] } })
```

### Text Index
```javascript
// Full-text search index
db.articles.createIndex({ 
  title: "text", 
  content: "text" 
})

// Only one text index per collection
// Use weights for field importance
db.articles.createIndex(
  { title: "text", content: "text" },
  { weights: { title: 10, content: 5 } }
)

// Query with text search
db.articles.find({ $text: { $search: "mongodb database" } })
```

### Geospatial Index

#### 2dsphere (Spherical)
```javascript
// For GeoJSON objects
db.places.createIndex({ location: "2dsphere" })

// Query
db.places.find({
  location: {
    $near: {
      $geometry: {
        type: "Point",
        coordinates: [longitude, latitude]
      },
      $maxDistance: 5000
    }
  }
})
```

#### 2d (Flat)
```javascript
// For legacy coordinate pairs
db.places.createIndex({ location: "2d" })
```

### Hashed Index
```javascript
// For hash-based sharding
db.users.createIndex({ userId: "hashed" })

// Good for equality queries, not range queries
db.users.find({ userId: "user123" })
```

### Wildcard Index
```javascript
// Index all fields in a document
db.products.createIndex({ "$**": 1 })

// Index all fields in subdocument
db.products.createIndex({ "attributes.$**": 1 })

// With projection
db.products.createIndex(
  { "$**": 1 },
  { wildcardProjection: { 
    "attributes.color": 1,
    "attributes.size": 1
  }}
)
```

---

## Creating Indexes

### Basic Creation
```javascript
// Create index
db.collection.createIndex({ field: 1 })

// Create with name
db.collection.createIndex(
  { field: 1 },
  { name: "field_idx" }
)

// Create in background (deprecated in 4.2+)
db.collection.createIndex(
  { field: 1 },
  { background: true }
)
```

### Unique Index
```javascript
// Ensure field values are unique
db.users.createIndex(
  { email: 1 },
  { unique: true }
)

// Compound unique index
db.users.createIndex(
  { email: 1, username: 1 },
  { unique: true }
)
```

### Partial Index
```javascript
// Index only documents matching filter
db.users.createIndex(
  { email: 1 },
  { 
    partialFilterExpression: { 
      status: "active",
      age: { $gte: 18 }
    }
  }
)

// Useful for sparse data
db.products.createIndex(
  { discount: 1 },
  { 
    partialFilterExpression: { 
      discount: { $exists: true, $gt: 0 }
    }
  }
)
```

### Sparse Index
```javascript
// Index only documents with the field
db.users.createIndex(
  { phone: 1 },
  { sparse: true }
)

// Documents without 'phone' field are not indexed
```

### TTL Index
```javascript
// Automatically delete documents after time
db.sessions.createIndex(
  { createdAt: 1 },
  { expireAfterSeconds: 3600 }  // 1 hour
)

// Documents deleted when:
// createdAt + expireAfterSeconds < current time
```

### Case-Insensitive Index
```javascript
// Collation for case-insensitive queries
db.users.createIndex(
  { email: 1 },
  { 
    collation: { 
      locale: "en",
      strength: 2  // Case-insensitive
    }
  }
)

// Query must use same collation
db.users.find({ email: "JOHN@EXAMPLE.COM" })
  .collation({ locale: "en", strength: 2 })
```

---

## Managing Indexes

### List Indexes
```javascript
// List all indexes
db.collection.getIndexes()

// List index names
db.collection.getIndexKeys()
```

### Drop Index
```javascript
// Drop by name
db.collection.dropIndex("index_name")

// Drop by specification
db.collection.dropIndex({ email: 1 })

// Drop all indexes (except _id)
db.collection.dropIndexes()
```

### Rebuild Indexes
```javascript
// Rebuild all indexes
db.collection.reIndex()

// Note: Blocks collection, use with caution in production
```

### Hide/Unhide Index
```javascript
// Hide index (MongoDB 4.4+)
db.collection.hideIndex("index_name")

// Unhide index
db.collection.unhideIndex("index_name")

// Hidden indexes are not used by query planner
// Useful for testing index removal
```

---

## Index Properties

### Check Index Usage
```javascript
// Get index stats
db.collection.aggregate([
  { $indexStats: {} }
])

// Check specific index usage
db.collection.explain("executionStats").find({ email: "test@example.com" })
```

### Index Size
```javascript
// Get collection stats including index sizes
db.collection.stats()

// Get index sizes
db.collection.stats().indexSizes
```

### Index Build Progress
```javascript
// Check current operations
db.currentOp({
  $or: [
    { op: "command", "command.createIndexes": { $exists: true } },
    { op: "none", "msg": /^Index Build/ }
  ]
})
```

---

## Query Optimization

### Explain Query
```javascript
// Query plan
db.collection.explain("queryPlanner").find({ email: "test@example.com" })

// Execution stats
db.collection.explain("executionStats").find({ email: "test@example.com" })

// All plans
db.collection.explain("allPlansExecution").find({ email: "test@example.com" })
```

### Covered Query
```javascript
// Query covered by index (no document fetch)
db.users.createIndex({ email: 1, name: 1 })

// This query is covered:
db.users.find(
  { email: "test@example.com" },
  { email: 1, name: 1, _id: 0 }
)

// Check in explain output:
// "totalDocsExamined": 0  <- Covered query!
```

### Index Intersection
```javascript
// MongoDB can use multiple indexes
db.users.createIndex({ status: 1 })
db.users.createIndex({ age: 1 })

// This query may use both indexes:
db.users.find({ status: "active", age: { $gte: 18 } })

// Check explain() to see if intersection is used
```

### Hint (Force Index)
```javascript
// Force query to use specific index
db.users.find({ status: "active" })
  .hint({ status: 1, age: -1 })

// Force natural order (no index)
db.users.find().hint({ $natural: 1 })
```

---

## Best Practices

### Index Design Principles

#### ESR Rule (Equality, Sort, Range)
```javascript
// Query: Find active users aged 18-30, sorted by name
db.users.find({ 
  status: "active",      // Equality
  age: { $gte: 18, $lte: 30 }  // Range
}).sort({ name: 1 })     // Sort

// Optimal index:
db.users.createIndex({ 
  status: 1,   // Equality first
  name: 1,     // Sort second
  age: 1       // Range last
})
```

#### Selectivity
```javascript
// Put most selective fields first
// Good: status has few values, email is unique
db.users.createIndex({ email: 1, status: 1 })

// Bad: status first is less selective
db.users.createIndex({ status: 1, email: 1 })
```

### Index Maintenance

#### Monitor Index Usage
```javascript
// Find unused indexes
db.collection.aggregate([
  { $indexStats: {} },
  { $match: { "accesses.ops": { $lt: 10 } } }
])
```

#### Remove Redundant Indexes
```javascript
// If you have:
db.users.createIndex({ status: 1 })
db.users.createIndex({ status: 1, age: 1 })

// The first index is redundant (covered by second)
// Drop it:
db.users.dropIndex({ status: 1 })
```

### Performance Tips

✅ **Create indexes for frequent queries**  
✅ **Use compound indexes** for multi-field queries  
✅ **Put equality filters first** in compound indexes  
✅ **Use covered queries** when possible  
✅ **Limit number of indexes** (each index has write cost)  
✅ **Use partial indexes** for sparse data  
✅ **Monitor index usage** and remove unused indexes  
✅ **Consider index size** vs. RAM  
✅ **Use TTL indexes** for time-based data  
✅ **Test with explain()** before deploying  

### Common Pitfalls

❌ **Too many indexes** - Slows down writes  
❌ **Wrong field order** in compound indexes  
❌ **Not using indexes** for sort operations  
❌ **Creating indexes on high-cardinality fields** without need  
❌ **Not monitoring index usage**  
❌ **Forgetting to use same collation** in queries  
❌ **Using $where or $regex** without anchors (can't use index)  

---

## Index Strategies by Use Case

### High-Read Applications
```javascript
// Create indexes for all common queries
db.products.createIndex({ category: 1, price: 1 })
db.products.createIndex({ tags: 1 })
db.products.createIndex({ "rating.average": -1 })
```

### High-Write Applications
```javascript
// Minimize indexes, use partial indexes
db.logs.createIndex(
  { level: 1, timestamp: -1 },
  { 
    partialFilterExpression: { 
      level: { $in: ["error", "critical"] }
    }
  }
)
```

### Time-Series Data
```javascript
// Use TTL index for automatic cleanup
db.metrics.createIndex(
  { timestamp: 1 },
  { expireAfterSeconds: 86400 }  // 24 hours
)

// Compound index for queries
db.metrics.createIndex({ 
  deviceId: 1, 
  timestamp: -1 
})
```

### Full-Text Search
```javascript
// Text index with weights
db.articles.createIndex(
  { title: "text", content: "text", tags: "text" },
  { 
    weights: { 
      title: 10, 
      tags: 5, 
      content: 1 
    },
    name: "article_text_idx"
  }
)
```

---

**Quick Links:**
- [CRUD Cheatsheet](./crud-cheatsheet.md)
- [Query Operators Cheatsheet](./query-operators-cheatsheet.md)
- [Aggregation Cheatsheet](./aggregation-cheatsheet.md)

