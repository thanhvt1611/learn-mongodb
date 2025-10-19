# 🛠️ Indexing & Performance - Thực Hành

Thực hành tạo indexes và tối ưu hóa performance.

---

## 🔧 Bước 1: Create Indexes

### 1.1 Tạo File `src/indexing-demo.js`

```javascript
const { MongoClient } = require('mongodb');
require('dotenv').config();

async function createIndexes(collection) {
  console.log('📊 Creating Indexes:');
  
  // Single field index
  const idx1 = await collection.createIndex({ email: 1 });
  console.log('✅ Single field index:', idx1);
  
  // Compound index
  const idx2 = await collection.createIndex({ status: 1, age: -1 });
  console.log('✅ Compound index:', idx2);
  
  // Unique index
  const idx3 = await collection.createIndex({ email: 1 }, { unique: true });
  console.log('✅ Unique index:', idx3);
  
  // Sparse index
  const idx4 = await collection.createIndex({ phone: 1 }, { sparse: true });
  console.log('✅ Sparse index:', idx4);
}

async function listIndexes(collection) {
  console.log('\n📋 Listing Indexes:');
  
  const indexes = await collection.listIndexes().toArray();
  indexes.forEach((idx, i) => {
    console.log(`${i + 1}. ${JSON.stringify(idx.key)}`);
  });
}

async function main() {
  const client = new MongoClient(process.env.MONGODB_URI);
  
  try {
    await client.connect();
    const db = client.db(process.env.DB_NAME);
    const collection = db.collection('users');
    
    // Drop existing indexes
    try {
      await collection.dropIndexes();
    } catch (e) {}
    
    await createIndexes(collection);
    await listIndexes(collection);
    
  } finally {
    await client.close();
  }
}

main();
```

---

## 🔧 Bước 2: Query Optimization

### 2.1 Tạo File `src/query-optimization.js`

```javascript
const { MongoClient } = require('mongodb');
require('dotenv').config();

async function insertSampleData(collection) {
  await collection.deleteMany({});
  
  const users = [];
  for (let i = 0; i < 1000; i++) {
    users.push({
      name: `User ${i}`,
      email: `user${i}@example.com`,
      age: Math.floor(Math.random() * 50) + 20,
      status: ['active', 'inactive', 'pending'][Math.floor(Math.random() * 3)]
    });
  }
  
  await collection.insertMany(users);
  console.log('✅ Inserted 1000 documents');
}

async function explainQuery(collection, query, description) {
  const explanation = await collection.find(query).explain('executionStats');
  const stage = explanation.executionStats.executionStages;
  
  console.log(`\n${description}:`);
  console.log(`  Stage: ${stage.stage}`);
  console.log(`  Docs examined: ${stage.totalDocsExamined}`);
  console.log(`  Docs returned: ${stage.nReturned}`);
  console.log(`  Efficiency: ${(stage.nReturned / stage.totalDocsExamined * 100).toFixed(2)}%`);
}

async function main() {
  const client = new MongoClient(process.env.MONGODB_URI);
  
  try {
    await client.connect();
    const db = client.db(process.env.DB_NAME);
    const collection = db.collection('users');
    
    await insertSampleData(collection);
    
    // Query without index
    console.log('\n🔍 Query WITHOUT Index:');
    await explainQuery(collection, { age: 30 }, 'Find age = 30');
    
    // Create index
    await collection.createIndex({ age: 1 });
    console.log('\n✅ Index created on age');
    
    // Query with index
    console.log('\n🔍 Query WITH Index:');
    await explainQuery(collection, { age: 30 }, 'Find age = 30');
    
  } finally {
    await client.close();
  }
}

main();
```

---

## 🔧 Bước 3: Index Management

### 3.1 Tạo File `src/index-management.js`

