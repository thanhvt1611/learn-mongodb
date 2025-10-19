# 🏗️ Architecture - Social Media Platform

## 📊 System Overview

```
┌─────────────┐
│   Client    │
│  (Browser)  │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│  Express    │
│   Server    │
└──────┬──────┘
       │
       ├──────► ┌──────────┐
       │        │  Redis   │ (Cache)
       │        └──────────┘
       │
       └──────► ┌──────────┐
                │ MongoDB  │ (Database)
                └──────────┘
```

---

## 📁 Project Structure

```
social-media-platform/
├── src/
│   ├── config/
│   │   ├── database.js       # MongoDB connection
│   │   └── cache.js          # Redis connection
│   ├── models/
│   │   ├── User.js
│   │   ├── Post.js
│   │   ├── Comment.js
│   │   ├── Like.js
│   │   └── Follow.js
│   ├── routes/
│   │   ├── users.js
│   │   ├── posts.js
│   │   ├── comments.js
│   │   └── search.js
│   ├── controllers/
│   │   ├── userController.js
│   │   ├── postController.js
│   │   ├── commentController.js
│   │   └── searchController.js
│   ├── services/
│   │   ├── userService.js
│   │   ├── postService.js
│   │   ├── commentService.js
│   │   ├── likeService.js
│   │   └── followService.js
│   ├── middleware/
│   │   ├── auth.js
│   │   ├── validation.js
│   │   └── errorHandler.js
│   ├── utils/
│   │   ├── jwt.js
│   │   ├── bcrypt.js
│   │   └── pagination.js
│   └── index.js
├── scripts/
│   ├── setup.js
│   └── seed.js
├── tests/
│   ├── unit/
│   └── integration/
├── .env.example
├── package.json
└── README.md
```

---

## 🗄️ Database Schema

### Users Collection
```javascript
{
  _id: ObjectId("..."),
  username: "john_doe",
  email: "john@example.com",
  passwordHash: "$2b$10$...",
  profile: {
    firstName: "John",
    lastName: "Doe",
    bio: "Software engineer",
    avatar: "https://...",
    location: {
      type: "Point",
      coordinates: [-73.97, 40.77]  // [lng, lat]
    }
  },
  followerIds: [ObjectId("..."), ObjectId("...")],
  followingIds: [ObjectId("..."), ObjectId("...")],
  stats: {
    postsCount: 42,
    followersCount: 150,
    followingCount: 200
  },
  createdAt: ISODate("2025-01-01T00:00:00Z"),
  updatedAt: ISODate("2025-01-15T10:30:00Z")
}
```

### Posts Collection
```javascript
{
  _id: ObjectId("..."),
  userId: ObjectId("..."),
  content: "Hello world! #mongodb #nodejs",
  images: [
    "https://example.com/image1.jpg",
    "https://example.com/image2.jpg"
  ],
  tags: ["mongodb", "nodejs"],
  location: {
    type: "Point",
    coordinates: [-73.97, 40.77]
  },
  stats: {
    likesCount: 25,
    commentsCount: 10,
    sharesCount: 5
  },
  createdAt: ISODate("2025-01-15T10:00:00Z"),
  updatedAt: ISODate("2025-01-15T10:30:00Z")
}
```

### Comments Collection
```javascript
{
  _id: ObjectId("..."),
  postId: ObjectId("..."),
  userId: ObjectId("..."),
  content: "Great post!",
  parentCommentId: null,  // null for top-level, ObjectId for replies
  likesCount: 5,
  createdAt: ISODate("2025-01-15T10:05:00Z"),
  updatedAt: ISODate("2025-01-15T10:05:00Z")
}
```

### Likes Collection
```javascript
{
  _id: ObjectId("..."),
  userId: ObjectId("..."),
  targetId: ObjectId("..."),  // Post or Comment ID
  targetType: "post",  // "post" or "comment"
  createdAt: ISODate("2025-01-15T10:10:00Z")
}
```

### Follows Collection
```javascript
{
  _id: ObjectId("..."),
  followerId: ObjectId("..."),  // User who follows
  followingId: ObjectId("..."), // User being followed
  createdAt: ISODate("2025-01-15T10:15:00Z")
}
```

---

## 🔍 Index Strategy

### Users Indexes
```javascript
db.users.createIndex({ username: 1 }, { unique: true })
db.users.createIndex({ email: 1 }, { unique: true })
db.users.createIndex({ "profile.location": "2dsphere" })
db.users.createIndex({ createdAt: -1 })
```

### Posts Indexes
```javascript
db.posts.createIndex({ userId: 1, createdAt: -1 })
db.posts.createIndex({ tags: 1 })
db.posts.createIndex({ content: "text" })
db.posts.createIndex({ location: "2dsphere" })
db.posts.createIndex({ createdAt: -1 })
db.posts.createIndex({ "stats.likesCount": -1 })
```

