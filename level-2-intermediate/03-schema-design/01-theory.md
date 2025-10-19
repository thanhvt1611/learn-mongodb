# 📚 Module 2.3: Schema Design - Lý Thuyết

## 🎯 Mục Tiêu

Sau khi hoàn thành module này, bạn sẽ:
- ✅ Hiểu embedding vs referencing
- ✅ Biết khi nào dùng embedding
- ✅ Biết khi nào dùng referencing
- ✅ Thiết kế schema cho real-world scenarios
- ✅ Tối ưu hóa schema cho performance

---

## 📖 Nội Dung

### 1. Embedding vs Referencing

#### Embedding (Denormalization)
```javascript
// Embedding: Lưu data liên quan trong cùng document
{
  _id: 1,
  name: "John",
  email: "john@example.com",
  address: {
    street: "123 Main St",
    city: "New York",
    zipcode: "10001"
  },
  phone: ["555-1234", "555-5678"]
}
```

**Ưu Điểm:**
- ✅ Một query lấy tất cả data
- ✅ Atomic updates
- ✅ Tốt cho read-heavy workloads
- ✅ Không cần joins

**Nhược Điểm:**
- ❌ Data duplication
- ❌ Document size lớn
- ❌ Khó update shared data
- ❌ Không flexible

---

#### Referencing (Normalization)
```javascript
// Users collection
{
  _id: 1,
  name: "John",
  email: "john@example.com",
  addressId: ObjectId("...")
}

// Addresses collection
{
  _id: ObjectId("..."),
  street: "123 Main St",
  city: "New York",
  zipcode: "10001"
}
```

**Ưu Điểm:**
- ✅ Không data duplication
- ✅ Document size nhỏ
- ✅ Dễ update shared data
- ✅ Flexible

**Nhược Điểm:**
- ❌ Cần multiple queries
- ❌ Cần joins ($lookup)
- ❌ Tốt cho write-heavy workloads

---

### 2. Design Patterns

#### One-to-One Relationship

**Option 1: Embedding**
```javascript
// User với một profile
{
  _id: 1,
  name: "John",
  profile: {
    bio: "Software engineer",
    avatar: "url",
    website: "example.com"
  }
}
```

**Option 2: Referencing**
```javascript
// Users
{ _id: 1, name: "John", profileId: ObjectId(...) }

// Profiles
{ _id: ObjectId(...), bio: "Software engineer", avatar: "url" }
```

---

#### One-to-Many Relationship

**Option 1: Embedding (Small Array)**
```javascript
// User với posts (nếu số lượng nhỏ)
{
  _id: 1,
  name: "John",
  posts: [
    { _id: 1, title: "Post 1", content: "..." },
    { _id: 2, title: "Post 2", content: "..." }
  ]
}
```

**Option 2: Referencing (Large Array)**
```javascript
// Users
{ _id: 1, name: "John" }

// Posts
{ _id: 1, userId: 1, title: "Post 1", content: "..." }
{ _id: 2, userId: 1, title: "Post 2", content: "..." }
```

**Option 3: Hybrid (Parent Reference)**
```javascript
// Users
{ _id: 1, name: "John", postIds: [1, 2, 3] }

// Posts
{ _id: 1, userId: 1, title: "Post 1", content: "..." }
```

---

#### Many-to-Many Relationship

**Option 1: Array of References**
```javascript
// Students
{
  _id: 1,
  name: "John",
  courseIds: [1, 2, 3]
}

// Courses
{
  _id: 1,
  name: "MongoDB",
  studentIds: [1, 2, 3]
}
```

**Option 2: Separate Collection**
```javascript
// Enrollments
{
  _id: 1,
  studentId: 1,
  courseId: 1,
  enrolledAt: ISODate("2024-01-01")
}
```

---

### 3. Schema Design Patterns

#### Attribute Pattern
```javascript
// Lưu attributes động
{
  _id: 1,
  name: "Product",
  attributes: [
    { key: "color", value: "red" },
    { key: "size", value: "large" },
    { key: "material", value: "cotton" }
  ]
}
```

