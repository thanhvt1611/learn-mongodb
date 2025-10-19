# 💬 Project 2: Real-time Chat Application

## 📋 Mô Tả

Xây dựng một real-time chat application với các tính năng:
- Real-time messaging với Socket.io
- Chat rooms và direct messages
- Transactions cho data consistency
- Performance optimization

## 🎯 Mục Tiêu Học Tập

### Level 2 Concepts
- ✅ Transactions (multi-document ACID operations)
- ✅ Performance Optimization (indexes, caching, bulk operations)
- ✅ Real-time Updates (change streams)
- ✅ Schema Design (messages, rooms, users)

### Technical Skills
- ✅ Socket.io integration
- ✅ Transaction management
- ✅ Query optimization
- ✅ Caching strategies

---

## 🏗️ Kiến Trúc

### Collections

#### 1. Users Collection
```javascript
{
  _id: ObjectId,
  username: String,
  email: String,
  passwordHash: String,
  profile: {
    displayName: String,
    avatar: String,
    status: String  // "online", "offline", "away"
  },
  lastSeen: Date,
  createdAt: Date,
  updatedAt: Date
}
```

#### 2. Rooms Collection
```javascript
{
  _id: ObjectId,
  name: String,
  type: String,  // "group", "direct"
  memberIds: [ObjectId],
  adminIds: [ObjectId],
  settings: {
    isPrivate: Boolean,
    maxMembers: Number
  },
  stats: {
    messagesCount: Number,
    membersCount: Number
  },
  lastMessageAt: Date,
  createdAt: Date,
  updatedAt: Date
}
```

#### 3. Messages Collection
```javascript
{
  _id: ObjectId,
  roomId: ObjectId,
  userId: ObjectId,
  content: String,
  type: String,  // "text", "image", "file"
  attachments: [{
    url: String,
    type: String,
    size: Number
  }],
  replyTo: ObjectId,  // Message ID being replied to
  isEdited: Boolean,
  isDeleted: Boolean,
  readBy: [{
    userId: ObjectId,
    readAt: Date
  }],
  createdAt: Date,
  updatedAt: Date
}
```

#### 4. RoomMembers Collection
```javascript
{
  _id: ObjectId,
  roomId: ObjectId,
  userId: ObjectId,
  role: String,  // "admin", "member"
  joinedAt: Date,
  lastReadAt: Date,
  unreadCount: Number
}
```

---

## 🚀 Tính Năng

### 1. User Management
- ✅ Register/Login
- ✅ Update profile
- ✅ Online/Offline status
- ✅ Last seen tracking

### 2. Room Management
- ✅ Create room (group/direct)
- ✅ Join/Leave room
- ✅ Add/Remove members
- ✅ Update room settings
- ✅ Delete room

### 3. Messaging
- ✅ Send message (text, image, file)
- ✅ Edit message
- ✅ Delete message
- ✅ Reply to message
- ✅ Real-time delivery

### 4. Read Receipts
- ✅ Mark message as read
- ✅ Track read status
- ✅ Unread count per room

### 5. Real-time Features
- ✅ Typing indicators
- ✅ Online status
- ✅ Message notifications
- ✅ Room updates

---

## 📊 Transactions Usage

### 1. Send Message Transaction
```javascript
const session = client.startSession()

await session.withTransaction(async () => {
  // Insert message
  await db.messages.insertOne(
    { roomId, userId, content, ... },
    { session }
  )
  
  // Update room last message
  await db.rooms.updateOne(
    { _id: roomId },
    { 
      $set: { lastMessageAt: new Date() },
      $inc: { 'stats.messagesCount': 1 }
    },
    { session }
  )
  
  // Update unread count for other members
  await db.roomMembers.updateMany(
    { roomId, userId: { $ne: userId } },
    { $inc: { unreadCount: 1 } },
    { session }
  )
})
```

### 2. Create Room Transaction
```javascript
const session = client.startSession()

await session.withTransaction(async () => {
  // Create room
  const room = await db.rooms.insertOne(
    { name, type, memberIds, ... },
    { session }
  )
  
  // Create room members
  const members = memberIds.map(userId => ({
    roomId: room.insertedId,
    userId,
    role: adminIds.includes(userId) ? 'admin' : 'member',
    joinedAt: new Date(),
    unreadCount: 0
  }))
  
  await db.roomMembers.insertMany(members, { session })
})
```

