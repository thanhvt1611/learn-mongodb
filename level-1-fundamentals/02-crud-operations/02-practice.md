# 🛠️ CRUD Operations - Thực Hành

Thực hành các phép toán Create, Read, Update, Delete.

---

## 🔧 Bước 1: Setup

### 1.1 Tạo File `src/crud-demo.js`

```javascript
const { MongoClient } = require('mongodb');
require('dotenv').config();

const uri = process.env.MONGODB_URI;
const dbName = process.env.DB_NAME;

async function main() {
  const client = new MongoClient(uri);
  
  try {
    await client.connect();
    const db = client.db(dbName);
    const users = db.collection('users');
    
    // Clear collection
    await users.deleteMany({});
    console.log('✅ Collection cleared');
    
    // Run CRUD operations
    await createOperations(users);
    await readOperations(users);
    await updateOperations(users);
    await deleteOperations(users);
    
  } finally {
    await client.close();
  }
}

main();
```

---

## 🔧 Bước 2: CREATE Operations

### 2.1 insertOne()

```javascript
async function createOperations(collection) {
  console.log('\n📝 CREATE Operations');
  
  // insertOne
  const result1 = await collection.insertOne({
    name: 'John',
    email: 'john@example.com',
    age: 30,
    tags: ['mongodb', 'nodejs']
  });
  console.log('✅ insertOne:', result1.insertedId);
  
  // insertMany
  const result2 = await collection.insertMany([
    { name: 'Jane', email: 'jane@example.com', age: 25 },
    { name: 'Bob', email: 'bob@example.com', age: 35 },
    { name: 'Alice', email: 'alice@example.com', age: 28 }
  ]);
  console.log('✅ insertMany:', result2.insertedIds.length, 'documents');
}
```

---

## 🔧 Bước 3: READ Operations

### 3.1 findOne() & find()

```javascript
async function readOperations(collection) {
  console.log('\n🔍 READ Operations');
  
  // findOne
  const user = await collection.findOne({ name: 'John' });
  console.log('✅ findOne:', user.name, user.email);
  
  // find all
  const allUsers = await collection.find({}).toArray();
  console.log('✅ find all:', allUsers.length, 'users');
  
  // find with filter
  const adults = await collection.find({ age: { $gte: 30 } }).toArray();
  console.log('✅ find (age >= 30):', adults.length, 'users');
  
  // find with sort
  const sorted = await collection
    .find({})
    .sort({ age: -1 })
    .toArray();
  console.log('✅ find sorted by age:', sorted.map(u => u.name).join(', '));
  
  // find with limit
  const limited = await collection
    .find({})
    .limit(2)
    .toArray();
  console.log('✅ find limit 2:', limited.length, 'users');
  
  // find with projection
  const names = await collection
    .find({})
    .project({ name: 1, email: 1, _id: 0 })
    .toArray();
  console.log('✅ find projection:', names[0]);
  
  // countDocuments
  const count = await collection.countDocuments({ age: { $gte: 30 } });
  console.log('✅ countDocuments (age >= 30):', count);
}
```

---

## 🔧 Bước 4: UPDATE Operations

### 4.1 updateOne() & updateMany()

```javascript
async function updateOperations(collection) {
  console.log('\n✏️ UPDATE Operations');
  
  // updateOne with $set
  const result1 = await collection.updateOne(
    { name: 'John' },
    { $set: { age: 31 } }
  );
  console.log('✅ updateOne:', result1.modifiedCount, 'document modified');
  
  // updateMany with $set
  const result2 = await collection.updateMany(
    { age: { $lt: 30 } },
    { $set: { status: 'junior' } }
  );
  console.log('✅ updateMany:', result2.modifiedCount, 'documents modified');
  
  // updateOne with $inc
  const result3 = await collection.updateOne(
    { name: 'Jane' },
    { $inc: { age: 1 } }
  );
  console.log('✅ updateOne $inc:', result3.modifiedCount, 'document modified');
  
  // updateOne with $push
  const result4 = await collection.updateOne(
    { name: 'John' },
    { $push: { tags: 'database' } }
  );
  console.log('✅ updateOne $push:', result4.modifiedCount, 'document modified');
  
  // replaceOne
  const result5 = await collection.replaceOne(
    { name: 'Bob' },
    { name: 'Bob Smith', email: 'bob.smith@example.com', age: 36 }
  );
  console.log('✅ replaceOne:', result5.modifiedCount, 'document replaced');
}
```

---

## 🔧 Bước 5: DELETE Operations

### 5.1 deleteOne() & deleteMany()

