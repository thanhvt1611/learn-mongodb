# 🔧 Module 2.1: Advanced Queries - Thực Hành

## 🎯 Mục Tiêu

Thực hành các advanced query techniques trên dữ liệu thực tế.

---

## 📊 Sample Data

```javascript
// Posts collection
db.posts.insertMany([
  {
    _id: 1,
    title: "MongoDB Tutorial",
    content: "Learn MongoDB basics and advanced features",
    author: "john",
    tags: ["mongodb", "database", "tutorial"],
    rating: 4.5,
    location: { type: "Point", coordinates: [-73.97, 40.77] }
  },
  {
    _id: 2,
    title: "Database Design",
    content: "Best practices for database schema design",
    author: "jane",
    tags: ["database", "design", "schema"],
    rating: 4.8,
    location: { type: "Point", coordinates: [-74.01, 40.71] }
  },
  {
    _id: 3,
    title: "Advanced MongoDB",
    content: "Aggregation pipeline, transactions, and replication",
    author: "bob",
    tags: ["mongodb", "advanced", "aggregation"],
    rating: 4.9,
    location: { type: "Point", coordinates: [-73.95, 40.75] }
  }
])

// Users collection
db.users.insertMany([
  {
    _id: 1,
    name: "John Doe",
    email: "john@example.com",
    phone: "+1234567890",
    address: { city: "New York", zipcode: 10001 }
  },
  {
    _id: 2,
    name: "Jane Smith",
    email: "jane@example.com",
    phone: "+0987654321",
    address: { city: "Los Angeles", zipcode: 90001 }
  }
])
```

---

## 1️⃣ Text Search Practice

### Setup Text Index
```javascript
// Tạo text index
db.posts.createIndex({ title: "text", content: "text" })

// Tạo text index với weights
db.posts.createIndex(
  { title: "text", content: "text" },
  { weights: { title: 10, content: 5 }, default_language: "english" }
)
```

### Text Search Queries
```javascript
// 1. Tìm posts chứa "mongodb"
db.posts.find({ $text: { $search: "mongodb" } })

// 2. Tìm posts chứa "mongodb" hoặc "database"
db.posts.find({ $text: { $search: "mongodb database" } })

// 3. Tìm posts chứa "mongodb" nhưng không chứa "tutorial"
db.posts.find({ $text: { $search: "mongodb -tutorial" } })

// 4. Tìm posts chứa exact phrase "database design"
db.posts.find({ $text: { $search: "\"database design\"" } })

// 5. Tìm posts với text search score
db.posts.find(
  { $text: { $search: "mongodb" } },
  { score: { $meta: "textScore" } }
).sort({ score: { $meta: "textScore" } })

// 6. Tìm top 2 posts theo relevance
db.posts.find(
  { $text: { $search: "mongodb" } },
  { score: { $meta: "textScore" } }
).sort({ score: { $meta: "textScore" } }).limit(2)
```

---

## 2️⃣ Regex Practice

### Setup
```javascript
// Tạo index cho email
db.users.createIndex({ email: 1 })
```

### Regex Queries
```javascript
// 1. Tìm users với email chứa "example"
db.users.find({ email: { $regex: "example" } })

// 2. Tìm users với email bắt đầu bằng "john"
db.users.find({ email: { $regex: "^john" } })

// 3. Tìm users với email kết thúc bằng ".com"
db.users.find({ email: { $regex: "\\.com$" } })

// 4. Case-insensitive search
db.users.find({ name: { $regex: "john", $options: "i" } })

// 5. Tìm users với phone chứa "123"
db.users.find({ phone: { $regex: "123" } })

// 6. Validate email format
db.users.find({
  email: { $regex: "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$" }
})

// 7. Tìm users với name chứa "Smith" hoặc "Doe"
db.users.find({
  name: { $regex: "(Smith|Doe)" }
})
```

---

## 3️⃣ Geospatial Practice

### Setup Geospatial Index
```javascript
// Tạo 2dsphere index
db.posts.createIndex({ location: "2dsphere" })
```

