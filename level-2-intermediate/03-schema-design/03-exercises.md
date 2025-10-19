# 💪 Module 2.3: Schema Design - Bài Tập

## 🎯 Mục Tiêu

Thực hành thiết kế schema cho các real-world scenarios.

---

## 🔥 Bài Tập Cơ Bản (Difficulty: ⭐)

### Bài 1: User-Address Schema (Embedding)
**Yêu Cầu:** Thiết kế schema cho user với address (embedding)

```javascript
// Viết schema ở đây
```

**Đáp Án:**
```javascript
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
```

---

### Bài 2: User-Address Schema (Referencing)
**Yêu Cầu:** Thiết kế schema cho user với address (referencing)

```javascript
// Viết schema ở đây
```

**Đáp Án:**
```javascript
// Users
db.users.insertOne({
  _id: 1,
  name: "John",
  email: "john@example.com",
  addressId: ObjectId("...")
})

// Addresses
db.addresses.insertOne({
  _id: ObjectId("..."),
  street: "123 Main St",
  city: "New York",
  zipcode: "10001"
})
```

---

### Bài 3: One-to-Many (Posts)
**Yêu Cầu:** Thiết kế schema cho author với posts

```javascript
// Viết schema ở đây
```

**Đáp Án:**
```javascript
// Authors
db.authors.insertOne({
  _id: 1,
  name: "John"
})

// Posts
db.posts.insertMany([
  { _id: 1, authorId: 1, title: "Post 1" },
  { _id: 2, authorId: 1, title: "Post 2" }
])
```

---

## 🔥🔥 Bài Tập Trung Bình (Difficulty: ⭐⭐)

### Bài 4: Blog Schema
**Yêu Cầu:** Thiết kế complete blog schema với:
- Authors
- Posts
- Comments
- Tags

```javascript
// Viết schema ở đây
```

**Đáp Án:**
```javascript
// Authors
db.authors.insertOne({
  _id: 1,
  name: "John",
  email: "john@example.com",
  bio: "Software engineer"
})

// Posts
db.posts.insertOne({
  _id: 1,
  title: "MongoDB Tutorial",
  content: "...",
  authorId: 1,
  tags: ["mongodb", "database"],
  createdAt: ISODate()
})

// Comments
db.comments.insertOne({
  _id: 1,
  postId: 1,
  authorId: 2,
  content: "Great post!",
  createdAt: ISODate()
})
```

---

### Bài 5: Many-to-Many (Student-Course)
**Yêu Cầu:** Thiết kế schema cho student-course enrollment

```javascript
// Viết schema ở đây
```

**Đáp Án:**
```javascript
// Students
db.students.insertOne({
  _id: 1,
  name: "Alice",
  email: "alice@example.com"
})

// Courses
db.courses.insertOne({
  _id: 1,
  name: "MongoDB",
  instructor: "John"
})

// Enrollments
db.enrollments.insertOne({
  _id: 1,
  studentId: 1,
  courseId: 1,
  enrolledAt: ISODate()
})
```

---

### Bài 6: E-commerce Product Schema
**Yêu Cầu:** Thiết kế schema cho product với:
- Specifications (embedding)
- Reviews (embedding)
- Supplier (referencing)

```javascript
// Viết schema ở đây
```

**Đáp Án:**
```javascript
db.products.insertOne({
  _id: ObjectId(),
  name: "Laptop",
  category: "Electronics",
  price: 1000,
  stock: 10,
  specifications: {
    cpu: "Intel i7",
    ram: "16GB",
    storage: "512GB SSD"
  },
  reviews: [
    {
      userId: 1,
      rating: 5,
      comment: "Great product!",
      createdAt: ISODate()
    }
  ],
  supplierId: ObjectId(),
  createdAt: ISODate()
})
```

---

## 🔥🔥🔥 Bài Tập Nâng Cao (Difficulty: ⭐⭐⭐)

### Bài 7: Social Media User Schema
**Yêu Cầu:** Thiết kế schema cho social media user với:
- Profile (embedding)
- Followers/Following (referencing)
- Posts (referencing)

```javascript
// Viết schema ở đây
```

**Đáp Án:**
```javascript
// Users
db.users.insertOne({
  _id: ObjectId(),
  username: "john_doe",
  email: "john@example.com",
  profile: {
    firstName: "John",
    lastName: "Doe",
    bio: "Software engineer",
    avatar: "url"
  },
  followerIds: [ObjectId(), ObjectId()],
  followingIds: [ObjectId(), ObjectId()],
  createdAt: ISODate()
})

// Posts
db.posts.insertOne({
  _id: ObjectId(),
  userId: ObjectId(),
  content: "Hello world!",
  likes: 10,
  createdAt: ISODate()
})
```

