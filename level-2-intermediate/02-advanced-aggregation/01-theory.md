# 📚 Module 2.2: Advanced Aggregation - Lý Thuyết

## 🎯 Mục Tiêu

Sau khi hoàn thành module này, bạn sẽ:
- ✅ Hiểu $lookup stage (joins)
- ✅ Sử dụng $unwind để flatten arrays
- ✅ Sử dụng $facet cho multi-faceted aggregation
- ✅ Sử dụng $bucket cho data bucketing
- ✅ Viết complex aggregation pipelines

---

## 📖 Nội Dung

### 1. $lookup Stage (Joins)

#### Basic $lookup
```javascript
// Tìm orders và join với users
db.orders.aggregate([
  {
    $lookup: {
      from: "users",
      localField: "userId",
      foreignField: "_id",
      as: "user"
    }
  }
])

// Output:
// {
//   _id: 1,
//   userId: 1,
//   amount: 100,
//   user: [{ _id: 1, name: "John" }]
// }
```

#### $lookup with Pipeline
```javascript
// Advanced lookup với pipeline
db.orders.aggregate([
  {
    $lookup: {
      from: "users",
      let: { userId: "$userId" },
      pipeline: [
        { $match: { $expr: { $eq: ["$_id", "$$userId"] } } },
        { $project: { name: 1, email: 1 } }
      ],
      as: "user"
    }
  }
])
```

#### Multiple $lookup
```javascript
// Join với multiple collections
db.orders.aggregate([
  {
    $lookup: {
      from: "users",
      localField: "userId",
      foreignField: "_id",
      as: "user"
    }
  },
  {
    $lookup: {
      from: "products",
      localField: "productId",
      foreignField: "_id",
      as: "product"
    }
  }
])
```

---

### 2. $unwind Stage

#### Basic $unwind
```javascript
// Flatten array field
db.posts.aggregate([
  { $unwind: "$tags" }
])

// Input: { _id: 1, tags: ["mongodb", "database"] }
// Output:
// { _id: 1, tags: "mongodb" }
// { _id: 1, tags: "database" }
```

#### $unwind with Options
```javascript
// Preserve empty arrays
db.posts.aggregate([
  {
    $unwind: {
      path: "$tags",
      preserveNullAndEmptyArrays: true
    }
  }
])

// Include array index
db.posts.aggregate([
  {
    $unwind: {
      path: "$tags",
      includeArrayIndex: "tagIndex"
    }
  }
])
```

#### Multiple $unwind
```javascript
// Unwind multiple arrays
db.orders.aggregate([
  { $unwind: "$items" },
  { $unwind: "$items.tags" }
])
```

---

### 3. $facet Stage

#### Basic $facet
```javascript
// Multi-faceted aggregation
db.products.aggregate([
  {
    $facet: {
      "byCategory": [
        { $group: { _id: "$category", count: { $sum: 1 } } }
      ],
      "byPrice": [
        { $group: { _id: null, avgPrice: { $avg: "$price" } } }
      ],
      "topProducts": [
        { $sort: { sales: -1 } },
        { $limit: 5 }
      ]
    }
  }
])

// Output:
// {
//   byCategory: [...],
//   byPrice: [...],
//   topProducts: [...]
// }
```

#### $facet with $bucket
```javascript
// Faceted aggregation dengan bucketing
db.products.aggregate([
  {
    $facet: {
      "priceRanges": [
        {
          $bucket: {
            groupBy: "$price",
            boundaries: [0, 100, 200, 300, 400],
            default: "other",
            output: { count: { $sum: 1 } }
          }
        }
      ],
      "categories": [
        { $group: { _id: "$category", count: { $sum: 1 } } }
      ]
    }
  }
])
```

---

### 4. $bucket Stage

#### Basic $bucket
```javascript
// Group documents into buckets
db.products.aggregate([
  {
    $bucket: {
      groupBy: "$price",
      boundaries: [0, 100, 200, 300, 400],
      default: "other",
      output: {
        count: { $sum: 1 },
        products: { $push: "$name" }
      }
    }
  }
])

// Output:
// { _id: 0, count: 5, products: [...] }
// { _id: 100, count: 8, products: [...] }
// { _id: 200, count: 3, products: [...] }
// { _id: "other", count: 2, products: [...] }
```

#### $bucketAuto
```javascript
// Automatic bucketing
db.products.aggregate([
  {
    $bucketAuto: {
      groupBy: "$price",
      buckets: 5,
      output: {
        count: { $sum: 1 },
        avgPrice: { $avg: "$price" }
      }
    }
  }
])
```

---

### 5. Complex Aggregation Pipelines

