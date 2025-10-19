# 📚 CRUD Operations - Lý Thuyết

Hiểu các phép toán Create, Read, Update, Delete trong MongoDB.

## 🎯 Mục Tiêu

Sau khi hoàn thành module này, bạn sẽ:
- Hiểu CRUD operations
- Biết cách thêm documents
- Biết cách truy vấn documents
- Biết cách cập nhật documents
- Biết cách xóa documents
- Sử dụng bulk operations

---

## 📖 1. CREATE Operations

### 1.1 insertOne()

Thêm một document vào collection.

```javascript
const result = await collection.insertOne({
  name: 'John',
  email: 'john@example.com',
  age: 30
});

// Result:
// {
//   acknowledged: true,
//   insertedId: ObjectId('...')
// }
```

**Ưu điểm:**
✅ Đơn giản  
✅ Trả về insertedId  
✅ Atomic operation  

---

### 1.2 insertMany()

Thêm nhiều documents cùng lúc.

```javascript
const result = await collection.insertMany([
  { name: 'John', age: 30 },
  { name: 'Jane', age: 25 },
  { name: 'Bob', age: 35 }
]);

// Result:
// {
//   acknowledged: true,
//   insertedIds: [ObjectId(...), ObjectId(...), ObjectId(...)]
// }
```

**Options:**
```javascript
await collection.insertMany(docs, {
  ordered: true  // Stop on first error (default)
});

await collection.insertMany(docs, {
  ordered: false // Continue on errors
});
```

---

## 📖 2. READ Operations

### 2.1 findOne()

Tìm một document.

```javascript
const user = await collection.findOne({ email: 'john@example.com' });

// Result:
// {
//   _id: ObjectId(...),
//   name: 'John',
//   email: 'john@example.com',
//   age: 30
// }
```

---

### 2.2 find()

Tìm nhiều documents.

```javascript
const cursor = collection.find({ age: { $gt: 25 } });

// Convert to array
const users = await cursor.toArray();

// Or iterate
for await (const user of cursor) {
  console.log(user);
}
```

**Cursor Methods:**
```javascript
collection.find({})
  .limit(10)           // Limit results
  .skip(5)             // Skip first 5
  .sort({ age: -1 })   // Sort by age descending
  .project({ name: 1 }) // Select fields
  .toArray();
```

---

### 2.3 findById()

Tìm document bằng _id.

```javascript
const { ObjectId } = require('mongodb');

const user = await collection.findOne({
  _id: new ObjectId('507f1f77bcf86cd799439011')
});
```

---

### 2.4 countDocuments()

Đếm documents.

```javascript
const count = await collection.countDocuments({ age: { $gt: 25 } });
// count = 2
```

---

## 📖 3. UPDATE Operations

### 3.1 updateOne()

Cập nhật một document.

```javascript
const result = await collection.updateOne(
  { email: 'john@example.com' },
  { $set: { age: 31 } }
);

// Result:
// {
//   acknowledged: true,
//   modifiedCount: 1,
//   upsertedId: null
// }
```

---

### 3.2 updateMany()

Cập nhật nhiều documents.

```javascript
const result = await collection.updateMany(
  { age: { $lt: 30 } },
  { $set: { status: 'junior' } }
);

// Result:
// {
//   acknowledged: true,
//   modifiedCount: 2,
//   upsertedId: null
// }
```

---

### 3.3 Update Operators

**$set:** Set field value
```javascript
{ $set: { age: 31 } }
```

**$inc:** Increment field
```javascript
{ $inc: { age: 1 } }
```

**$push:** Add to array
```javascript
{ $push: { tags: 'mongodb' } }
```

**$pull:** Remove from array
```javascript
{ $pull: { tags: 'mongodb' } }
```

**$unset:** Remove field
```javascript
{ $unset: { age: '' } }
```

---

### 3.4 replaceOne()

Thay thế toàn bộ document.

