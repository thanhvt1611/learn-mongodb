# 💪 Module 2.1: Advanced Queries - Bài Tập

## 🎯 Mục Tiêu

Thực hành viết advanced queries trên dữ liệu thực tế.

---

## 📊 Sample Data

```javascript
// Tạo blog collection
db.blog.insertMany([
  {
    _id: 1,
    title: "Getting Started with MongoDB",
    content: "MongoDB is a popular NoSQL database. Learn the basics.",
    author: "alice",
    tags: ["mongodb", "database", "nosql"],
    rating: 4.5,
    views: 1000,
    location: { type: "Point", coordinates: [-73.97, 40.77] }
  },
  {
    _id: 2,
    title: "Advanced MongoDB Techniques",
    content: "Learn aggregation pipeline, transactions, and replication.",
    author: "bob",
    tags: ["mongodb", "advanced", "aggregation"],
    rating: 4.8,
    views: 2000,
    location: { type: "Point", coordinates: [-74.01, 40.71] }
  },
  {
    _id: 3,
    title: "Database Design Best Practices",
    content: "Schema design, normalization, and denormalization strategies.",
    author: "charlie",
    tags: ["database", "design", "schema"],
    rating: 4.9,
    views: 1500,
    location: { type: "Point", coordinates: [-73.95, 40.75] }
  },
  {
    _id: 4,
    title: "SQL vs NoSQL",
    content: "Comparison between SQL and NoSQL databases.",
    author: "alice",
    tags: ["sql", "nosql", "comparison"],
    rating: 4.3,
    views: 800,
    location: { type: "Point", coordinates: [-73.98, 40.76] }
  }
])

// Tạo index
db.blog.createIndex({ title: "text", content: "text" })
db.blog.createIndex({ location: "2dsphere" })
```

---

## 🔥 Bài Tập Cơ Bản (Difficulty: ⭐)

### Bài 1: Text Search Cơ Bản
**Yêu Cầu:** Tìm tất cả posts chứa từ "mongodb"

```javascript
// Viết query ở đây
```

**Đáp Án:**
```javascript
db.blog.find({ $text: { $search: "mongodb" } })
```

---

### Bài 2: Regex Cơ Bản
**Yêu Cầu:** Tìm posts có author bắt đầu bằng "a"

```javascript
// Viết query ở đây
```

**Đáp Án:**
```javascript
db.blog.find({ author: { $regex: "^a" } })
```

---

### Bài 3: Array Query
**Yêu Cầu:** Tìm posts có tag "mongodb"

```javascript
// Viết query ở đây
```

**Đáp Án:**
```javascript
db.blog.find({ tags: "mongodb" })
```

---

## 🔥🔥 Bài Tập Trung Bình (Difficulty: ⭐⭐)

### Bài 4: Text Search với Exclusion
**Yêu Cầu:** Tìm posts chứa "database" nhưng không chứa "sql"

```javascript
// Viết query ở đây
```

**Đáp Án:**
```javascript
db.blog.find({ $text: { $search: "database -sql" } })
```

---

### Bài 5: Regex Case-Insensitive
**Yêu Cầu:** Tìm posts có author "ALICE" (case-insensitive)

```javascript
// Viết query ở đây
```

**Đáp Án:**
```javascript
db.blog.find({ author: { $regex: "alice", $options: "i" } })
```

---

### Bài 6: Multiple Conditions
**Yêu Cầu:** Tìm posts từ "alice" hoặc "bob" với rating >= 4.5

```javascript
// Viết query ở đây
```

**Đáp Án:**
```javascript
db.blog.find({
  $or: [{ author: "alice" }, { author: "bob" }],
  rating: { $gte: 4.5 }
})
```

---

### Bài 7: Array $all
**Yêu Cầu:** Tìm posts có cả tag "mongodb" và "advanced"

```javascript
// Viết query ở đây
```

**Đáp Án:**
```javascript
db.blog.find({ tags: { $all: ["mongodb", "advanced"] } })
```

---