### 3. Delete Room Transaction
```javascript
const session = client.startSession()

await session.withTransaction(async () => {
  // Delete room
  await db.rooms.deleteOne({ _id: roomId }, { session })
  
  // Delete all messages
  await db.messages.deleteMany({ roomId }, { session })
  
  // Delete all room members
  await db.roomMembers.deleteMany({ roomId }, { session })
})
```

---

## 🔍 Performance Optimization

### Index Strategy
```javascript
// Users
db.users.createIndex({ username: 1 }, { unique: true })
db.users.createIndex({ email: 1 }, { unique: true })
db.users.createIndex({ 'profile.status': 1 })

// Rooms
db.rooms.createIndex({ memberIds: 1 })
db.rooms.createIndex({ type: 1 })
db.rooms.createIndex({ lastMessageAt: -1 })

// Messages
db.messages.createIndex({ roomId: 1, createdAt: -1 })
db.messages.createIndex({ userId: 1 })
db.messages.createIndex({ content: 'text' })

// RoomMembers
db.roomMembers.createIndex({ roomId: 1, userId: 1 }, { unique: true })
db.roomMembers.createIndex({ userId: 1 })
db.roomMembers.createIndex({ roomId: 1, unreadCount: 1 })
```

### Caching Strategy
```javascript
// Cache user profiles (1 hour)
cache.set(`user:${userId}`, userData, 3600)

// Cache room info (30 minutes)
cache.set(`room:${roomId}`, roomData, 1800)

// Cache room members (30 minutes)
cache.set(`room:${roomId}:members`, membersData, 1800)

// Cache recent messages (5 minutes)
cache.set(`room:${roomId}:messages`, messagesData, 300)
```

### Bulk Operations
```javascript
// Mark multiple messages as read
const operations = messageIds.map(messageId => ({
  updateOne: {
    filter: { _id: messageId },
    update: {
      $addToSet: {
        readBy: { userId, readAt: new Date() }
      }
    }
  }
}))

await db.messages.bulkWrite(operations)
```

---

## 🔄 Real-time Updates

### Socket.io Events

#### Client → Server
```javascript
// Join room
socket.emit('join-room', { roomId })

// Send message
socket.emit('send-message', { roomId, content })

// Typing indicator
socket.emit('typing', { roomId })

// Mark as read
socket.emit('mark-read', { roomId, messageId })
```

#### Server → Client
```javascript
// New message
socket.emit('new-message', { message })

// User joined
socket.emit('user-joined', { userId, roomId })

// User left
socket.emit('user-left', { userId, roomId })

// Typing indicator
socket.emit('user-typing', { userId, roomId })

// Message read
socket.emit('message-read', { messageId, userId })
```

### Change Streams
```javascript
// Watch for new messages
const changeStream = db.messages.watch()

changeStream.on('change', (change) => {
  if (change.operationType === 'insert') {
    const message = change.fullDocument
    
    // Emit to room members
    io.to(message.roomId).emit('new-message', message)
  }
})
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

### 6. Open Browser
```
http://localhost:3000
```

---

## 🧪 Testing

```bash
# Run all tests
npm test

# Run specific test
npm test -- --grep "Message"

# Test with coverage
npm run test:coverage
```

---

## 📚 Học Được Gì

### 1. Transactions
- Multi-document ACID operations
- Transaction error handling
- Retry logic for transient errors
- Write concerns and read concerns

### 2. Performance Optimization
- Index strategy for chat queries
- Caching frequently accessed data
- Bulk operations for batch updates
- Query optimization techniques

### 3. Real-time Features
- Socket.io integration
- Change streams for real-time updates
- Event-driven architecture
- Broadcasting to rooms

### 4. Schema Design
- Message threading
- Read receipts tracking
- Room membership management
- Optimizing for chat queries

---

## 🎯 Challenges

### Challenge 1: Message Pagination
- Implement efficient pagination
- Load older messages on scroll
- Optimize query performance

### Challenge 2: Unread Count
- Track unread messages per room
- Update counts in real-time
- Handle edge cases

### Challenge 3: Search Messages
- Implement full-text search
- Search within room
- Optimize search performance

---

## 📊 Performance Metrics

### Target Metrics
- Message delivery: < 100ms
- Room load time: < 200ms
- Search response: < 300ms
- Support 1000+ concurrent users

---

**Project hoàn thành khi:**
- ✅ Tất cả features hoạt động
- ✅ Transactions được implement đúng
- ✅ Real-time updates hoạt động
- ✅ Performance đạt target metrics
- ✅ Tests pass 100%

---

**Good luck! 🚀**

