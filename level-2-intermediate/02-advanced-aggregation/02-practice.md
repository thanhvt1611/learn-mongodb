# 🔧 Module 2.2: Advanced Aggregation - Thực Hành

## 🎯 Mục Tiêu

Thực hành các advanced aggregation stages trên dữ liệu thực tế.

---

## 📊 Sample Data

```javascript
// Users collection
db.users.insertMany([
  { _id: 1, name: "John", email: "john@example.com", city: "New York" },
  { _id: 2, name: "Jane", email: "jane@example.com", city: "Los Angeles" },
  { _id: 3, name: "Bob", email: "bob@example.com", city: "Chicago" }
])

// Products collection
db.products.insertMany([
  { _id: 1, name: "Laptop", category: "Electronics", price: 1000, stock: 10 },
  { _id: 2, name: "Mouse", category: "Electronics", price: 25, stock: 100 },
  { _id: 3, name: "Book", category: "Books", price: 15, stock: 50 },
  { _id: 4, name: "Desk", category: "Furniture", price: 300, stock: 5 }
])

// Orders collection
db.orders.insertMany([
  {
    _id: 1,
    userId: 1,
    items: [
      { productId: 1, quantity: 1, price: 1000 },
      { productId: 2, quantity: 2, price: 25 }
    ],
    total: 1050,
    createdAt: ISODate("2024-01-15")
  },
  {
    _id: 2,
    userId: 2,
    items: [
      { productId: 3, quantity: 3, price: 15 }
    ],
    total: 45,
    createdAt: ISODate("2024-01-20")
  },
  {
    _id: 3,
    userId: 1,
    items: [
      { productId: 4, quantity: 1, price: 300 }
    ],
    total: 300,
    createdAt: ISODate("2024-02-01")
  }
])
```

---

## 1️⃣ $lookup Practice

### Basic $lookup
```javascript
// 1. Join orders với users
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

// 2. Join orders với users và unwind
db.orders.aggregate([
  {
    $lookup: {
      from: "users",
      localField: "userId",
      foreignField: "_id",
      as: "user"
    }
  },
  { $unwind: "$user" }
])

// 3. Join orders với users, select specific fields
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
  { $project: { _id: 1, total: 1, "user.name": 1, "user.email": 1 } }
])
```

### $lookup with Pipeline
```javascript
// 4. Advanced lookup với pipeline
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

// 5. Lookup với filter
db.orders.aggregate([
  {
    $lookup: {
      from: "users",
      let: { userId: "$userId" },
      pipeline: [
        { $match: { $expr: { $eq: ["$_id", "$$userId"] } } },
        { $match: { city: "New York" } }
      ],
      as: "user"
    }
  }
])
```

---

## 2️⃣ $unwind Practice

### Basic $unwind
```javascript
// 1. Unwind items array
db.orders.aggregate([
  { $unwind: "$items" }
])

// 2. Unwind dengan preserveNullAndEmptyArrays
db.orders.aggregate([
  {
    $unwind: {
      path: "$items",
      preserveNullAndEmptyArrays: true
    }
  }
])

// 3. Unwind dengan includeArrayIndex
db.orders.aggregate([
  {
    $unwind: {
      path: "$items",
      includeArrayIndex: "itemIndex"
    }
  }
])
```

### Multiple $unwind
```javascript
// 4. Unwind multiple levels
db.orders.aggregate([
  { $unwind: "$items" },
  { $project: { userId: 1, "items.productId": 1, "items.quantity": 1 } }
])
```

---

## 3️⃣ $facet Practice

### Basic $facet
```javascript
// 1. Multi-faceted aggregation
db.products.aggregate([
  {
    $facet: {
      "byCategory": [
        { $group: { _id: "$category", count: { $sum: 1 } } }
      ],
      "priceStats": [
        { $group: { _id: null, avgPrice: { $avg: "$price" }, maxPrice: { $max: "$price" } } }
      ],
      "topProducts": [
        { $sort: { stock: -1 } },
        { $limit: 2 }
      ]
    }
  }
])

// 2. Facet với multiple aggregations
db.orders.aggregate([
  {
    $facet: {
      "totalOrders": [
        { $count: "count" }
      ],
      "totalRevenue": [
        { $group: { _id: null, total: { $sum: "$total" } } }
      ],
      "ordersByUser": [
        { $group: { _id: "$userId", count: { $sum: 1 } } }
      ]
    }
  }
])
```

---

## 4️⃣ $bucket Practice

### Basic $bucket
```javascript
// 1. Bucket products by price
db.products.aggregate([
  {
    $bucket: {
      groupBy: "$price",
      boundaries: [0, 50, 100, 500, 2000],
      default: "expensive",
      output: {
        count: { $sum: 1 },
        products: { $push: "$name" }
      }
    }
  }
])

// 2. Bucket orders by total
db.orders.aggregate([
  {
    $bucket: {
      groupBy: "$total",
      boundaries: [0, 100, 500, 1000, 5000],
      default: "large",
      output: {
        count: { $sum: 1 },
        avgTotal: { $avg: "$total" }
      }
    }
  }
])
```

### $bucketAuto
```javascript
// 3. Auto bucketing
db.products.aggregate([
  {
    $bucketAuto: {
      groupBy: "$price",
      buckets: 4,
      output: {
        count: { $sum: 1 },
        avgPrice: { $avg: "$price" }
      }
    }
  }
])
```

---

## 5️⃣ Complex Pipeline Practice

### Example 1: Order Analysis
```javascript
// Phân tích orders với user info
db.orders.aggregate([
  // Lookup user
  {
    $lookup: {
      from: "users",
      localField: "userId",
      foreignField: "_id",
      as: "user"
    }
  },
  { $unwind: "$user" },
  
  // Unwind items
  { $unwind: "$items" },
  
  // Lookup product
  {
    $lookup: {
      from: "products",
      localField: "items.productId",
      foreignField: "_id",
      as: "product"
    }
  },
  { $unwind: "$product" },
  
  // Project fields
  {
    $project: {
      _id: 1,
      userName: "$user.name",
      productName: "$product.name",
      quantity: "$items.quantity",
      price: "$items.price"
    }
  }
])
```

### Example 2: Sales Dashboard
```javascript
// Dashboard với multiple facets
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
        { $group: { _id: "$userId", count: { $sum: 1 }, total: { $sum: "$total" } } },
        { $sort: { total: -1 } }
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

## 📝 Bài Tập Thực Hành

### Bài 1: $lookup
```javascript
// Join orders với users, hiển thị order id, user name, total
```

### Bài 2: $unwind
```javascript
// Unwind items từ orders, hiển thị order id, product id, quantity
```

### Bài 3: $facet
```javascript
// Tạo dashboard với:
// - Total orders
// - Total revenue
// - Orders by user
```

### Bài 4: $bucket
```javascript
// Bucket products by price với 4 buckets
```

### Bài 5: Complex Pipeline
```javascript
// Join orders -> users -> products, unwind items, hiển thị user name, product name, quantity
```

---

**Thực Hành Hoàn Thành ✅**