---

### Bài 8: E-commerce Order Schema
**Yêu Cầu:** Thiết kế schema cho order với:
- User info (referencing)
- Items (embedding)
- Shipping address (embedding)

```javascript
// Viết schema ở đây
```

**Đáp Án:**
```javascript
db.orders.insertOne({
  _id: ObjectId(),
  userId: 1,
  items: [
    {
      productId: 1,
      name: "Laptop",
      quantity: 1,
      price: 1000
    }
  ],
  shippingAddress: {
    street: "123 Main St",
    city: "New York",
    zipcode: "10001"
  },
  total: 1000,
  status: "pending",
  createdAt: ISODate()
})
```

---

### Bài 9: Hospital Patient Schema
**Yêu Cầu:** Thiết kế schema cho hospital patient với:
- Personal info (embedding)
- Medical history (referencing)
- Appointments (referencing)

```javascript
// Viết schema ở đây
```

**Đáp Án:**
```javascript
// Patients
db.patients.insertOne({
  _id: ObjectId(),
  name: "John",
  email: "john@example.com",
  personalInfo: {
    dob: ISODate("1990-01-01"),
    gender: "M",
    phone: "555-1234"
  },
  medicalHistoryIds: [ObjectId(), ObjectId()],
  appointmentIds: [ObjectId(), ObjectId()],
  createdAt: ISODate()
})

// Medical History
db.medicalHistory.insertOne({
  _id: ObjectId(),
  patientId: ObjectId(),
  diagnosis: "Flu",
  treatment: "Rest and fluids",
  date: ISODate()
})

// Appointments
db.appointments.insertOne({
  _id: ObjectId(),
  patientId: ObjectId(),
  doctorId: ObjectId(),
  date: ISODate(),
  reason: "Checkup"
})
```

---

## 🏆 Bài Tập Thách Thức (Difficulty: ⭐⭐⭐⭐)

### Bài 10: Complete E-commerce Schema
**Yêu Cầu:** Thiết kế complete e-commerce schema với:
- Users
- Products
- Categories
- Orders
- Reviews
- Wishlist

```javascript
// Viết schema ở đây
```

**Đáp Án:**
```javascript
// Users
db.users.insertOne({
  _id: 1,
  name: "John",
  email: "john@example.com",
  wishlistIds: [1, 2, 3]
})

// Categories
db.categories.insertOne({
  _id: 1,
  name: "Electronics"
})

// Products
db.products.insertOne({
  _id: 1,
  name: "Laptop",
  categoryId: 1,
  price: 1000,
  reviews: [
    { userId: 1, rating: 5, comment: "Great!" }
  ]
})

// Orders
db.orders.insertOne({
  _id: 1,
  userId: 1,
  items: [
    { productId: 1, quantity: 1, price: 1000 }
  ],
  total: 1000,
  status: "pending"
})

// Wishlist
db.wishlist.insertOne({
  _id: 1,
  userId: 1,
  productIds: [1, 2, 3],
  createdAt: ISODate()
})
```

---

### Bài 11: Social Network Schema
**Yêu Cầu:** Thiết kế complete social network schema với:
- Users
- Posts
- Comments
- Likes
- Followers/Following

```javascript
// Viết schema ở đây
```

**Đáp Án:**
```javascript
// Users
db.users.insertOne({
  _id: 1,
  username: "john_doe",
  profile: { bio: "Engineer" },
  followerIds: [2, 3],
  followingIds: [4, 5]
})

// Posts
db.posts.insertOne({
  _id: 1,
  userId: 1,
  content: "Hello!",
  likes: 10,
  commentIds: [1, 2]
})

// Comments
db.comments.insertOne({
  _id: 1,
  postId: 1,
  userId: 2,
  content: "Nice post!"
})

// Likes
db.likes.insertOne({
  _id: 1,
  postId: 1,
  userId: 2,
  createdAt: ISODate()
})
```

---

## 📋 Checklist

- [ ] Hoàn thành bài 1-3 (Cơ bản)
- [ ] Hoàn thành bài 4-6 (Trung bình)
- [ ] Hoàn thành bài 7-9 (Nâng cao)
- [ ] Hoàn thành bài 10-11 (Thách thức)

---

**Bài Tập Hoàn Thành ✅**

