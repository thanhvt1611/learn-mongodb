# 📚 Aggregation Basics - Lý Thuyết

Hiểu cách sử dụng aggregation pipeline để xử lý dữ liệu.

## 🎯 Mục Tiêu

Sau khi hoàn thành module này, bạn sẽ:
- Hiểu aggregation pipeline
- Biết các aggregation stages
- Sử dụng $match, $group, $sort
- Tính toán aggregations
- Xử lý dữ liệu phức tạp

---

## 📖 1. Aggregation Pipeline

### 1.1 What is Aggregation?

Aggregation là quá trình xử lý dữ liệu qua nhiều stages.

```javascript
collection.aggregate([
  { $match: { status: 'active' } },
  { $group: { _id: '$category', total: { $sum: '$price' } } },
  { $sort: { total: -1 } }
])
```

---

### 1.2 Pipeline Concept

```
Input Documents
    ↓
[Stage 1: $match]
    ↓
[Stage 2: $group]
    ↓
[Stage 3: $sort]
    ↓
Output Documents
```

---

## 📖 2. Common Stages

### 2.1 $match

Filter documents (like find).

```javascript
{ $match: { status: 'active', age: { $gt: 25 } } }
```

---

### 2.2 $group

Group documents and calculate aggregations.

```javascript
{
  $group: {
    _id: '$category',
    total: { $sum: '$price' },
    count: { $sum: 1 },
    avg: { $avg: '$price' }
  }
}
```

---

### 2.3 $sort

Sort documents.

```javascript
{ $sort: { total: -1 } }  // Descending
{ $sort: { total: 1 } }   // Ascending
```

---

### 2.4 $limit

Limit number of documents.

```javascript
{ $limit: 10 }
```

---

### 2.5 $skip

Skip documents.

```javascript
{ $skip: 5 }
```

---

### 2.6 $project

Select/transform fields.

```javascript
{
  $project: {
    name: 1,
    email: 1,
    _id: 0
  }
}
```

---

### 2.7 $unwind

Deconstruct array field.

```javascript
{ $unwind: '$tags' }
```

---

## 📖 3. Aggregation Operators

### 3.1 Accumulator Operators

**$sum:**
```javascript
{ $sum: '$price' }      // Sum field values
{ $sum: 1 }             // Count documents
```

**$avg:**
```javascript
{ $avg: '$price' }      // Average
```

**$min:**
```javascript
{ $min: '$price' }      // Minimum
```

**$max:**
```javascript
{ $max: '$price' }      // Maximum
```

**$first:**
```javascript
{ $first: '$name' }     // First value
```

**$last:**
```javascript
{ $last: '$name' }      // Last value
```

---

### 3.2 Array Operators

**$push:**
```javascript
{ $push: '$tag' }       // Collect values into array
```

**$addToSet:**
```javascript
{ $addToSet: '$tag' }   // Collect unique values
```

---

## 📖 4. Practical Examples

### 4.1 Total Sales by Category

```javascript
collection.aggregate([
  { $match: { status: 'completed' } },
  {
    $group: {
      _id: '$category',
      total: { $sum: '$amount' },
      count: { $sum: 1 }
    }
  },
  { $sort: { total: -1 } }
])
```

---

### 4.2 Average Price by Category

```javascript
collection.aggregate([
  {
    $group: {
      _id: '$category',
      avgPrice: { $avg: '$price' },
      minPrice: { $min: '$price' },
      maxPrice: { $max: '$price' }
    }
  }
])
```

---

### 4.3 User Activity Summary

```javascript
collection.aggregate([
  { $match: { createdAt: { $gte: new Date('2024-01-01') } } },
  {
    $group: {
      _id: '$userId',
      postCount: { $sum: 1 },
      tags: { $addToSet: '$tag' }
    }
  },
  { $sort: { postCount: -1 } },
  { $limit: 10 }
])
```

---

## 📖 5. Advanced Concepts

### 5.1 Multiple Groups

```javascript
collection.aggregate([
  {
    $group: {
      _id: { category: '$category', status: '$status' },
      total: { $sum: '$price' }
    }
  }
])
```

---

### 5.2 Nested Aggregation

```javascript
collection.aggregate([
  { $match: { status: 'active' } },
  {
    $group: {
      _id: '$category',
      items: { $push: { name: '$name', price: '$price' } },
      total: { $sum: '$price' }
    }
  }
])
```

---

## 📖 6. Performance Tips

### 6.1 $match Early

```javascript
// ✅ Good: Filter first
[
  { $match: { status: 'active' } },
  { $group: { _id: '$category', total: { $sum: '$price' } } }
]

// ❌ Bad: Group first
[
  { $group: { _id: '$category', total: { $sum: '$price' } } },
  { $match: { status: 'active' } }
]
```

---

### 6.2 Use Indexes

```javascript
// Create index on frequently matched fields
await collection.createIndex({ status: 1 });
```

---

## 🎓 Tóm Tắt

| Stage | Mô Tả |
|-------|-------|
| **$match** | Filter documents |
| **$group** | Group and aggregate |
| **$sort** | Sort documents |
| **$limit** | Limit results |
| **$skip** | Skip documents |
| **$project** | Select fields |
| **$unwind** | Deconstruct arrays |

---

**Bạn đã hiểu aggregation! Hãy tiếp tục với phần thực hành. 🚀**

