# 📋 Blog Management System - Requirements

## 1. User Management

### 1.1 User Schema

```javascript
{
  _id: ObjectId,
  username: String (required, unique),
  email: String (required, unique, valid email),
  password: String (required, hashed),
  profile: {
    firstName: String,
    lastName: String,
    bio: String,
    avatar: String
  },
  role: String (enum: ['user', 'admin']),
  status: String (enum: ['active', 'inactive']),
  createdAt: Date,
  updatedAt: Date
}
```

### 1.2 User Operations

**Create User**
```javascript
POST /users
{
  username: 'john_doe',
  email: 'john@example.com',
  password: 'password123',
  profile: { firstName: 'John', lastName: 'Doe' }
}
```

**Get User**
```javascript
GET /users/:id
```

**Update User**
```javascript
PUT /users/:id
{
  profile: { bio: 'Updated bio' }
}
```

**Delete User**
```javascript
DELETE /users/:id
```

**List Users**
```javascript
GET /users?page=1&limit=10
```

---

## 2. Blog Post Management

### 2.1 Post Schema

```javascript
{
  _id: ObjectId,
  title: String (required),
  slug: String (required, unique),
  content: String (required),
  excerpt: String,
  author: ObjectId (ref: User),
  category: String,
  tags: [String],
  status: String (enum: ['draft', 'published']),
  views: Number (default: 0),
  likes: Number (default: 0),
  comments: [ObjectId] (ref: Comment),
  createdAt: Date,
  updatedAt: Date
}
```

### 2.2 Post Operations

**Create Post**
```javascript
POST /posts
{
  title: 'My First Post',
  content: 'Post content...',
  category: 'technology',
  tags: ['mongodb', 'nodejs']
}
```

**Get Post**
```javascript
GET /posts/:id
```

**Update Post**
```javascript
PUT /posts/:id
{
  title: 'Updated Title',
  content: 'Updated content'
}
```

**Delete Post**
```javascript
DELETE /posts/:id
```

**List Posts**
```javascript
GET /posts?category=technology&page=1&limit=10
```

**Search Posts**
```javascript
GET /posts/search?q=mongodb
```

**Get Top Posts**
```javascript
GET /posts/top?limit=5
```

---

## 3. Comment Management

### 3.1 Comment Schema

```javascript
{
  _id: ObjectId,
  content: String (required),
  author: ObjectId (ref: User),
  post: ObjectId (ref: Post),
  likes: Number (default: 0),
  createdAt: Date,
  updatedAt: Date
}
```

### 3.2 Comment Operations

**Add Comment**
```javascript
POST /posts/:postId/comments
{
  content: 'Great post!'
}
```

**Get Comments**
```javascript
GET /posts/:postId/comments
```

**Delete Comment**
```javascript
DELETE /comments/:id
```

---

## 4. Analytics

### 4.1 Post Statistics

**Posts by Category**
```javascript
GET /analytics/posts-by-category
Response:
[
  { category: 'technology', count: 5, totalViews: 150 },
  { category: 'lifestyle', count: 3, totalViews: 80 }
]
```

**Top Posts**
```javascript
GET /analytics/top-posts?limit=5
Response:
[
  { title: 'Post 1', views: 100, likes: 20 },
  { title: 'Post 2', views: 80, likes: 15 }
]
```

**User Statistics**
```javascript
GET /analytics/users/:userId
Response:
{
  totalPosts: 10,
  totalComments: 25,
  totalViews: 500,
  averageViews: 50
}
```

---

## 5. Indexes

### 5.1 Required Indexes

```javascript
// Users
db.users.createIndex({ username: 1 }, { unique: true })
db.users.createIndex({ email: 1 }, { unique: true })
db.users.createIndex({ status: 1 })

// Posts
db.posts.createIndex({ slug: 1 }, { unique: true })
db.posts.createIndex({ author: 1 })
db.posts.createIndex({ category: 1 })
db.posts.createIndex({ status: 1, createdAt: -1 })
db.posts.createIndex({ tags: 1 })

// Comments
db.comments.createIndex({ post: 1 })
db.comments.createIndex({ author: 1 })
```

---

## 6. Validation Rules

### 6.1 User Validation

- username: 3-20 characters, alphanumeric
- email: valid email format
- password: minimum 8 characters
- firstName/lastName: 1-50 characters

### 6.2 Post Validation

- title: 5-200 characters
- content: minimum 50 characters
- category: from predefined list
- tags: maximum 5 tags

### 6.3 Comment Validation

- content: 1-500 characters

---

## 7. Error Handling

### 7.1 Error Codes

- 400: Bad Request (validation error)
- 401: Unauthorized
- 404: Not Found
- 409: Conflict (duplicate)
- 500: Server Error

### 7.2 Error Response

```javascript
{
  error: true,
  code: 400,
  message: 'Validation error',
  details: [
    { field: 'email', message: 'Invalid email format' }
  ]
}
```

---

## 8. Testing Requirements

### 8.1 Unit Tests

- [ ] User CRUD operations
- [ ] Post CRUD operations
- [ ] Comment CRUD operations
- [ ] Validation functions
- [ ] Analytics functions

### 8.2 Integration Tests

- [ ] Create user and post
- [ ] Add comment to post
- [ ] Update post and verify
- [ ] Delete user and cascade

---

## 9. Performance Requirements

- [ ] Query response time < 100ms
- [ ] Aggregation response time < 500ms
- [ ] Support 1000+ documents
- [ ] Proper indexing

---

**Hãy bắt đầu implement! 🚀**

