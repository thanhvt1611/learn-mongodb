# 🌐 Project 1: Social Media Platform

## 📋 Mô Tả

Xây dựng một social media platform với các tính năng:
- Posts, likes, comments
- Followers/Following
- Complex queries và aggregation
- Schema design patterns

## 🎯 Mục Tiêu Học Tập

### Level 2 Concepts
- ✅ Advanced Queries (text search, regex, geospatial)
- ✅ Advanced Aggregation ($lookup, $unwind, $facet)
- ✅ Schema Design (embedding vs referencing)
- ✅ Performance Optimization

### Technical Skills
- ✅ Complex data relationships
- ✅ Query optimization
- ✅ Aggregation pipelines
- ✅ Index strategy

---

## 🏗️ Kiến Trúc

### Collections

#### 1. Users Collection
```javascript
{
  _id: ObjectId,
  username: String,
  email: String,
  profile: {
    firstName: String,
    lastName: String,
    bio: String,
    avatar: String,
    location: {
      type: "Point",
      coordinates: [longitude, latitude]
    }
  },
  followerIds: [ObjectId],
  followingIds: [ObjectId],
  stats: {
    postsCount: Number,
    followersCount: Number,
    followingCount: Number
  },
  createdAt: Date,
  updatedAt: Date
}
```

#### 2. Posts Collection
```javascript
{
  _id: ObjectId,
  userId: ObjectId,
  content: String,
  images: [String],
  tags: [String],
  location: {
    type: "Point",
    coordinates: [longitude, latitude]
  },
  stats: {
    likesCount: Number,
    commentsCount: Number,
    sharesCount: Number
  },
  createdAt: Date,
  updatedAt: Date
}
```

#### 3. Comments Collection
```javascript
{
  _id: ObjectId,
  postId: ObjectId,
  userId: ObjectId,
  content: String,
  parentCommentId: ObjectId,  // For nested comments
  likesCount: Number,
  createdAt: Date,
  updatedAt: Date
}
```

#### 4. Likes Collection
```javascript
{
  _id: ObjectId,
  userId: ObjectId,
  targetId: ObjectId,  // Post or Comment ID
  targetType: String,  // "post" or "comment"
  createdAt: Date
}
```

#### 5. Follows Collection
```javascript
{
  _id: ObjectId,
  followerId: ObjectId,
  followingId: ObjectId,
  createdAt: Date
}
```

---

## 🚀 Tính Năng

### 1. User Management
- ✅ Register/Login
- ✅ Update profile
- ✅ Follow/Unfollow users
- ✅ Search users by username, location

### 2. Post Management
- ✅ Create post with text, images, tags
- ✅ Edit/Delete post
- ✅ Like/Unlike post
- ✅ Search posts by text, tags, location

### 3. Comment Management
- ✅ Add comment to post
- ✅ Reply to comment (nested)
- ✅ Like/Unlike comment
- ✅ Delete comment

### 4. Feed & Discovery
- ✅ Home feed (posts from following)
- ✅ Explore feed (trending posts)
- ✅ User profile feed
- ✅ Search posts by location (geospatial)

### 5. Analytics
- ✅ User statistics
- ✅ Post engagement metrics
- ✅ Trending tags
- ✅ Popular users

---

## 📊 Queries Chính

### 1. Advanced Queries

#### Text Search
```javascript
// Search posts by content
db.posts.find({
  $text: { $search: "mongodb database" }
})

// Search users by username
db.users.find({
  username: { $regex: "^john", $options: "i" }
})
```

#### Geospatial Queries
```javascript
// Find posts near location
db.posts.find({
  location: {
    $near: {
      $geometry: { type: "Point", coordinates: [lng, lat] },
      $maxDistance: 5000  // 5km
    }
  }
})
```

### 2. Advanced Aggregation

#### Home Feed
```javascript
db.posts.aggregate([
  // Get posts from following users
  { $match: { userId: { $in: followingIds } } },
  { $sort: { createdAt: -1 } },
  { $limit: 20 },
  
  // Lookup user info
  {
    $lookup: {
      from: "users",
      localField: "userId",
      foreignField: "_id",
      as: "user"
    }
  },
  { $unwind: "$user" },
  
  // Lookup comments count
  {
    $lookup: {
      from: "comments",
      localField: "_id",
      foreignField: "postId",
      as: "comments"
    }
  },
  
  // Add fields
  {
    $addFields: {
      commentsCount: { $size: "$comments" }
    }
  },
  
  // Project final shape
  {
    $project: {
      content: 1,
      images: 1,
      tags: 1,
      stats: 1,
      createdAt: 1,
      "user.username": 1,
      "user.profile.avatar": 1,
      commentsCount: 1
    }
  }
])
```

