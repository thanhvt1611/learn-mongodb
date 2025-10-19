# 📚 Module 2.1: Advanced Queries - Lý Thuyết

## 🎯 Mục Tiêu

Sau khi hoàn thành module này, bạn sẽ:
- ✅ Hiểu các advanced query operators
- ✅ Sử dụng text search hiệu quả
- ✅ Viết regex patterns cho MongoDB
- ✅ Thực hiện geospatial queries
- ✅ Tối ưu hóa complex queries

---

## 📖 Nội Dung

### 1. Text Search Operators

#### $text Operator
```javascript
// Tìm kiếm text trong indexed fields
db.posts.find({ $text: { $search: "mongodb" } })

// Tìm kiếm với multiple words
db.posts.find({ $text: { $search: "mongodb database" } })

// Tìm kiếm exact phrase
db.posts.find({ $text: { $search: "\"mongodb database\"" } })

// Exclude words
db.posts.find({ $text: { $search: "mongodb -tutorial" } })
```

#### Text Search Scoring
```javascript
// Lấy text search score
db.posts.find(
  { $text: { $search: "mongodb" } },
  { score: { $meta: "textScore" } }
).sort({ score: { $meta: "textScore" } })
```

#### Text Index Creation
```javascript
// Tạo text index
db.posts.createIndex({ title: "text", content: "text" })

// Tạo text index với weights
db.posts.createIndex(
  { title: "text", content: "text" },
  { weights: { title: 10, content: 5 } }
)

// Tạo text index với language
db.posts.createIndex(
  { title: "text", content: "text" },
  { default_language: "english" }
)
```

---

### 2. Regex Patterns

#### Basic Regex
```javascript
// Case-insensitive search
db.users.find({ name: { $regex: "john", $options: "i" } })

// Starts with
db.users.find({ email: { $regex: "^admin" } })

// Ends with
db.users.find({ email: { $regex: "@gmail\\.com$" } })

// Contains
db.users.find({ phone: { $regex: "123" } })
```

#### Complex Regex Patterns
```javascript
// Email validation
db.users.find({
  email: { $regex: "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$" }
})

// Phone number
db.users.find({
  phone: { $regex: "^\\+?[1-9]\\d{1,14}$" }
})

// URL validation
db.posts.find({
  url: { $regex: "^https?://[^\\s/$.?#].[^\\s]*$", $options: "i" }
})
```

#### Regex Options
```javascript
// i: case-insensitive
// m: multiline
// s: dotall (. matches newline)
// x: verbose (ignore whitespace)

db.posts.find({
  content: { $regex: "pattern", $options: "imsx" }
})
```

---

### 3. Geospatial Queries

#### Geospatial Indexes
```javascript
// 2dsphere index (for spherical geometry)
db.locations.createIndex({ coordinates: "2dsphere" })

// 2d index (for flat geometry)
db.locations.createIndex({ coordinates: "2d" })
```

#### GeoJSON Format
```javascript
// Point
{
  type: "Point",
  coordinates: [longitude, latitude]
}

// LineString
{
  type: "LineString",
  coordinates: [[lon1, lat1], [lon2, lat2]]
}

// Polygon
{
  type: "Polygon",
  coordinates: [[[lon1, lat1], [lon2, lat2], [lon3, lat3], [lon1, lat1]]]
}
```

#### Geospatial Query Operators

```javascript
// $near: Tìm documents gần nhất
db.locations.find({
  coordinates: {
    $near: {
      $geometry: { type: "Point", coordinates: [0, 0] },
      $maxDistance: 5000  // meters
    }
  }
})

// $geoWithin: Tìm documents trong vùng
db.locations.find({
  coordinates: {
    $geoWithin: {
      $geometry: {
        type: "Polygon",
        coordinates: [[[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]]]
      }
    }
  }
})

// $geoIntersects: Tìm documents giao nhau
db.locations.find({
  coordinates: {
    $geoIntersects: {
      $geometry: { type: "LineString", coordinates: [[0, 0], [1, 1]] }
    }
  }
})
```

---

### 4. Complex Query Patterns

#### Combining Multiple Operators
```javascript
// AND + OR
db.products.find({
  $and: [
    { price: { $gte: 100, $lte: 500 } },
    { $or: [{ category: "electronics" }, { category: "books" }] }
  ]
})

// NOT
db.products.find({
  status: { $not: { $eq: "inactive" } }
})

// NOR
db.products.find({
  $nor: [{ status: "inactive" }, { price: { $lt: 10 } }]
})
```

#### Array Queries
```javascript
// $all: Tất cả elements
db.posts.find({ tags: { $all: ["mongodb", "database"] } })

// $elemMatch: Element matching condition
db.posts.find({
  comments: { $elemMatch: { author: "john", rating: { $gte: 4 } } }
})

// $size: Array size
db.posts.find({ tags: { $size: 3 } })
```

#### Nested Document Queries
```javascript
// Dot notation
db.users.find({ "address.city": "New York" })

// Nested conditions
db.users.find({
  address: {
    $elemMatch: {
      city: "New York",
      zipcode: { $gte: 10000, $lte: 10999 }
    }
  }
})
```

---

### 5. Query Optimization

#### Index Strategy
```javascript
// Single field index
db.users.createIndex({ email: 1 })

// Compound index
db.orders.createIndex({ userId: 1, createdAt: -1 })

// Sparse index (only indexed if field exists)
db.users.createIndex({ phone: 1 }, { sparse: true })

// Partial index (only indexed if condition met)
db.orders.createIndex(
  { status: 1 },
  { partialFilterExpression: { status: "active" } }
)
```

#### Query Execution Plan
```javascript
// Explain query execution
db.users.find({ email: "test@example.com" }).explain("executionStats")

// Check if index is used
db.users.find({ email: "test@example.com" }).explain("executionStats").executionStats.executionStages.stage
```

#### Query Performance Tips
```javascript
// ✅ Good: Use indexed fields
db.users.find({ email: "test@example.com" })

// ❌ Bad: Regex without index
db.users.find({ email: { $regex: "^test" } })

// ✅ Good: Limit fields returned
db.users.find({ email: "test@example.com" }, { _id: 1, name: 1 })

// ❌ Bad: Return all fields
db.users.find({ email: "test@example.com" })
```

---

## 🎓 Tóm Tắt

| Operator | Mục Đích | Ví Dụ |
|----------|---------|-------|
| $text | Text search | `{ $text: { $search: "keyword" } }` |
| $regex | Pattern matching | `{ field: { $regex: "pattern" } }` |
| $near | Geospatial distance | `{ coordinates: { $near: {...} } }` |
| $geoWithin | Geospatial area | `{ coordinates: { $geoWithin: {...} } }` |
| $all | Array contains all | `{ tags: { $all: [...] } }` |
| $elemMatch | Array element match | `{ items: { $elemMatch: {...} } }` |

---

## 📚 Tài Liệu Tham Khảo

- [MongoDB Text Search](https://docs.mongodb.com/manual/text-search/)
- [MongoDB Regular Expressions](https://docs.mongodb.com/manual/reference/operator/query/regex/)
- [MongoDB Geospatial Queries](https://docs.mongodb.com/manual/geospatial-queries/)
- [MongoDB Query Optimization](https://docs.mongodb.com/manual/core/query-optimization/)

---

**Lý Thuyết Hoàn Thành ✅**