```javascript
async function deleteOperations(collection) {
  console.log('\n🗑️ DELETE Operations');
  
  // deleteOne
  const result1 = await collection.deleteOne({ name: 'Alice' });
  console.log('✅ deleteOne:', result1.deletedCount, 'document deleted');
  
  // deleteMany
  const result2 = await collection.deleteMany({ age: { $lt: 25 } });
  console.log('✅ deleteMany:', result2.deletedCount, 'documents deleted');
  
  // Verify
  const remaining = await collection.countDocuments({});
  console.log('✅ Remaining documents:', remaining);
}
```

---

## 🔧 Bước 6: Bulk Operations

### 6.1 bulkWrite()

```javascript
async function bulkOperations(collection) {
  console.log('\n📦 BULK Operations');
  
  const result = await collection.bulkWrite([
    {
      insertOne: {
        document: { name: 'Charlie', email: 'charlie@example.com', age: 32 }
      }
    },
    {
      updateOne: {
        filter: { name: 'John' },
        update: { $set: { age: 32 } }
      }
    },
    {
      deleteOne: {
        filter: { name: 'Jane' }
      }
    }
  ]);
  
  console.log('✅ bulkWrite:');
  console.log('   - Inserted:', result.insertedCount);
  console.log('   - Modified:', result.modifiedCount);
  console.log('   - Deleted:', result.deletedCount);
}
```

---

## 🔧 Bước 7: Query Operators

### 7.1 Comparison & Logical Operators

```javascript
async function queryOperators(collection) {
  console.log('\n🔎 Query Operators');
  
  // Comparison operators
  const gt = await collection.find({ age: { $gt: 30 } }).toArray();
  console.log('✅ $gt (age > 30):', gt.length);
  
  const lte = await collection.find({ age: { $lte: 30 } }).toArray();
  console.log('✅ $lte (age <= 30):', lte.length);
  
  const in_op = await collection.find({ name: { $in: ['John', 'Jane'] } }).toArray();
  console.log('✅ $in (name in [John, Jane]):', in_op.length);
  
  // Logical operators
  const and = await collection.find({
    $and: [{ age: { $gt: 25 } }, { age: { $lt: 35 } }]
  }).toArray();
  console.log('✅ $and (25 < age < 35):', and.length);
  
  const or = await collection.find({
    $or: [{ age: { $lt: 25 } }, { age: { $gt: 35 } }]
  }).toArray();
  console.log('✅ $or (age < 25 or age > 35):', or.length);
}
```

---

## 🔧 Bước 8: Chạy Script

### 8.1 Tạo File `src/run-crud.js`

```javascript
const { MongoClient } = require('mongodb');
require('dotenv').config();

const uri = process.env.MONGODB_URI;
const dbName = process.env.DB_NAME;

async function main() {
  const client = new MongoClient(uri);
  
  try {
    await client.connect();
    const db = client.db(dbName);
    const users = db.collection('users');
    
    // Clear collection
    await users.deleteMany({});
    
    // Run all operations
    await createOperations(users);
    await readOperations(users);
    await updateOperations(users);
    await deleteOperations(users);
    await bulkOperations(users);
    await queryOperators(users);
    
  } finally {
    await client.close();
  }
}

// Include all functions from above
// ...

main();
```

### 8.2 Chạy Script

```bash
node src/run-crud.js
```

**Expected Output:**
```
✅ Collection cleared

📝 CREATE Operations
✅ insertOne: ObjectId(...)
✅ insertMany: 4 documents

🔍 READ Operations
✅ findOne: John john@example.com
✅ find all: 5 users
...

✏️ UPDATE Operations
✅ updateOne: 1 document modified
...

🗑️ DELETE Operations
✅ deleteOne: 1 document deleted
...

📦 BULK Operations
✅ bulkWrite:
   - Inserted: 1
   - Modified: 1
   - Deleted: 1

🔎 Query Operators
✅ $gt (age > 30): 2
...
```

---

## ✅ Checklist Thực Hành

- [ ] Thực hành CREATE operations
- [ ] Thực hành READ operations
- [ ] Thực hành UPDATE operations
- [ ] Thực hành DELETE operations
- [ ] Thực hành BULK operations
- [ ] Thực hành Query operators

---

## 💡 Key Takeaways

✅ insertOne/insertMany  
✅ findOne/find  
✅ updateOne/updateMany  
✅ deleteOne/deleteMany  
✅ bulkWrite  
✅ Query operators  

---

**Bạn đã thực hành thành công! Hãy tiếp tục với bài tập. 🚀**