### Comments Indexes
```javascript
db.comments.createIndex({ postId: 1, createdAt: -1 })
db.comments.createIndex({ userId: 1 })
db.comments.createIndex({ parentCommentId: 1 })
```

### Likes Indexes
```javascript
db.likes.createIndex({ targetId: 1, targetType: 1 })
db.likes.createIndex({ userId: 1, targetId: 1 }, { unique: true })
db.likes.createIndex({ userId: 1 })
```

### Follows Indexes
```javascript
db.follows.createIndex({ followerId: 1 })
db.follows.createIndex({ followingId: 1 })
db.follows.createIndex({ followerId: 1, followingId: 1 }, { unique: true })
```

---

## 🔄 Data Flow

### 1. Create Post Flow
```
Client → POST /api/posts
  ↓
Auth Middleware (verify JWT)
  ↓
Validation Middleware (validate input)
  ↓
Post Controller
  ↓
Post Service
  ↓
MongoDB (insert post)
  ↓
Update user stats
  ↓
Invalidate cache
  ↓
Return response
```

### 2. Home Feed Flow
```
Client → GET /api/feed
  ↓
Auth Middleware
  ↓
Check Redis cache
  ↓ (cache miss)
Post Service
  ↓
Aggregation Pipeline:
  - Get following IDs
  - Match posts from following
  - Lookup user info
  - Lookup comments count
  - Sort by date
  - Paginate
  ↓
Cache result (5 min)
  ↓
Return response
```

### 3. Search Posts Flow
```
Client → GET /api/search?q=mongodb
  ↓
Auth Middleware
  ↓
Search Controller
  ↓
Text Search Query
  ↓
MongoDB (text index)
  ↓
Return results
```

---

## 🚀 API Endpoints

### User Endpoints
```
POST   /api/auth/register      # Register user
POST   /api/auth/login         # Login user
GET    /api/users/:id          # Get user profile
PUT    /api/users/:id          # Update profile
DELETE /api/users/:id          # Delete account
POST   /api/users/:id/follow   # Follow user
DELETE /api/users/:id/follow   # Unfollow user
GET    /api/users/:id/followers # Get followers
GET    /api/users/:id/following # Get following
```

### Post Endpoints
```
GET    /api/posts              # Get all posts
GET    /api/posts/:id          # Get single post
POST   /api/posts              # Create post
PUT    /api/posts/:id          # Update post
DELETE /api/posts/:id          # Delete post
POST   /api/posts/:id/like     # Like post
DELETE /api/posts/:id/like     # Unlike post
GET    /api/posts/:id/likes    # Get post likes
```

### Comment Endpoints
```
GET    /api/posts/:id/comments # Get post comments
POST   /api/posts/:id/comments # Add comment
PUT    /api/comments/:id       # Update comment
DELETE /api/comments/:id       # Delete comment
POST   /api/comments/:id/like  # Like comment
DELETE /api/comments/:id/like  # Unlike comment
```

### Feed Endpoints
```
GET    /api/feed               # Home feed
GET    /api/feed/explore       # Explore feed
GET    /api/feed/user/:id      # User feed
```

### Search Endpoints
```
GET    /api/search/users       # Search users
GET    /api/search/posts       # Search posts
GET    /api/search/tags        # Search by tags
GET    /api/search/nearby      # Search nearby posts
```

---

## 🔐 Security

### Authentication
- JWT token in Authorization header
- Token expiration: 24 hours
- Refresh token mechanism

### Authorization
- User can only edit own posts
- User can only delete own comments
- Admin role for moderation

### Input Validation
- Sanitize all user input
- Validate email format
- Validate password strength
- Prevent XSS attacks

### Rate Limiting
- 100 requests per minute per user
- 5 login attempts per hour
- 10 posts per hour per user

---

## 📊 Performance Optimization

### Caching Strategy
```javascript
// Cache user profiles (1 hour)
cache.set(`user:${userId}`, userData, 3600)

// Cache home feed (5 minutes)
cache.set(`feed:${userId}`, feedData, 300)

// Cache trending tags (1 hour)
cache.set('trending:tags', tagsData, 3600)
```

### Query Optimization
- Use indexes for all queries
- Limit fields returned (projection)
- Use aggregation pipeline efficiently
- Avoid N+1 queries

### Pagination
- Default limit: 20 items
- Max limit: 100 items
- Use skip/limit for pagination

---

## 🧪 Testing Strategy

### Unit Tests
- Test all models
- Test all services
- Test all utilities
- Coverage > 80%

### Integration Tests
- Test all API endpoints
- Test authentication flow
- Test database operations
- Coverage > 70%

### Performance Tests
- Load testing (1000 concurrent users)
- Query performance testing
- Response time < 200ms

---

**Architecture hoàn thành! ✅**

