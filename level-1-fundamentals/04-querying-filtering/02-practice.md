# 🛠️ Querying & Filtering - Thực Hành

Thực hành các query operators và filtering.

---

## 🔧 Bước 1: Setup Sample Data

### 1.1 Tạo File `src/query-demo.js`

```javascript
const { MongoClient } = require('mongodb');
require('dotenv').config();

async function setupSampleData(collection) {
  await collection.deleteMany({});
  
  await collection.insertMany([
    { name: 'John', age: 30, status: 'active', tags: ['developer', 'mongodb'] },
    { name: 'Jane', age: 25, status: 'active', tags: ['designer', 'ui'] },
    { name: 'Bob', age: 35, status: 'inactive', tags: ['developer', 'python'] },
    { name: 'Alice', age: 28, status: 'active', tags: ['developer', 'nodejs'] },
    { name: 'Charlie', age: 32, status: 'pending', tags: ['manager'] }
  ]);
  
  console.log('✅ Sample data inserted');
}

async function main() {
  const client = new MongoClient(process.env.MONGODB_URI);
  
  try {
    await client.connect();
    const db = client.db(process.env.DB_NAME);
    const collection = db.collection('users');
    
    await setupSampleData(collection);
    
    // Run query examples
    await comparisonOperators(collection);
    await logicalOperators(collection);
    await arrayOperators(collection);
    await cursorMethods(collection);
    
  } finally {
    await client.close();
  }
}

main();
```

---

## 🔧 Bước 2: Comparison Operators

### 2.1 Thêm Function

```javascript
async function comparisonOperators(collection) {
  console.log('\n🔍 Comparison Operators:');
  
  // $eq
  const eq = await collection.find({ age: { $eq: 30 } }).toArray();
  console.log('✅ $eq (age = 30):', eq.length);
  
  // $ne
  const ne = await collection.find({ age: { $ne: 30 } }).toArray();
  console.log('✅ $ne (age ≠ 30):', ne.length);
  
  // $gt
  const gt = await collection.find({ age: { $gt: 30 } }).toArray();
  console.log('✅ $gt (age > 30):', gt.length);
  
  // $gte
  const gte = await collection.find({ age: { $gte: 30 } }).toArray();
  console.log('✅ $gte (age ≥ 30):', gte.length);
  
  // $lt
  const lt = await collection.find({ age: { $lt: 30 } }).toArray();
  console.log('✅ $lt (age < 30):', lt.length);
  
  // $lte
  const lte = await collection.find({ age: { $lte: 30 } }).toArray();
  console.log('✅ $lte (age ≤ 30):', lte.length);
  
  // $in
  const in_op = await collection.find({ status: { $in: ['active', 'pending'] } }).toArray();
  console.log('✅ $in (status in [active, pending]):', in_op.length);
  
  // $nin
  const nin = await collection.find({ status: { $nin: ['inactive'] } }).toArray();
  console.log('✅ $nin (status not in [inactive]):', nin.length);
}
```

---

## 🔧 Bước 3: Logical Operators

### 3.1 Thêm Function

```javascript
async function logicalOperators(collection) {
  console.log('\n🔗 Logical Operators:');
  
  // $and (implicit)
  const and1 = await collection.find({ age: { $gt: 25, $lt: 35 } }).toArray();
  console.log('✅ Implicit $and (25 < age < 35):', and1.length);
  
  // $and (explicit)
  const and2 = await collection.find({
    $and: [{ age: { $gt: 25 } }, { status: 'active' }]
  }).toArray();
  console.log('✅ Explicit $and (age > 25 AND active):', and2.length);
  
  // $or
  const or = await collection.find({
    $or: [{ age: { $lt: 25 } }, { age: { $gt: 35 } }]
  }).toArray();
  console.log('✅ $or (age < 25 OR age > 35):', or.length);
  
  // $nor
  const nor = await collection.find({
    $nor: [{ age: { $lt: 25 } }, { age: { $gt: 35 } }]
  }).toArray();
  console.log('✅ $nor (NOT (age < 25 OR age > 35)):', nor.length);
  
  // $not
  const not = await collection.find({ age: { $not: { $gt: 30 } } }).toArray();
  console.log('✅ $not (NOT age > 30):', not.length);
}
```

---

## 🔧 Bước 4: Array Operators

### 4.1 Thêm Function

```javascript
async function arrayOperators(collection) {
  console.log('\n📦 Array Operators:');
  
  // $all
  const all = await collection.find({
    tags: { $all: ['developer'] }
  }).toArray();
  console.log('✅ $all (has developer tag):', all.length);
  
  // $in (array)
  const in_arr = await collection.find({
    tags: { $in: ['mongodb', 'nodejs'] }
  }).toArray();
  console.log('✅ $in (has mongodb or nodejs):', in_arr.length);
  
  // $size
  const size = await collection.find({
    tags: { $size: 2 }
  }).toArray();
  console.log('✅ $size (exactly 2 tags):', size.length);
  
  // $elemMatch
  const elemMatch = await collection.find({
    tags: { $elemMatch: { $regex: 'dev' } }
  }).toArray();
  console.log('✅ $elemMatch (tag contains dev):', elemMatch.length);
}
```

