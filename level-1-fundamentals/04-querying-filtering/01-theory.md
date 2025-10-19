# 📚 Querying & Filtering - Lý Thuyết

Hiểu cách truy vấn và lọc dữ liệu trong MongoDB.

## 🎯 Mục Tiêu

Sau khi hoàn thành module này, bạn sẽ:
- Hiểu query operators
- Biết cách filter dữ liệu
- Sử dụng logical operators
- Sử dụng array operators
- Sử dụng text search

---

## 📖 1. Comparison Operators

### 1.1 $eq (Equal)

```javascript
{ age: { $eq: 30 } }
// Equivalent to: { age: 30 }
```

---

### 1.2 $ne (Not Equal)

```javascript
{ age: { $ne: 30 } }
// Find all users NOT 30 years old
```

---

### 1.3 $gt (Greater Than)

```javascript
{ age: { $gt: 30 } }
// Find users older than 30
```

---

### 1.4 $gte (Greater Than or Equal)

```javascript
{ age: { $gte: 30 } }
// Find users 30 or older
```

---

### 1.5 $lt (Less Than)

```javascript
{ age: { $lt: 30 } }
// Find users younger than 30
```

---

### 1.6 $lte (Less Than or Equal)

```javascript
{ age: { $lte: 30 } }
// Find users 30 or younger
```

---

### 1.7 $in (In Array)

```javascript
{ status: { $in: ['active', 'pending'] } }
// Find documents with status active or pending
```

---

### 1.8 $nin (Not In Array)

```javascript
{ status: { $nin: ['deleted', 'archived'] } }
// Find documents NOT deleted or archived
```

---

## 📖 2. Logical Operators

### 2.1 $and

```javascript
{ $and: [{ age: { $gt: 25 } }, { age: { $lt: 35 } }] }
// Find users between 25 and 35

// Implicit AND (simpler)
{ age: { $gt: 25, $lt: 35 } }
```

---

### 2.2 $or

```javascript
{ $or: [{ age: { $lt: 25 } }, { age: { $gt: 35 } }] }
// Find users younger than 25 OR older than 35
```

---

### 2.3 $not

```javascript
{ age: { $not: { $gt: 30 } } }
// Find users NOT older than 30 (equivalent to $lte: 30)
```

---

### 2.4 $nor

```javascript
{ $nor: [{ age: { $lt: 25 } }, { age: { $gt: 35 } }] }
// Find users NOT (younger than 25 OR older than 35)
```

---

## 📖 3. Array Operators

### 3.1 $all

```javascript
{ tags: { $all: ['mongodb', 'nodejs'] } }
// Find documents with BOTH tags
```

---

### 3.2 $elemMatch

```javascript
{ scores: { $elemMatch: { $gt: 80, $lt: 90 } } }
// Find documents with at least one score between 80-90
```

---

### 3.3 $size

```javascript
{ tags: { $size: 3 } }
// Find documents with exactly 3 tags
```

---

## 📖 4. String Operators

### 4.1 $regex

```javascript
{ name: { $regex: 'john', $options: 'i' } }
// Case-insensitive search for 'john'

// Options:
// 'i' - case insensitive
// 'm' - multiline
// 's' - dot matches newline
// 'x' - ignore whitespace
```

---

### 4.2 Text Search

```javascript
// Create text index
db.collection.createIndex({ name: 'text', description: 'text' });

// Search
{ $text: { $search: 'mongodb nodejs' } }
```

---

## 📖 5. Null & Existence

### 5.1 $exists

```javascript
{ middleName: { $exists: true } }
// Find documents with middleName field

{ middleName: { $exists: false } }
// Find documents without middleName field
```

---

### 5.2 Null Check

```javascript
{ middleName: null }
// Find documents where middleName is null
```

---

## 📖 6. Cursor Methods

### 6.1 find()

```javascript
const cursor = collection.find({ age: { $gt: 25 } });
```

---

### 6.2 limit()

```javascript
collection.find({}).limit(10)
// Return first 10 documents
```

---

### 6.3 skip()

```javascript
collection.find({}).skip(10).limit(10)
// Skip first 10, return next 10 (pagination)
```

---

### 6.4 sort()

```javascript
collection.find({}).sort({ age: 1 })   // Ascending
collection.find({}).sort({ age: -1 })  // Descending
collection.find({}).sort({ age: 1, name: -1 }) // Multiple fields
```

---

### 6.5 project()

```javascript
collection.find({}).project({ name: 1, email: 1, _id: 0 })
// Include name, email; exclude _id
```

---

### 6.6 count()

```javascript
const count = await collection.countDocuments({ age: { $gt: 25 } });
```

---

## 📖 7. Complex Queries

### 7.1 Range Query

```javascript
{ age: { $gte: 25, $lte: 35 } }
// Find users between 25 and 35
```

---

### 7.2 Multiple Conditions

```javascript
{
  age: { $gte: 25 },
  status: 'active',
  tags: { $in: ['developer', 'designer'] }
}
```

---

### 7.3 Nested Document Query

```javascript
{ 'address.city': 'NYC' }
// Find documents where address.city is NYC
```

---

### 7.4 Array Element Query

```javascript
{ 'scores.0': { $gt: 80 } }
// Find documents where first score > 80

{ scores: { $elemMatch: { $gt: 80 } } }
// Find documents with at least one score > 80
```

---

## 📖 8. Practical Examples

### 8.1 User Search

```javascript
// Find active users aged 25-35
{
  status: 'active',
  age: { $gte: 25, $lte: 35 }
}
```

---

### 8.2 Product Filter

```javascript
// Find in-stock products under $100 with 4+ stars
{
  inStock: true,
  price: { $lt: 100 },
  rating: { $gte: 4 }
}
```

---

### 8.3 Text Search

```javascript
// Search for 'mongodb' in title or description
{ $text: { $search: 'mongodb' } }
```

---

## 🎓 Tóm Tắt

| Operator | Mô Tả |
|----------|-------|
| **$eq** | Equal |
| **$ne** | Not equal |
| **$gt** | Greater than |
| **$gte** | Greater than or equal |
| **$lt** | Less than |
| **$lte** | Less than or equal |
| **$in** | In array |
| **$nin** | Not in array |
| **$and** | Logical AND |
| **$or** | Logical OR |
| **$regex** | Pattern matching |
| **$exists** | Field exists |

---

**Bạn đã hiểu querying! Hãy tiếp tục với phần thực hành. 🚀**

