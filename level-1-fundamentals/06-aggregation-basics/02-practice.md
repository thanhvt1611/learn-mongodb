# 🛠️ Aggregation Basics - Thực Hành

Thực hành aggregation pipeline.

---

## 🔧 Bước 1: Setup Sample Data

### 1.1 Tạo File `src/aggregation-demo.js`

```javascript
const { MongoClient } = require('mongodb');
require('dotenv').config();

async function setupSampleData(collection) {
  await collection.deleteMany({});
  
  await collection.insertMany([
    { name: 'Laptop', category: 'electronics', price: 1000, quantity: 5 },
    { name: 'Mouse', category: 'electronics', price: 50, quantity: 20 },
    { name: 'Desk', category: 'furniture', price: 300, quantity: 3 },
    { name: 'Chair', category: 'furniture', price: 150, quantity: 8 },
    { name: 'Monitor', category: 'electronics', price: 300, quantity: 10 }
  ]);
  
  console.log('✅ Sample data inserted');
}

async function basicAggregation(collection) {
  console.log('\n📊 Basic Aggregation:');
  
  // $match
  const matched = await collection.aggregate([
    { $match: { category: 'electronics' } }
  ]).toArray();
  console.log('✅ $match (electronics):', matched.length);
  
  // $group with $sum
  const grouped = await collection.aggregate([
    {
      $group: {
        _id: '$category',
        total: { $sum: '$price' },
        count: { $sum: 1 }
      }
    }
  ]).toArray();
  console.log('✅ $group (by category):');
  grouped.forEach(g => {
    console.log(`   ${g._id}: ${g.count} items, $${g.total}`);
  });
  
  // $sort
  const sorted = await collection.aggregate([
    { $sort: { price: -1 } },
    { $limit: 3 }
  ]).toArray();
  console.log('✅ $sort (top 3 expensive):');
  sorted.forEach(s => {
    console.log(`   ${s.name}: $${s.price}`);
  });
}

async function main() {
  const client = new MongoClient(process.env.MONGODB_URI);
  
  try {
    await client.connect();
    const db = client.db(process.env.DB_NAME);
    const collection = db.collection('products');
    
    await setupSampleData(collection);
    await basicAggregation(collection);
    
  } finally {
    await client.close();
  }
}

main();
```

---

## 🔧 Bước 2: Aggregation Operators

### 2.1 Tạo File `src/aggregation-operators.js`

```javascript
const { MongoClient } = require('mongodb');
require('dotenv').config();

async function aggregationOperators(collection) {
  console.log('🔢 Aggregation Operators:');
  
  // $sum
  const sum = await collection.aggregate([
    {
      $group: {
        _id: null,
        totalPrice: { $sum: '$price' },
        totalQuantity: { $sum: '$quantity' }
      }
    }
  ]).toArray();
  console.log('✅ $sum:', sum[0]);
  
  // $avg
  const avg = await collection.aggregate([
    {
      $group: {
        _id: '$category',
        avgPrice: { $avg: '$price' }
      }
    }
  ]).toArray();
  console.log('✅ $avg (by category):');
  avg.forEach(a => {
    console.log(`   ${a._id}: $${a.avgPrice.toFixed(2)}`);
  });
  
  // $min, $max
  const minMax = await collection.aggregate([
    {
      $group: {
        _id: '$category',
        minPrice: { $min: '$price' },
        maxPrice: { $max: '$price' }
      }
    }
  ]).toArray();
  console.log('✅ $min/$max (by category):');
  minMax.forEach(m => {
    console.log(`   ${m._id}: $${m.minPrice} - $${m.maxPrice}`);
  });
  
  // $push
  const push = await collection.aggregate([
    {
      $group: {
        _id: '$category',
        items: { $push: '$name' }
      }
    }
  ]).toArray();
  console.log('✅ $push (items by category):');
  push.forEach(p => {
    console.log(`   ${p._id}: ${p.items.join(', ')}`);
  });
}

async function main() {
  const client = new MongoClient(process.env.MONGODB_URI);
  
  try {
    await client.connect();
    const db = client.db(process.env.DB_NAME);
    const collection = db.collection('products');
    
    await aggregationOperators(collection);
    
  } finally {
    await client.close();
  }
}

main();
```

---

## 🔧 Bước 3: Complex Pipelines

### 3.1 Tạo File `src/complex-pipelines.js`

```javascript
const { MongoClient } = require('mongodb');
require('dotenv').config();

async function complexPipelines(collection) {
  console.log('🔗 Complex Pipelines:');
  
  // Pipeline 1: Total value by category
  console.log('\n📊 Pipeline 1: Total value by category');
  const p1 = await collection.aggregate([
    {
      $group: {
        _id: '$category',
        totalValue: { $sum: { $multiply: ['$price', '$quantity'] } },
        count: { $sum: 1 }
      }
    },
    { $sort: { totalValue: -1 } }
  ]).toArray();
  p1.forEach(p => {
    console.log(`  ${p._id}: $${p.totalValue} (${p.count} items)`);
  });
  
  // Pipeline 2: Average price by category, sorted
  console.log('\n📊 Pipeline 2: Average price by category');
  const p2 = await collection.aggregate([
    {
      $group: {
        _id: '$category',
        avgPrice: { $avg: '$price' },
        minPrice: { $min: '$price' },
        maxPrice: { $max: '$price' }
      }
    },
    { $sort: { avgPrice: -1 } }
  ]).toArray();
  p2.forEach(p => {
    console.log(`  ${p._id}: avg $${p.avgPrice.toFixed(2)}`);
  });
  
  // Pipeline 3: Top products by value
  console.log('\n📊 Pipeline 3: Top 3 products by value');
  const p3 = await collection.aggregate([
    {
      $project: {
        name: 1,
        category: 1,
        value: { $multiply: ['$price', '$quantity'] }
      }
    },
    { $sort: { value: -1 } },
    { $limit: 3 }
  ]).toArray();
  p3.forEach(p => {
    console.log(`  ${p.name}: $${p.value}`);
  });
}

async function main() {
  const client = new MongoClient(process.env.MONGODB_URI);
  
  try {
    await client.connect();
    const db = client.db(process.env.DB_NAME);
    const collection = db.collection('products');
    
    await complexPipelines(collection);
    
  } finally {
    await client.close();
  }
}

main();
```

---

## 🔧 Bước 4: Chạy Scripts

### 4.1 Chạy Aggregation Demo

```bash
node src/aggregation-demo.js
```

**Expected Output:**
```
✅ Sample data inserted

📊 Basic Aggregation:
✅ $match (electronics): 3
✅ $group (by category):
   electronics: 3 items, $1350
   furniture: 2 items, $450
✅ $sort (top 3 expensive):
   Laptop: $1000
   Desk: $300
   Monitor: $300
```

---

## ✅ Checklist Thực Hành

- [ ] Thực hành $match stage
- [ ] Thực hành $group stage
- [ ] Thực hành $sort stage
- [ ] Thực hành aggregation operators
- [ ] Thực hành complex pipelines

---

## 💡 Key Takeaways

✅ Aggregation pipeline concept  
✅ $match, $group, $sort stages  
✅ Accumulator operators ($sum, $avg, $min, $max)  
✅ Array operators ($push, $addToSet)  
✅ Complex pipelines  

---

**Bạn đã thực hành thành công! Hãy tiếp tục với bài tập. 🚀**