---

## 🔧 Bước 5: Cursor Methods

### 5.1 Thêm Function

```javascript
async function cursorMethods(collection) {
  console.log('\n🎯 Cursor Methods:');
  
  // limit
  const limited = await collection.find({}).limit(2).toArray();
  console.log('✅ limit(2):', limited.length);
  
  // skip
  const skipped = await collection.find({}).skip(2).toArray();
  console.log('✅ skip(2):', skipped.length);
  
  // skip + limit (pagination)
  const page = await collection.find({}).skip(1).limit(2).toArray();
  console.log('✅ skip(1).limit(2):', page.length);
  
  // sort ascending
  const sortAsc = await collection.find({}).sort({ age: 1 }).toArray();
  console.log('✅ sort(age: 1):', sortAsc.map(u => u.name).join(', '));
  
  // sort descending
  const sortDesc = await collection.find({}).sort({ age: -1 }).toArray();
  console.log('✅ sort(age: -1):', sortDesc.map(u => u.name).join(', '));
  
  // project
  const projected = await collection.find({}).project({ name: 1, age: 1, _id: 0 }).toArray();
  console.log('✅ project(name, age):', projected[0]);
  
  // countDocuments
  const count = await collection.countDocuments({ status: 'active' });
  console.log('✅ countDocuments(active):', count);
}
```

---

## 🔧 Bước 6: Complex Queries

### 6.1 Tạo File `src/complex-queries.js`

```javascript
const { MongoClient } = require('mongodb');
require('dotenv').config();

async function complexQueries() {
  const client = new MongoClient(process.env.MONGODB_URI);
  
  try {
    await client.connect();
    const db = client.db(process.env.DB_NAME);
    const collection = db.collection('users');
    
    console.log('🔍 Complex Queries:');
    
    // Range query
    const range = await collection.find({
      age: { $gte: 25, $lte: 35 }
    }).toArray();
    console.log('✅ Range (25 ≤ age ≤ 35):', range.length);
    
    // Multiple conditions
    const multi = await collection.find({
      age: { $gte: 25 },
      status: 'active',
      tags: { $in: ['developer'] }
    }).toArray();
    console.log('✅ Multiple conditions:', multi.length);
    
    // Nested document
    const nested = await collection.find({
      'address.city': 'NYC'
    }).toArray();
    console.log('✅ Nested query:', nested.length);
    
    // Combined with cursor methods
    const combined = await collection.find({
      status: 'active'
    })
      .sort({ age: 1 })
      .limit(3)
      .toArray();
    console.log('✅ Combined query:', combined.length);
    
  } finally {
    await client.close();
  }
}

complexQueries();
```

---

## 🔧 Bước 7: Chạy Scripts

### 7.1 Chạy Query Demo

```bash
node src/query-demo.js
```

**Expected Output:**
```
✅ Sample data inserted

🔍 Comparison Operators:
✅ $eq (age = 30): 1
✅ $ne (age ≠ 30): 4
✅ $gt (age > 30): 2
✅ $gte (age ≥ 30): 3
✅ $lt (age < 30): 2
✅ $lte (age ≤ 30): 3
✅ $in (status in [active, pending]): 4
✅ $nin (status not in [inactive]): 4

🔗 Logical Operators:
✅ Implicit $and (25 < age < 35): 3
✅ Explicit $and (age > 25 AND active): 3
✅ $or (age < 25 OR age > 35): 2
✅ $nor (NOT (age < 25 OR age > 35)): 3
✅ $not (NOT age > 30): 3

📦 Array Operators:
✅ $all (has developer tag): 3
✅ $in (has mongodb or nodejs): 1
✅ $size (exactly 2 tags): 4
✅ $elemMatch (tag contains dev): 3

🎯 Cursor Methods:
✅ limit(2): 2
✅ skip(2): 3
✅ skip(1).limit(2): 2
✅ sort(age: 1): Jane, Alice, John, Charlie, Bob
✅ sort(age: -1): Bob, Charlie, John, Alice, Jane
✅ project(name, age): { name: 'Jane', age: 25 }
✅ countDocuments(active): 3
```

---

## ✅ Checklist Thực Hành

- [ ] Thực hành comparison operators
- [ ] Thực hành logical operators
- [ ] Thực hành array operators
- [ ] Thực hành cursor methods
- [ ] Thực hành complex queries

---

## 💡 Key Takeaways

✅ Comparison operators ($eq, $ne, $gt, $lt, $in)  
✅ Logical operators ($and, $or, $not, $nor)  
✅ Array operators ($all, $in, $size, $elemMatch)  
✅ Cursor methods (limit, skip, sort, project)  
✅ Complex queries  

---

**Bạn đã thực hành thành công! Hãy tiếp tục với bài tập. 🚀**