#### Subset Pattern
```javascript
// Lưu subset data thường xuyên được access
// Users collection
{
  _id: 1,
  name: "John",
  email: "john@example.com",
  recentPosts: [
    { _id: 1, title: "Post 1", createdAt: ISODate(...) },
    { _id: 2, title: "Post 2", createdAt: ISODate(...) }
  ]
}

// Posts collection
{
  _id: 1,
  userId: 1,
  title: "Post 1",
  content: "...",
  createdAt: ISODate(...)
}
```

#### Extended Reference Pattern
```javascript
// Lưu thêm data từ referenced document
{
  _id: 1,
  userId: 1,
  userName: "John",  // Copied from users collection
  userEmail: "john@example.com",  // Copied from users collection
  title: "Post 1",
  content: "..."
}
```

---

### 4. Real-World Schema Examples

#### E-commerce Product
```javascript
{
  _id: ObjectId(),
  name: "Laptop",
  category: "Electronics",
  price: 1000,
  stock: 10,
  description: "High-performance laptop",
  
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
  
  // Referencing: Images (large array)
  imageIds: [ObjectId(), ObjectId()],
  
  // Referencing: Supplier
  supplierId: ObjectId(),
  
  createdAt: ISODate(),
  updatedAt: ISODate()
}
```

#### Blog Post
```javascript
{
  _id: ObjectId(),
  title: "MongoDB Tutorial",
  slug: "mongodb-tutorial",
  content: "...",
  
  // Embedding: Author info
  author: {
    _id: 1,
    name: "John",
    email: "john@example.com"
  },
  
  // Embedding: Tags
  tags: ["mongodb", "database", "tutorial"],
  
  // Referencing: Comments
  commentIds: [ObjectId(), ObjectId()],
  
  // Metadata
  views: 1000,
  likes: 50,
  createdAt: ISODate(),
  updatedAt: ISODate()
}
```

#### Social Media User
```javascript
{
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
  
  // Embedding: Recent posts (subset)
  recentPosts: [
    { _id: 1, title: "Post 1", createdAt: ISODate() }
  ],
  
  // Metadata
  createdAt: ISODate(),
  updatedAt: ISODate()
}
```

---

### 5. Schema Optimization

#### Document Size Considerations
```javascript
// ✅ Good: Reasonable document size
{
  _id: 1,
  name: "John",
  email: "john@example.com",
  address: { street: "123 Main", city: "NYC" }
}

// ❌ Bad: Document too large
{
  _id: 1,
  name: "John",
  allPosts: [... 1000 posts ...],  // Too large
  allComments: [... 5000 comments ...]  // Too large
}
```

#### Index Strategy
```javascript
// Index frequently queried fields
db.users.createIndex({ email: 1 })
db.posts.createIndex({ userId: 1, createdAt: -1 })

// Compound index for common queries
db.orders.createIndex({ userId: 1, status: 1 })

// Sparse index for optional fields
db.users.createIndex({ phone: 1 }, { sparse: true })
```

#### Query Performance
```javascript
// ✅ Good: Embedding for frequently accessed data
db.users.find({ _id: 1 })  // Get user with embedded address

// ❌ Bad: Referencing for frequently accessed data
db.users.find({ _id: 1 })  // Get user
db.addresses.find({ _id: user.addressId })  // Separate query
```

---

## 🎓 Tóm Tắt

| Scenario | Recommendation |
|----------|-----------------|
| One-to-One | Embedding |
| One-to-Many (small) | Embedding |
| One-to-Many (large) | Referencing |
| Many-to-Many | Referencing or Separate Collection |
| Frequently accessed | Embedding |
| Rarely accessed | Referencing |
| Shared data | Referencing |
| Atomic updates | Embedding |

---

## 📚 Tài Liệu Tham Khảo

- [MongoDB Schema Design](https://docs.mongodb.com/manual/core/data-model-design/)
- [MongoDB Data Model Patterns](https://docs.mongodb.com/manual/data-modeling/)
- [Embedding vs Referencing](https://docs.mongodb.com/manual/core/data-model-design/#data-model-embedding)

---

**Lý Thuyết Hoàn Thành ✅**