## 🔥🔥🔥 Bài Tập Nâng Cao (Difficulty: ⭐⭐⭐)

### Bài 8: Text Search với Scoring
**Yêu Cầu:** Tìm posts chứa "mongodb" và sắp xếp theo relevance score (top 3)

```javascript
// Viết query ở đây
```

**Đáp Án:**
```javascript
db.blog.find(
  { $text: { $search: "mongodb" } },
  { score: { $meta: "textScore" } }
).sort({ score: { $meta: "textScore" } }).limit(3)
```

---

### Bài 9: Complex Regex
**Yêu Cầu:** Tìm posts có title chứa "MongoDB" hoặc "Database" (case-insensitive)

```javascript
// Viết query ở đây
```

**Đáp Án:**
```javascript
db.blog.find({
  title: { $regex: "(mongodb|database)", $options: "i" }
})
```

---

### Bài 10: Geospatial Query
**Yêu Cầu:** Tìm posts trong vòng 10km từ điểm [-73.97, 40.77]

```javascript
// Viết query ở đây
```

**Đáp Án:**
```javascript
db.blog.find({
  location: {
    $near: {
      $geometry: { type: "Point", coordinates: [-73.97, 40.77] },
      $maxDistance: 10000
    }
  }
})
```

---

### Bài 11: Combining Text Search + Conditions
**Yêu Cầu:** Tìm posts chứa "mongodb" với rating >= 4.5 và views >= 1000

```javascript
// Viết query ở đây
```

**Đáp Án:**
```javascript
db.blog.find({
  $text: { $search: "mongodb" },
  rating: { $gte: 4.5 },
  views: { $gte: 1000 }
})
```

---

### Bài 12: Array $in + Regex
**Yêu Cầu:** Tìm posts có tag trong ["mongodb", "database"] và author chứa "a"

```javascript
// Viết query ở đây
```

**Đáp Án:**
```javascript
db.blog.find({
  tags: { $in: ["mongodb", "database"] },
  author: { $regex: "a" }
})
```

---

## 🏆 Bài Tập Thách Thức (Difficulty: ⭐⭐⭐⭐)

### Bài 13: Advanced Text Search
**Yêu Cầu:** Tìm posts chứa "mongodb" hoặc "database" nhưng không chứa "sql", sắp xếp theo relevance, giới hạn 5 kết quả

```javascript
// Viết query ở đây
```

**Đáp Án:**
```javascript
db.blog.find(
  { $text: { $search: "mongodb database -sql" } },
  { score: { $meta: "textScore" } }
).sort({ score: { $meta: "textScore" } }).limit(5)
```

---

### Bài 14: Complex Geospatial + Text Search
**Yêu Cầu:** Tìm posts chứa "mongodb" trong vòng 20km từ [-73.97, 40.77], sắp xếp theo khoảng cách

```javascript
// Viết query ở đây
```

**Đáp Án:**
```javascript
db.blog.find({
  $text: { $search: "mongodb" },
  location: {
    $near: {
      $geometry: { type: "Point", coordinates: [-73.97, 40.77] },
      $maxDistance: 20000
    }
  }
}).sort({ location: 1 })
```

---

### Bài 15: Multiple Conditions + Sorting
**Yêu Cầu:** Tìm posts từ "alice" hoặc "bob", có rating >= 4.3, có tag "mongodb" hoặc "database", sắp xếp theo views giảm dần

```javascript
// Viết query ở đây
```

**Đáp Án:**
```javascript
db.blog.find({
  $or: [{ author: "alice" }, { author: "bob" }],
  rating: { $gte: 4.3 },
  tags: { $in: ["mongodb", "database"] }
}).sort({ views: -1 })
```

---

## 📋 Checklist

- [ ] Hoàn thành bài 1-3 (Cơ bản)
- [ ] Hoàn thành bài 4-7 (Trung bình)
- [ ] Hoàn thành bài 8-12 (Nâng cao)
- [ ] Hoàn thành bài 13-15 (Thách thức)

---

**Bài Tập Hoàn Thành ✅**

