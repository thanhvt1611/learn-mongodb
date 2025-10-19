# 🔧 Module 2.3: Schema Design - Thực Hành

## 🎯 Mục Tiêu

Thực hành thiết kế schema cho các real-world scenarios.

---

## 1️⃣ Embedding vs Referencing

### Example 1: User with Address

**Option 1: Embedding**
```javascript
// Users collection
db.users.insertOne({
  _id: 1,
  name: "John",
  email: "john@example.com",
  address: {
    street: "123 Main St",
    city: "New York",
    zipcode: "10001"
  }
})

// Query: Get user with address
db.users.findOne({ _id: 1 })
```

**Option 2: Referencing**
```javascript
// Users collection
db.users.insertOne({
  _id: 1,
  name: "John",
  email: "john@example.com",
  addressId: ObjectId("...")
})

// Addresses collection
db.addresses.insertOne({
  _id: ObjectId("..."),
  street: "123 Main St",
  city: "New York",
  zipcode: "10001"
})

// Query: Get user with address
db.users.findOne({ _id: 1 })
db.addresses.findOne({ _id: user.addressId })
```

---

### Example 2: User with Posts

**Option 1: Embedding (Small Array)**
```javascript
// Users collection
db.users.insertOne({
  _id: 1,
  name: "John",
  posts: [
    { _id: 1, title: "Post 1", content: "..." },
    { _id: 2, title: "Post 2", content: "..." }
  ]
})
```

**Option 2: Referencing (Large Array)**
```javascript
// Users collection
db.users.insertOne({
  _id: 1,
  name: "John"
})

// Posts collection
db.posts.insertMany([
  { _id: 1, userId: 1, title: "Post 1", content: "..." },
  { _id: 2, userId: 1, title: "Post 2", content: "..." }
])

// Query: Get user posts
db.posts.find({ userId: 1 })
```

---

## 2️⃣ One-to-Many Relationships

### Blog Schema

```javascript
// Authors collection
db.authors.insertOne({
  _id: 1,
  name: "John",
  email: "john@example.com",
  bio: "Software engineer"
})

// Posts collection
db.posts.insertMany([
  {
    _id: 1,
    title: "MongoDB Tutorial",
    content: "...",
    authorId: 1,
    tags: ["mongodb", "database"],
    createdAt: ISODate()
  },
  {
    _id: 2,
    title: "Node.js Guide",
    content: "...",
    authorId: 1,
    tags: ["nodejs", "javascript"],
    createdAt: ISODate()
  }
])

// Comments collection
db.comments.insertMany([
  {
    _id: 1,
    postId: 1,
    authorId: 2,
    content: "Great post!",
    createdAt: ISODate()
  }
])

// Queries
// Get all posts by author
db.posts.find({ authorId: 1 })

// Get post with comments
db.posts.findOne({ _id: 1 })
db.comments.find({ postId: 1 })
```

---

## 3️⃣ Many-to-Many Relationships

### Student-Course Enrollment

```javascript
// Students collection
db.students.insertMany([
  { _id: 1, name: "Alice", email: "alice@example.com" },
  { _id: 2, name: "Bob", email: "bob@example.com" }
])

// Courses collection
db.courses.insertMany([
  { _id: 1, name: "MongoDB", instructor: "John" },
  { _id: 2, name: "Node.js", instructor: "Jane" }
])

// Enrollments collection
db.enrollments.insertMany([
  { _id: 1, studentId: 1, courseId: 1, enrolledAt: ISODate() },
  { _id: 2, studentId: 1, courseId: 2, enrolledAt: ISODate() },
  { _id: 3, studentId: 2, courseId: 1, enrolledAt: ISODate() }
])

// Queries
// Get courses for student
db.enrollments.find({ studentId: 1 })

// Get students for course
db.enrollments.find({ courseId: 1 })
```

---

## 4️⃣ E-commerce Product Schema

```javascript
// Products collection
db.products.insertOne({
  _id: ObjectId(),
  name: "Laptop",
  category: "Electronics",
  price: 1000,
  stock: 10,
  
  // Embedding: Specifications
  specifications: {
    cpu: "Intel i7",
    ram: "16GB",
    storage: "512GB SSD"
  },
  
  // Embedding: Reviews (small array)
  reviews: [
    {
      userId: 1,
      rating: 5,
      comment: "Great product!",
      createdAt: ISODate()
    }
  ],
  
  // Referencing: Supplier
  supplierId: ObjectId(),
  
  createdAt: ISODate(),
  updatedAt: ISODate()
})

// Queries
// Get product
db.products.findOne({ _id: ObjectId() })

// Get products by category
db.products.find({ category: "Electronics" })

// Get products by price range
db.products.find({ price: { $gte: 500, $lte: 1500 } })
```

---

## 5️⃣ Social Media User Schema

```javascript
// Users collection
db.users.insertOne({
  _id: ObjectId(),
  username: "john_doe",
  email: "john@example.com",
  
  // Embedding: Profile
  profile: {
    firstName: "John",
    lastName: "Doe",
    bio: "Software engineer",
    avatar: "url",
    website: "example.com"
  },
  
  // Referencing: Followers/Following
  followerIds: [ObjectId(), ObjectId()],
  followingIds: [ObjectId(), ObjectId()],
  
  // Metadata
  createdAt: ISODate(),
  updatedAt: ISODate()
})

// Posts collection
db.posts.insertOne({
  _id: ObjectId(),
  userId: ObjectId(),
  content: "Hello world!",
  likes: 10,
  comments: 5,
  createdAt: ISODate()
})

// Queries
// Get user profile
db.users.findOne({ username: "john_doe" })

// Get user posts
db.posts.find({ userId: ObjectId() })

// Get followers
db.users.findOne({ _id: ObjectId() }, { followerIds: 1 })
```

---

## 6️⃣ Schema Optimization

### Index Strategy

```javascript
// Single field index
db.users.createIndex({ email: 1 })
db.posts.createIndex({ authorId: 1 })

// Compound index
db.posts.createIndex({ authorId: 1, createdAt: -1 })
db.orders.createIndex({ userId: 1, status: 1 })

// Sparse index for optional fields
db.users.createIndex({ phone: 1 }, { sparse: true })

// Partial index
db.posts.createIndex(
  { authorId: 1 },
  { partialFilterExpression: { status: "published" } }
)
```

---

## 📝 Bài Tập Thực Hành

### Bài 1: Design User-Address Schema
```javascript
// Thiết kế schema cho user với address
// Quyết định: Embedding hay Referencing?
// Viết insert queries
```

### Bài 2: Design Blog Schema
```javascript
// Thiết kế schema cho blog:
// - Authors
// - Posts
// - Comments
// Viết queries để lấy posts của author
```

### Bài 3: Design E-commerce Schema
```javascript
// Thiết kế schema cho e-commerce:
// - Products
// - Categories
// - Reviews
// Viết queries để lấy products by category
```

### Bài 4: Design Social Media Schema
```javascript
// Thiết kế schema cho social media:
// - Users
// - Posts
// - Followers/Following
// Viết queries để lấy user posts
```

---

**Thực Hành Hoàn Thành ✅**