```javascript
const result = await collection.replaceOne(
  { _id: ObjectId('...') },
  { name: 'John Doe', age: 31, email: 'john@example.com' }
);
```

---

## 📖 4. DELETE Operations

### 4.1 deleteOne()

Xóa một document.

```javascript
const result = await collection.deleteOne({ email: 'john@example.com' });

// Result:
// {
//   acknowledged: true,
//   deletedCount: 1
// }
```

---

### 4.2 deleteMany()

Xóa nhiều documents.

```javascript
const result = await collection.deleteMany({ age: { $lt: 25 } });

// Result:
// {
//   acknowledged: true,
//   deletedCount: 2
// }
```

---

## 📖 5. Bulk Operations

### 5.1 bulkWrite()

Thực hiện nhiều operations cùng lúc.

```javascript
const result = await collection.bulkWrite([
  {
    insertOne: {
      document: { name: 'John', age: 30 }
    }
  },
  {
    updateOne: {
      filter: { name: 'Jane' },
      update: { $set: { age: 26 } }
    }
  },
  {
    deleteOne: {
      filter: { name: 'Bob' }
    }
  }
]);

// Result:
// {
//   insertedCount: 1,
//   modifiedCount: 1,
//   deletedCount: 1,
//   ...
// }
```

---

### 5.2 Ordered vs Unordered

**Ordered (default):**
```javascript
await collection.bulkWrite(operations, { ordered: true });
// Stop on first error
```

**Unordered:**
```javascript
await collection.bulkWrite(operations, { ordered: false });
// Continue on errors
```

---

## 📖 6. Query Operators

### 6.1 Comparison Operators

```javascript
{ age: { $eq: 30 } }      // Equal
{ age: { $ne: 30 } }      // Not equal
{ age: { $gt: 30 } }      // Greater than
{ age: { $gte: 30 } }     // Greater than or equal
{ age: { $lt: 30 } }      // Less than
{ age: { $lte: 30 } }     // Less than or equal
```

---

### 6.2 Logical Operators

```javascript
{ $and: [{ age: { $gt: 25 } }, { age: { $lt: 35 } }] }
{ $or: [{ age: { $lt: 25 } }, { age: { $gt: 35 } }] }
{ $not: { age: { $gt: 30 } } }
{ $nor: [{ age: { $lt: 25 } }, { age: { $gt: 35 } }] }
```

---

### 6.3 Array Operators

```javascript
{ tags: { $in: ['mongodb', 'nodejs'] } }
{ tags: { $nin: ['mongodb', 'nodejs'] } }
{ tags: { $all: ['mongodb', 'nodejs'] } }
{ tags: { $size: 3 } }
```

---

## 📖 7. Practical Examples

### 7.1 User Management

```javascript
// Create user
await users.insertOne({
  name: 'John',
  email: 'john@example.com',
  age: 30,
  roles: ['user']
});

// Find user
const user = await users.findOne({ email: 'john@example.com' });

// Update user
await users.updateOne(
  { _id: user._id },
  { $set: { age: 31 }, $push: { roles: 'admin' } }
);

// Delete user
await users.deleteOne({ _id: user._id });
```

---

### 7.2 Batch Processing

```javascript
const users = await collection.find({}).toArray();

const operations = users.map(user => ({
  updateOne: {
    filter: { _id: user._id },
    update: { $set: { processed: true } }
  }
}));

await collection.bulkWrite(operations);
```

---

## 🎓 Tóm Tắt

| Operation | Method | Mô Tả |
|-----------|--------|-------|
| **CREATE** | insertOne, insertMany | Thêm documents |
| **READ** | findOne, find | Tìm documents |
| **UPDATE** | updateOne, updateMany | Cập nhật documents |
| **DELETE** | deleteOne, deleteMany | Xóa documents |
| **BULK** | bulkWrite | Nhiều operations |

---

**Bạn đã hiểu CRUD operations! Hãy tiếp tục với phần thực hành. 🚀**

