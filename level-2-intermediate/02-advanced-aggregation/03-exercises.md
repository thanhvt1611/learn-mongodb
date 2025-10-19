# 💪 Module 2.2: Advanced Aggregation - Bài Tập

## 🎯 Mục Tiêu

Thực hành viết complex aggregation pipelines.

---

## 📊 Sample Data

```javascript
// Users
db.users.insertMany([
  { _id: 1, name: "Alice", email: "alice@example.com", city: "NYC" },
  { _id: 2, name: "Bob", email: "bob@example.com", city: "LA" },
  { _id: 3, name: "Charlie", email: "charlie@example.com", city: "NYC" }
])

// Products
db.products.insertMany([
  { _id: 1, name: "Laptop", category: "Electronics", price: 1000 },
  { _id: 2, name: "Mouse", category: "Electronics", price: 25 },
  { _id: 3, name: "Book", category: "Books", price: 15 },
  { _id: 4, name: "Desk", category: "Furniture", price: 300 }
])

// Orders
db.orders.insertMany([
  {
    _id: 1,
    userId: 1,
    items: [
      { productId: 1, quantity: 1, price: 1000 },
      { productId: 2, quantity: 2, price: 25 }
    ],
    total: 1050
  },
  {
    _id: 2,
    userId: 2,
    items: [{ productId: 3, quantity: 3, price: 15 }],
    total: 45
  },
  {
    _id: 3,
    userId: 1,
    items: [{ productId: 4, quantity: 1, price: 300 }],
    total: 300
  }
])
```

---

## 🔥 Bài Tập Cơ Bản (Difficulty: ⭐)

### Bài 1: Basic $lookup
**Yêu Cầu:** Join orders với users, hiển thị order id, user name, total

```javascript
// Viết query ở đây
```

**Đáp Án:**
```javascript
db.orders.aggregate([
  {
    $lookup: {
      from: "users",
      localField: "userId",
      foreignField: "_id",
      as: "user"
    }
  },
  { $unwind: "$user" },
  { $project: { _id: 1, "user.name": 1, total: 1 } }
])
```

---

### Bài 2: Basic $unwind
**Yêu Cầu:** Unwind items từ orders

```javascript
// Viết query ở đây
```

**Đáp Án:**
```javascript
db.orders.aggregate([
  { $unwind: "$items" }
])
```

---

### Bài 3: Basic $facet
**Yêu Cầu:** Tạo facet với total orders và total revenue

```javascript
// Viết query ở đây
```

**Đáp Án:**
```javascript
db.orders.aggregate([
  {
    $facet: {
      "totalOrders": [{ $count: "count" }],
      "totalRevenue": [{ $group: { _id: null, total: { $sum: "$total" } } }]
    }
  }
])
```

---

## 🔥🔥 Bài Tập Trung Bình (Difficulty: ⭐⭐)

### Bài 4: $lookup + $unwind
**Yêu Cầu:** Join orders với users, unwind items, hiển thị user name, product id, quantity

```javascript
// Viết query ở đây
```

**Đáp Án:**
```javascript
db.orders.aggregate([
  {
    $lookup: {
      from: "users",
      localField: "userId",
      foreignField: "_id",
      as: "user"
    }
  },
  { $unwind: "$user" },
  { $unwind: "$items" },
  { $project: { "user.name": 1, "items.productId": 1, "items.quantity": 1 } }
])
```

---

### Bài 5: $bucket
**Yêu Cầu:** Bucket products by price với boundaries [0, 100, 500, 2000]

```javascript
// Viết query ở đây
```

**Đáp Án:**
```javascript
db.products.aggregate([
  {
    $bucket: {
      groupBy: "$price",
      boundaries: [0, 100, 500, 2000],
      default: "expensive",
      output: { count: { $sum: 1 }, products: { $push: "$name" } }
    }
  }
])
```

---

### Bài 6: $facet with Multiple Aggregations
**Yêu Cầu:** Tạo facet với: total orders, total revenue, orders by user

```javascript
// Viết query ở đây
```

**Đáp Án:**
```javascript
db.orders.aggregate([
  {
    $facet: {
      "totalOrders": [{ $count: "count" }],
      "totalRevenue": [{ $group: { _id: null, total: { $sum: "$total" } } }],
      "ordersByUser": [{ $group: { _id: "$userId", count: { $sum: 1 } } }]
    }
  }
])
```