#### Example 1: User Analytics
```javascript
// Tính toán user statistics
db.orders.aggregate([
  // Stage 1: Match orders từ tháng này
  { $match: { createdAt: { $gte: ISODate("2024-01-01") } } },
  
  // Stage 2: Lookup user info
  {
    $lookup: {
      from: "users",
      localField: "userId",
      foreignField: "_id",
      as: "user"
    }
  },
  
  // Stage 3: Unwind user array
  { $unwind: "$user" },
  
  // Stage 4: Group by user
  {
    $group: {
      _id: "$userId",
      totalSpent: { $sum: "$amount" },
      orderCount: { $sum: 1 },
      avgOrder: { $avg: "$amount" },
      userName: { $first: "$user.name" }
    }
  },
  
  // Stage 5: Sort by total spent
  { $sort: { totalSpent: -1 } },
  
  // Stage 6: Limit top 10
  { $limit: 10 }
])
```

#### Example 2: Product Sales Analysis
```javascript
// Phân tích bán hàng theo sản phẩm
db.orders.aggregate([
  { $unwind: "$items" },
  {
    $lookup: {
      from: "products",
      localField: "items.productId",
      foreignField: "_id",
      as: "product"
    }
  },
  { $unwind: "$product" },
  {
    $group: {
      _id: "$product._id",
      productName: { $first: "$product.name" },
      totalSales: { $sum: "$items.quantity" },
      totalRevenue: { $sum: { $multiply: ["$items.quantity", "$items.price"] } },
      avgPrice: { $avg: "$items.price" }
    }
  },
  { $sort: { totalRevenue: -1 } }
])
```

#### Example 3: Multi-Faceted Dashboard
```javascript
// Dashboard với multiple facets
db.products.aggregate([
  {
    $facet: {
      "categoryStats": [
        { $group: { _id: "$category", count: { $sum: 1 }, avgPrice: { $avg: "$price" } } },
        { $sort: { count: -1 } }
      ],
      "priceDistribution": [
        {
          $bucket: {
            groupBy: "$price",
            boundaries: [0, 50, 100, 200, 500],
            default: "expensive",
            output: { count: { $sum: 1 } }
          }
        }
      ],
      "topProducts": [
        { $sort: { sales: -1 } },
        { $limit: 5 },
        { $project: { name: 1, price: 1, sales: 1 } }
      ]
    }
  }
])
```

---

### 6. Performance Optimization

#### Index Strategy for Aggregation
```javascript
// Tạo index cho $match stage
db.orders.createIndex({ userId: 1, createdAt: -1 })

// Tạo index cho $lookup
db.orders.createIndex({ userId: 1 })
db.users.createIndex({ _id: 1 })

// Tạo index cho $group
db.orders.createIndex({ category: 1 })
```

#### Pipeline Optimization Tips
```javascript
// ✅ Good: $match early
db.orders.aggregate([
  { $match: { status: "completed" } },
  { $lookup: {...} }
])

// ❌ Bad: $lookup before $match
db.orders.aggregate([
  { $lookup: {...} },
  { $match: { status: "completed" } }
])

// ✅ Good: $project to reduce fields
db.orders.aggregate([
  { $match: {...} },
  { $project: { userId: 1, amount: 1 } },
  { $lookup: {...} }
])

// ✅ Good: $limit to reduce documents
db.orders.aggregate([
  { $match: {...} },
  { $limit: 1000 },
  { $lookup: {...} }
])
```

---

## 🎓 Tóm Tắt

| Stage | Mục Đích | Ví Dụ |
|-------|---------|-------|
| $lookup | Join collections | `{ $lookup: { from: "users", ... } }` |
| $unwind | Flatten arrays | `{ $unwind: "$tags" }` |
| $facet | Multi-faceted aggregation | `{ $facet: { facet1: [...], facet2: [...] } }` |
| $bucket | Group into buckets | `{ $bucket: { groupBy: "$price", boundaries: [...] } }` |
| $bucketAuto | Auto bucketing | `{ $bucketAuto: { groupBy: "$price", buckets: 5 } }` |

---

## 📚 Tài Liệu Tham Khảo

- [MongoDB $lookup](https://docs.mongodb.com/manual/reference/operator/aggregation/lookup/)
- [MongoDB $unwind](https://docs.mongodb.com/manual/reference/operator/aggregation/unwind/)
- [MongoDB $facet](https://docs.mongodb.com/manual/reference/operator/aggregation/facet/)
- [MongoDB $bucket](https://docs.mongodb.com/manual/reference/operator/aggregation/bucket/)

---

**Lý Thuyết Hoàn Thành ✅**