### Geospatial Queries
```javascript
// 1. Tìm posts gần nhất từ điểm [0, 0]
db.posts.find({
  location: {
    $near: {
      $geometry: { type: "Point", coordinates: [0, 0] },
      $maxDistance: 100000  // 100km
    }
  }
})

// 2. Tìm posts trong vùng (bounding box)
db.posts.find({
  location: {
    $geoWithin: {
      $geometry: {
        type: "Polygon",
        coordinates: [[
          [-74, 40],
          [-73, 40],
          [-73, 41],
          [-74, 41],
          [-74, 40]
        ]]
      }
    }
  }
})

// 3. Tìm posts gần nhất với distance
db.posts.find({
  location: {
    $near: {
      $geometry: { type: "Point", coordinates: [-73.97, 40.77] },
      $maxDistance: 5000,
      $minDistance: 0
    }
  }
}).project({ title: 1, location: 1 })
```

---

## 4️⃣ Complex Query Practice

### Array Queries
```javascript
// 1. Tìm posts có tag "mongodb"
db.posts.find({ tags: "mongodb" })

// 2. Tìm posts có tất cả tags ["mongodb", "database"]
db.posts.find({ tags: { $all: ["mongodb", "database"] } })

// 3. Tìm posts có 3 tags
db.posts.find({ tags: { $size: 3 } })

// 4. Tìm posts có tag "mongodb" hoặc "tutorial"
db.posts.find({ tags: { $in: ["mongodb", "tutorial"] } })
```

### Nested Document Queries
```javascript
// 1. Tìm users từ New York
db.users.find({ "address.city": "New York" })

// 2. Tìm users từ New York với zipcode >= 10000
db.users.find({
  "address.city": "New York",
  "address.zipcode": { $gte: 10000 }
})
```

### Combining Operators
```javascript
// 1. Tìm posts với rating >= 4.5 và có tag "mongodb"
db.posts.find({
  rating: { $gte: 4.5 },
  tags: "mongodb"
})

// 2. Tìm posts từ "john" hoặc "jane" với rating >= 4.5
db.posts.find({
  $or: [{ author: "john" }, { author: "jane" }],
  rating: { $gte: 4.5 }
})

// 3. Tìm posts không từ "bob"
db.posts.find({
  author: { $ne: "bob" }
})
```

---

## 5️⃣ Query Optimization Practice

### Explain Query
```javascript
// 1. Xem execution plan
db.posts.find({ author: "john" }).explain("executionStats")

// 2. Xem execution plan cho text search
db.posts.find({ $text: { $search: "mongodb" } }).explain("executionStats")

// 3. Xem execution plan cho geospatial
db.posts.find({
  location: {
    $near: {
      $geometry: { type: "Point", coordinates: [-73.97, 40.77] }
    }
  }
}).explain("executionStats")
```

### Index Strategy
```javascript
// 1. Tạo single field index
db.posts.createIndex({ author: 1 })

// 2. Tạo compound index
db.posts.createIndex({ author: 1, rating: -1 })

// 3. Tạo sparse index
db.users.createIndex({ phone: 1 }, { sparse: true })

// 4. Tạo partial index
db.posts.createIndex(
  { author: 1 },
  { partialFilterExpression: { rating: { $gte: 4.5 } } }
)
```

---

## 📝 Bài Tập Thực Hành

### Bài 1: Text Search
```javascript
// Tìm posts chứa "mongodb" hoặc "database" với text search
// Sắp xếp theo relevance score
// Giới hạn 5 kết quả
```

### Bài 2: Regex
```javascript
// Tìm users với email kết thúc bằng "@example.com"
// Case-insensitive
```

### Bài 3: Geospatial
```javascript
// Tìm posts trong vòng 50km từ điểm [-73.97, 40.77]
// Sắp xếp theo khoảng cách
```

### Bài 4: Complex Query
```javascript
// Tìm posts từ "john" hoặc "jane"
// Có rating >= 4.5
// Có tag "mongodb"
// Sắp xếp theo rating giảm dần
```

---

**Thực Hành Hoàn Thành ✅**