---

## 🔥🔥🔥 Bài Tập Nâng Cao (Difficulty: ⭐⭐⭐)

### Bài 7: Multiple $lookup
**Yêu Cầu:** Join orders -> users -> products (unwind items), hiển thị user name, product name, quantity

```javascript
// Viết query ở đây
```

**Đáp Án:**
```javascript
db.orders.aggregate([
  {
    $lookup: {
      from: "users",
      localField: "userId",
      foreignField: "_id",
      as: "user"
    }
  },
  { $unwind: "$user" },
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
  { $project: { "user.name": 1, "product.name": 1, "items.quantity": 1 } }
])
```

---

### Bài 8: Complex $facet with $bucket
**Yêu Cầu:** Tạo dashboard với:
- Total stats (orders, revenue, avg order)
- Orders by user
- Revenue distribution (bucket)

```javascript
// Viết query ở đây
```

**Đáp Án:**
```javascript
db.orders.aggregate([
  {
    $facet: {
      "totalStats": [
        {
          $group: {
            _id: null,
            totalOrders: { $sum: 1 },
            totalRevenue: { $sum: "$total" },
            avgOrder: { $avg: "$total" }
          }
        }
      ],
      "ordersByUser": [
        { $group: { _id: "$userId", count: { $sum: 1 }, total: { $sum: "$total" } } }
      ],
      "revenueDistribution": [
        {
          $bucket: {
            groupBy: "$total",
            boundaries: [0, 100, 500, 1000],
            default: "large",
            output: { count: { $sum: 1 } }
          }
        }
      ]
    }
  }
])
```

---

### Bài 9: $lookup with Pipeline
**Yêu Cầu:** Join orders với users (chỉ từ NYC), hiển thị order id, user name, total

```javascript
// Viết query ở đây
```

**Đáp Án:**
```javascript
db.orders.aggregate([
  {
    $lookup: {
      from: "users",
      let: { userId: "$userId" },
      pipeline: [
        { $match: { $expr: { $eq: ["$_id", "$$userId"] } } },
        { $match: { city: "NYC" } }
      ],
      as: "user"
    }
  },
  { $unwind: "$user" },
  { $project: { _id: 1, "user.name": 1, total: 1 } }
])
```

---

## 🏆 Bài Tập Thách Thức (Difficulty: ⭐⭐⭐⭐)

### Bài 10: Complete Sales Analysis
**Yêu Cầu:** Tạo complete sales analysis pipeline:
1. Join orders -> users -> products
2. Unwind items
3. Group by product
4. Calculate total sales, revenue, avg price
5. Sort by revenue descending

```javascript
// Viết query ở đây
```

**Đáp Án:**
```javascript
db.orders.aggregate([
  {
    $lookup: {
      from: "users",
      localField: "userId",
      foreignField: "_id",
      as: "user"
    }
  },
  { $unwind: "$user" },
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

---

### Bài 11: Multi-Faceted Dashboard
**Yêu Cầu:** Tạo comprehensive dashboard với:
- Total stats
- Orders by user (top 3)
- Revenue by category
- Price distribution

```javascript
// Viết query ở đây
```

**Đáp Án:**
```javascript
db.orders.aggregate([
  {
    $facet: {
      "totalStats": [
        {
          $group: {
            _id: null,
            totalOrders: { $sum: 1 },
            totalRevenue: { $sum: "$total" },
            avgOrder: { $avg: "$total" },
            minOrder: { $min: "$total" },
            maxOrder: { $max: "$total" }
          }
        }
      ],
      "topUsers": [
        { $group: { _id: "$userId", count: { $sum: 1 }, total: { $sum: "$total" } } },
        { $sort: { total: -1 } },
        { $limit: 3 }
      ],
      "revenueDistribution": [
        {
          $bucket: {
            groupBy: "$total",
            boundaries: [0, 100, 500, 1000, 5000],
            default: "large",
            output: { count: { $sum: 1 }, avgTotal: { $avg: "$total" } }
          }
        }
      ]
    }
  }
])
```

---

## 📋 Checklist

- [ ] Hoàn thành bài 1-3 (Cơ bản)
- [ ] Hoàn thành bài 4-6 (Trung bình)
- [ ] Hoàn thành bài 7-9 (Nâng cao)
- [ ] Hoàn thành bài 10-11 (Thách thức)

---

**Bài Tập Hoàn Thành ✅**