```javascript
const { MongoClient } = require('mongodb');
require('dotenv').config();

async function manageIndexes(collection) {
  console.log('📊 Index Management:');
  
  // Create indexes
  await collection.createIndex({ email: 1 }, { unique: true });
  await collection.createIndex({ status: 1, age: -1 });
  await collection.createIndex({ createdAt: 1 });
  
  // List indexes
  const indexes = await collection.listIndexes().toArray();
  console.log(`\n✅ Total indexes: ${indexes.length}`);
  indexes.forEach((idx, i) => {
    console.log(`${i + 1}. ${JSON.stringify(idx.key)}`);
  });
  
  // Get index size
  const stats = await collection.stats();
  console.log(`\n📈 Index Sizes:`);
  Object.entries(stats.indexSizes).forEach(([name, size]) => {
    console.log(`  ${name}: ${(size / 1024).toFixed(2)} KB`);
  });
  
  // Drop specific index
  console.log(`\n🗑️ Dropping index: createdAt_1`);
  await collection.dropIndex('createdAt_1');
  
  // Verify
  const updatedIndexes = await collection.listIndexes().toArray();
  console.log(`✅ Remaining indexes: ${updatedIndexes.length}`);
}

async function main() {
  const client = new MongoClient(process.env.MONGODB_URI);
  
  try {
    await client.connect();
    const db = client.db(process.env.DB_NAME);
    const collection = db.collection('users');
    
    // Drop existing indexes
    try {
      await collection.dropIndexes();
    } catch (e) {}
    
    await manageIndexes(collection);
    
  } finally {
    await client.close();
  }
}

main();
```

---

## 🔧 Bước 4: Compound Indexes

### 4.1 Tạo File `src/compound-indexes.js`

```javascript
const { MongoClient } = require('mongodb');
require('dotenv').config();

async function compoundIndexes(collection) {
  console.log('🔗 Compound Indexes:');
  
  // Create compound index
  await collection.createIndex({ status: 1, age: -1 });
  console.log('✅ Created compound index: { status: 1, age: -1 }');
  
  // Query 1: Uses full index
  console.log('\n📊 Query 1: status = "active" AND age > 25');
  const q1 = await collection.find({
    status: 'active',
    age: { $gt: 25 }
  }).explain('executionStats');
  console.log(`  Stage: ${q1.executionStats.executionStages.stage}`);
  
  // Query 2: Uses partial index (status only)
  console.log('\n📊 Query 2: status = "active"');
  const q2 = await collection.find({
    status: 'active'
  }).explain('executionStats');
  console.log(`  Stage: ${q2.executionStats.executionStages.stage}`);
  
  // Query 3: Doesn't use index
  console.log('\n📊 Query 3: age > 25 (no status)');
  const q3 = await collection.find({
    age: { $gt: 25 }
  }).explain('executionStats');
  console.log(`  Stage: ${q3.executionStats.executionStages.stage}`);
}

async function main() {
  const client = new MongoClient(process.env.MONGODB_URI);
  
  try {
    await client.connect();
    const db = client.db(process.env.DB_NAME);
    const collection = db.collection('users');
    
    // Drop existing indexes
    try {
      await collection.dropIndexes();
    } catch (e) {}
    
    await compoundIndexes(collection);
    
  } finally {
    await client.close();
  }
}

main();
```

---

## 🔧 Bước 5: Chạy Scripts

### 5.1 Chạy Indexing Demo

```bash
node src/indexing-demo.js
```

**Expected Output:**
```
📊 Creating Indexes:
✅ Single field index: email_1
✅ Compound index: status_1_age_-1
✅ Unique index: email_1
✅ Sparse index: phone_1

📋 Listing Indexes:
1. {"_id":1}
2. {"email":1}
3. {"status":1,"age":-1}
4. {"phone":1}
```

---

## ✅ Checklist Thực Hành

- [ ] Thực hành tạo single field indexes
- [ ] Thực hành tạo compound indexes
- [ ] Thực hành tạo unique indexes
- [ ] Thực hành query optimization
- [ ] Thực hành index management

---

## 💡 Key Takeaways

✅ Single field indexes  
✅ Compound indexes  
✅ Unique indexes  
✅ Query optimization  
✅ Index management  

---

**Bạn đã thực hành thành công! Hãy tiếp tục với bài tập. 🚀**

