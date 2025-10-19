# 📝 Indexing & Performance - Bài Tập

Bài tập tự luyện để kiểm tra hiểu biết về indexing.

---

## 📌 Bài Tập 1: Create Indexes

### Yêu Cầu
Tạo các loại indexes khác nhau.

### Bài Tập

```javascript
// Create:
// 1. Single field index on email
// 2. Compound index on status and age
// 3. Unique index on email
// 4. Sparse index on phone

// Expected:
// - 4 indexes created
// - All indexes listed
```

### Gợi Ý Giải Quyết

```javascript
// 1. Single field
await collection.createIndex({ email: 1 });

// 2. Compound
await collection.createIndex({ status: 1, age: -1 });

// 3. Unique
await collection.createIndex({ email: 1 }, { unique: true });

// 4. Sparse
await collection.createIndex({ phone: 1 }, { sparse: true });

// List
const indexes = await collection.listIndexes().toArray();
console.log('Total indexes:', indexes.length);
```

---

## 📌 Bài Tập 2: Query Optimization

### Yêu Cầu
So sánh performance với và không có index.

### Bài Tập

```javascript
// 1. Insert 1000 documents
// 2. Query without index: find age = 30
// 3. Create index on age
// 4. Query with index: find age = 30
// 5. Compare execution stages

// Expected:
// - Without index: COLLSCAN
// - With index: IXSCAN
```

### Gợi Ý Giải Quyết

```javascript
// Insert data
for (let i = 0; i < 1000; i++) {
  await collection.insertOne({ age: Math.random() * 50 + 20 });
}

// Query without index
const explain1 = await collection.find({ age: 30 }).explain('executionStats');
console.log('Without index:', explain1.executionStats.executionStages.stage);

// Create index
await collection.createIndex({ age: 1 });

// Query with index
const explain2 = await collection.find({ age: 30 }).explain('executionStats');
console.log('With index:', explain2.executionStats.executionStages.stage);
```

---

## 📌 Bài Tập 3: Compound Indexes

### Yêu Cầu
Tạo compound index và test queries.

### Bài Tập

```javascript
// Create compound index: { status: 1, age: -1 }

// Test queries:
// 1. status = 'active' AND age > 25 (uses full index)
// 2. status = 'active' (uses partial index)
// 3. age > 25 (doesn't use index)

// Expected:
// - Query 1: IXSCAN
// - Query 2: IXSCAN
// - Query 3: COLLSCAN
```

### Gợi Ý Giải Quyết

```javascript
// Create compound index
await collection.createIndex({ status: 1, age: -1 });

// Query 1
const q1 = await collection.find({
  status: 'active',
  age: { $gt: 25 }
}).explain('executionStats');
console.log('Query 1:', q1.executionStats.executionStages.stage); // IXSCAN

// Query 2
const q2 = await collection.find({
  status: 'active'
}).explain('executionStats');
console.log('Query 2:', q2.executionStats.executionStages.stage); // IXSCAN

// Query 3
const q3 = await collection.find({
  age: { $gt: 25 }
}).explain('executionStats');
console.log('Query 3:', q3.executionStats.executionStages.stage); // COLLSCAN
```

---

## 📌 Bài Tập 4: Index Management

### Yêu Cầu
Quản lý indexes (list, drop, stats).

### Bài Tập

```javascript
// 1. Create 3 indexes
// 2. List all indexes
// 3. Get index sizes
// 4. Drop one index
// 5. Verify remaining indexes

// Expected:
// - 3 indexes created
// - All listed
// - Sizes shown
// - 1 dropped
// - 2 remaining
```

### Gợi Ý Giải Quyết

```javascript
// Create indexes
await collection.createIndex({ email: 1 });
await collection.createIndex({ status: 1 });
await collection.createIndex({ age: 1 });

// List
const indexes = await collection.listIndexes().toArray();
console.log('Total:', indexes.length); // 4 (including _id)

// Get sizes
const stats = await collection.stats();
console.log('Index sizes:', stats.indexSizes);

// Drop
await collection.dropIndex('age_1');

// Verify
const updated = await collection.listIndexes().toArray();
console.log('Remaining:', updated.length); // 3
```

---

## 📌 Bài Tập 5: Unique & Sparse Indexes

### Yêu Cầu
Tạo unique và sparse indexes.

### Bài Tập

```javascript
// 1. Create unique index on email
// 2. Try insert duplicate email (should fail)
// 3. Create sparse index on phone
// 4. Insert documents without phone (should succeed)

// Expected:
// - Unique index prevents duplicates
// - Sparse index allows missing fields
```

### Gợi Ý Giải Quyết

```javascript
// Unique index
await collection.createIndex({ email: 1 }, { unique: true });

// Insert first
await collection.insertOne({ email: 'john@example.com' });

// Try duplicate (fails)
try {
  await collection.insertOne({ email: 'john@example.com' });
} catch (e) {
  console.log('✅ Duplicate prevented');
}

// Sparse index
await collection.createIndex({ phone: 1 }, { sparse: true });

// Insert without phone (succeeds)
await collection.insertOne({ name: 'Jane' }); // No phone
console.log('✅ Sparse index allows missing field');
```

---

## 📌 Bài Tập 6: Coding Challenge

### Yêu Cầu
Viết IndexManager class.

### Challenge

```javascript
// Create IndexManager class with:
// 1. createIndex(field, options)
// 2. createCompoundIndex(fields, options)
// 3. listIndexes()
// 4. dropIndex(name)
// 5. getIndexStats()
// 6. analyzeQuery(query)

// Usage:
// const manager = new IndexManager(collection);
// await manager.createIndex('email', { unique: true });
// await manager.createCompoundIndex(['status', 'age']);
// const stats = await manager.getIndexStats();
```

### Gợi Ý Giải Quyết

```javascript
class IndexManager {
  constructor(collection) {
    this.collection = collection;
  }

  async createIndex(field, options = {}) {
    const indexSpec = { [field]: 1 };
    return await this.collection.createIndex(indexSpec, options);
  }

  async createCompoundIndex(fields, options = {}) {
    const indexSpec = {};
    fields.forEach((field, i) => {
      indexSpec[field] = i % 2 === 0 ? 1 : -1;
    });
    return await this.collection.createIndex(indexSpec, options);
  }

  async listIndexes() {
    return await this.collection.listIndexes().toArray();
  }

  async dropIndex(name) {
    return await this.collection.dropIndex(name);
  }

  async getIndexStats() {
    const stats = await this.collection.stats();
    return stats.indexSizes;
  }

  async analyzeQuery(query) {
    const explanation = await this.collection.find(query).explain('executionStats');
    return {
      stage: explanation.executionStats.executionStages.stage,
      docsExamined: explanation.executionStats.executionStages.totalDocsExamined,
      docsReturned: explanation.executionStats.executionStages.nReturned
    };
  }
}
```

---

## ✅ Checklist Bài Tập

- [ ] Hoàn thành Bài Tập 1: Create Indexes
- [ ] Hoàn thành Bài Tập 2: Query Optimization
- [ ] Hoàn thành Bài Tập 3: Compound Indexes
- [ ] Hoàn thành Bài Tập 4: Index Management
- [ ] Hoàn thành Bài Tập 5: Unique & Sparse Indexes
- [ ] Hoàn thành Bài Tập 6: Coding Challenge

---

## 💡 Key Takeaways

✅ Single field indexes  
✅ Compound indexes  
✅ Unique indexes  
✅ Sparse indexes  
✅ Query optimization  
✅ Index management  

---

**Bạn đã hoàn thành bài tập! Hãy tiếp tục với Module 6. 🚀**