#### User Statistics
```javascript
db.users.aggregate([
  { $match: { _id: userId } },
  
  // Lookup posts
  {
    $lookup: {
      from: "posts",
      localField: "_id",
      foreignField: "userId",
      as: "posts"
    }
  },
  
  // Lookup followers
  {
    $lookup: {
      from: "follows",
      localField: "_id",
      foreignField: "followingId",
      as: "followers"
    }
  },
  
  // Lookup following
  {
    $lookup: {
      from: "follows",
      localField: "_id",
      foreignField: "followerId",
      as: "following"
    }
  },
  
  // Calculate stats
  {
    $project: {
      username: 1,
      profile: 1,
      stats: {
        postsCount: { $size: "$posts" },
        followersCount: { $size: "$followers" },
        followingCount: { $size: "$following" },
        totalLikes: { $sum: "$posts.stats.likesCount" }
      }
    }
  }
])
```

#### Trending Tags
```javascript
db.posts.aggregate([
  // Unwind tags
  { $unwind: "$tags" },
  
  // Group by tag
  {
    $group: {
      _id: "$tags",
      count: { $sum: 1 },
      totalLikes: { $sum: "$stats.likesCount" }
    }
  },
  
  // Sort by engagement
  { $sort: { totalLikes: -1, count: -1 } },
  { $limit: 10 },
  
  // Format output
  {
    $project: {
      tag: "$_id",
      postsCount: "$count",
      totalLikes: 1
    }
  }
])
```

---

## 🔍 Index Strategy

```javascript
// Users
db.users.createIndex({ username: 1 }, { unique: true })
db.users.createIndex({ email: 1 }, { unique: true })
db.users.createIndex({ "profile.location": "2dsphere" })

// Posts
db.posts.createIndex({ userId: 1, createdAt: -1 })
db.posts.createIndex({ tags: 1 })
db.posts.createIndex({ content: "text" })
db.posts.createIndex({ location: "2dsphere" })
db.posts.createIndex({ createdAt: -1 })

// Comments
db.comments.createIndex({ postId: 1, createdAt: -1 })
db.comments.createIndex({ userId: 1 })

// Likes
db.likes.createIndex({ targetId: 1, targetType: 1 })
db.likes.createIndex({ userId: 1, targetId: 1 }, { unique: true })

// Follows
db.follows.createIndex({ followerId: 1 })
db.follows.createIndex({ followingId: 1 })
db.follows.createIndex({ followerId: 1, followingId: 1 }, { unique: true })
```

---

## 📦 Cài Đặt

### 1. Install Dependencies
```bash
npm install
```

### 2. Setup Environment
```bash
cp .env.example .env
# Edit .env with your MongoDB URI
```

### 3. Setup Database
```bash
node scripts/setup.js
```

### 4. Seed Data
```bash
node scripts/seed.js
```

### 5. Run Application
```bash
npm start
```

---

## 🧪 Testing

```bash
# Run all tests
npm test

# Run specific test
npm test -- --grep "User"
```

---

## 📚 Học Được Gì

### 1. Advanced Queries
- Text search với $text operator
- Regex patterns cho search
- Geospatial queries với $near

### 2. Advanced Aggregation
- $lookup cho joins
- $unwind cho arrays
- $facet cho multi-faceted aggregation
- Complex pipeline optimization

### 3. Schema Design
- Embedding vs Referencing
- Denormalization cho performance
- One-to-Many relationships
- Many-to-Many relationships

### 4. Performance Optimization
- Index strategy
- Query optimization
- Aggregation pipeline optimization
- Caching strategies

---

## 🎯 Challenges

### Challenge 1: Optimize Home Feed
- Implement efficient home feed query
- Handle large following lists
- Cache results

### Challenge 2: Real-time Notifications
- Implement notification system
- Use change streams
- Handle high volume

### Challenge 3: Search Optimization
- Implement full-text search
- Add autocomplete
- Optimize for performance

---

**Project hoàn thành khi:**
- ✅ Tất cả features hoạt động
- ✅ Queries được optimize
- ✅ Indexes được tạo đúng
- ✅ Tests pass 100%

---

**Good luck! 🚀**

