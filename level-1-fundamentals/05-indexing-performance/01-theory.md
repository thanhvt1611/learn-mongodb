# 📚 Indexing & Performance - Lý Thuyết

Hiểu cách tạo indexes và tối ưu hóa performance.

## 🎯 Mục Tiêu

Sau khi hoàn thành module này, bạn sẽ:
- Hiểu indexes trong MongoDB
- Biết các loại indexes
- Tạo và quản lý indexes
- Tối ưu hóa queries
- Sử dụng explain() để phân tích

---

## 📖 1. Index Basics

### 1.1 What is an Index?

Index là cấu trúc dữ liệu giúp tăng tốc độ truy vấn.

**Ưu điểm:**
✅ Tăng tốc độ truy vấn  
✅ Giảm CPU usage  
✅ Giảm disk I/O  

**Nhược điểm:**
❌ Chiếm thêm disk space  
❌ Làm chậm write operations  
❌ Cần maintain  

---

### 1.2 Default Index

MongoDB tự động tạo index trên `_id` field.

```javascript
// _id index luôn tồn tại
db.collection.find({ _id: ObjectId(...) })  // Fast
```

---

## 📖 2. Index Types

### 2.1 Single Field Index

```javascript
// Create index on age field
db.collection.createIndex({ age: 1 })

// Query using index
db.collection.find({ age: 30 })
```

---

### 2.2 Compound Index

```javascript
// Create index on multiple fields
db.collection.createIndex({ status: 1, age: -1 })

// Queries using index
db.collection.find({ status: 'active', age: { $gt: 25 } })
db.collection.find({ status: 'active' })
```

---

### 2.3 Text Index

```javascript
// Create text index
db.collection.createIndex({ title: 'text', description: 'text' })

// Text search
db.collection.find({ $text: { $search: 'mongodb' } })
```

---

### 2.4 Unique Index

```javascript
// Create unique index
db.collection.createIndex({ email: 1 }, { unique: true })

// Prevents duplicate emails
```

---

### 2.5 Sparse Index

```javascript
// Create sparse index (skip documents without field)
db.collection.createIndex({ phone: 1 }, { sparse: true })
```

---

### 2.6 TTL Index

```javascript
// Create TTL index (auto-delete after 3600 seconds)
db.collection.createIndex({ createdAt: 1 }, { expireAfterSeconds: 3600 })
```

---

## 📖 3. Index Operations

### 3.1 Create Index

```javascript
// Single field
await collection.createIndex({ age: 1 });

// Compound
await collection.createIndex({ status: 1, age: -1 });

// With options
await collection.createIndex({ email: 1 }, { unique: true });
```

---

### 3.2 List Indexes

```javascript
const indexes = await collection.listIndexes().toArray();
console.log(indexes);
```

---

### 3.3 Drop Index

```javascript
// Drop specific index
await collection.dropIndex('age_1');

// Drop all indexes (except _id)
await collection.dropIndexes();
```

---

## 📖 4. Query Optimization

### 4.1 explain()

```javascript
const explanation = await collection.find({ age: 30 }).explain('executionStats');
console.log(explanation);

// Key metrics:
// - executionStages.stage: COLLSCAN (bad) vs IXSCAN (good)
// - executionStages.nReturned: documents returned
// - executionStages.totalDocsExamined: documents scanned
```

---

### 4.2 Index Selection

**Good:**
```javascript
// Index exists on age
db.collection.find({ age: 30 })
```

**Bad:**
```javascript
// No index, full collection scan
db.collection.find({ middleName: 'John' })
```

---

### 4.3 Query Patterns

**Efficient:**
```javascript
// Uses index
db.collection.find({ status: 'active', age: { $gt: 25 } })
```

**Inefficient:**
```javascript
// Doesn't use index
db.collection.find({ age: { $gt: 25 }, status: 'active' })
```

---

## 📖 5. Index Best Practices

### 5.1 Index Strategy

1. **Identify slow queries** - Use explain()
2. **Create indexes** - On frequently queried fields
3. **Monitor** - Check index usage
4. **Remove unused** - Clean up old indexes

---

### 5.2 Compound Index Order

**ESR Rule:**
- **E**quality: Fields with equality conditions first
- **S**ort: Fields used for sorting
- **R**ange: Fields with range conditions

```javascript
// Query: status = 'active', age > 25, sorted by name
// Index: { status: 1, name: 1, age: 1 }
db.collection.createIndex({ status: 1, name: 1, age: 1 });
```

---

### 5.3 Index Size

```javascript
// Check index size
const stats = await collection.stats();
console.log(stats.indexSizes);
```

---

## 📖 6. Practical Examples

### 6.1 User Collection

```javascript
// Frequently queried fields
await collection.createIndex({ email: 1 }, { unique: true });
await collection.createIndex({ status: 1, createdAt: -1 });
await collection.createIndex({ tags: 1 });
```

---

### 6.2 Product Collection

```javascript
// E-commerce indexes
await collection.createIndex({ sku: 1 }, { unique: true });
await collection.createIndex({ category: 1, price: 1 });
await collection.createIndex({ inStock: 1, price: 1 });
```

---

## 📖 7. Performance Monitoring

### 7.1 Slow Query Log

```javascript
// Enable profiling
await db.setProfilingLevel(1, { slowms: 100 });

// Query slow queries
const slowQueries = await db.collection('system.profile')
  .find({ millis: { $gt: 100 } })
  .toArray();
```

---

### 7.2 Index Statistics

```javascript
// Get index statistics
const stats = await collection.aggregate([
  { $indexStats: {} }
]).toArray();
```

---

## 🎓 Tóm Tắt

| Index Type | Use Case |
|-----------|----------|
| **Single Field** | Simple queries |
| **Compound** | Multiple conditions |
| **Text** | Full-text search |
| **Unique** | Prevent duplicates |
| **Sparse** | Optional fields |
| **TTL** | Auto-expiration |

---

**Bạn đã hiểu indexing! Hãy tiếp tục với phần thực hành. 🚀**

