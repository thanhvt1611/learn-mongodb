# 🏗️ Architecture - Real-time Chat Application

## 📊 System Overview

```
┌─────────────┐
│   Client    │
│  (Browser)  │
└──────┬──────┘
       │
       ├──────► HTTP (REST API)
       │
       └──────► WebSocket (Socket.io)
              │
              ▼
       ┌─────────────┐
       │  Express +  │
       │  Socket.io  │
       └──────┬──────┘
              │
              ├──────► ┌──────────┐
              │        │  Redis   │ (Cache + Pub/Sub)
              │        └──────────┘
              │
              └──────► ┌──────────┐
                       │ MongoDB  │ (Database)
                       └──────────┘
```

---

## 📁 Project Structure

```
realtime-chat/
├── src/
│   ├── config/
│   │   ├── database.js       # MongoDB connection
│   │   ├── cache.js          # Redis connection
│   │   └── socket.js         # Socket.io setup
│   ├── models/
│   │   ├── User.js
│   │   ├── Room.js
│   │   ├── Message.js
│   │   └── RoomMember.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── users.js
│   │   ├── rooms.js
│   │   └── messages.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── userController.js
│   │   ├── roomController.js
│   │   └── messageController.js
│   ├── services/
│   │   ├── userService.js
│   │   ├── roomService.js
│   │   ├── messageService.js
│   │   └── transactionService.js
│   ├── socket/
│   │   ├── handlers/
│   │   │   ├── messageHandler.js
│   │   │   ├── roomHandler.js
│   │   │   └── typingHandler.js
│   │   └── middleware/
│   │       └── socketAuth.js
│   ├── middleware/
│   │   ├── auth.js
│   │   ├── validation.js
│   │   └── errorHandler.js
│   ├── utils/
│   │   ├── jwt.js
│   │   ├── bcrypt.js
│   │   └── pagination.js
│   └── index.js
├── public/
│   ├── index.html
│   ├── css/
│   └── js/
│       └── chat.js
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
    displayName: "John Doe",
    avatar: "https://...",
    status: "online"  // "online", "offline", "away"
  },
  lastSeen: ISODate("2025-01-15T10:30:00Z"),
  createdAt: ISODate("2025-01-01T00:00:00Z"),
  updatedAt: ISODate("2025-01-15T10:30:00Z")
}
```

### Rooms Collection
```javascript
{
  _id: ObjectId("..."),
  name: "General Chat",
  type: "group",  // "group" or "direct"
  memberIds: [ObjectId("..."), ObjectId("...")],
  adminIds: [ObjectId("...")],
  settings: {
    isPrivate: false,
    maxMembers: 100
  },
  stats: {
    messagesCount: 1250,
    membersCount: 15
  },
  lastMessageAt: ISODate("2025-01-15T10:30:00Z"),
  createdAt: ISODate("2025-01-01T00:00:00Z"),
  updatedAt: ISODate("2025-01-15T10:30:00Z")
}
```

### Messages Collection
```javascript
{
  _id: ObjectId("..."),
  roomId: ObjectId("..."),
  userId: ObjectId("..."),
  content: "Hello everyone!",
  type: "text",  // "text", "image", "file"
  attachments: [
    {
      url: "https://...",
      type: "image/png",
      size: 1024000
    }
  ],
  replyTo: ObjectId("..."),  // Message being replied to
  isEdited: false,
  isDeleted: false,
  readBy: [
    {
      userId: ObjectId("..."),
      readAt: ISODate("2025-01-15T10:31:00Z")
    }
  ],
  createdAt: ISODate("2025-01-15T10:30:00Z"),
  updatedAt: ISODate("2025-01-15T10:30:00Z")
}
```

### RoomMembers Collection
```javascript
{
  _id: ObjectId("..."),
  roomId: ObjectId("..."),
  userId: ObjectId("..."),
  role: "member",  // "admin" or "member"
  joinedAt: ISODate("2025-01-01T00:00:00Z"),
  lastReadAt: ISODate("2025-01-15T10:25:00Z"),
  unreadCount: 5
}
```

---

## 🔍 Index Strategy

### Users Indexes
```javascript
db.users.createIndex({ username: 1 }, { unique: true })
db.users.createIndex({ email: 1 }, { unique: true })
db.users.createIndex({ 'profile.status': 1 })
db.users.createIndex({ lastSeen: -1 })
```

### Rooms Indexes
```javascript
db.rooms.createIndex({ memberIds: 1 })
db.rooms.createIndex({ type: 1 })
db.rooms.createIndex({ lastMessageAt: -1 })
db.rooms.createIndex({ name: 'text' })
```

### Messages Indexes
```javascript
db.messages.createIndex({ roomId: 1, createdAt: -1 })
db.messages.createIndex({ userId: 1 })
db.messages.createIndex({ content: 'text' })
db.messages.createIndex({ isDeleted: 1, roomId: 1 })
```

### RoomMembers Indexes
```javascript
db.roomMembers.createIndex({ roomId: 1, userId: 1 }, { unique: true })
db.roomMembers.createIndex({ userId: 1 })
db.roomMembers.createIndex({ roomId: 1, unreadCount: 1 })
```

---

## 🔄 Transaction Flows

### 1. Send Message Transaction
```javascript
const session = client.startSession()

await session.withTransaction(async () => {
  // 1. Insert message
  const message = await db.messages.insertOne(
    {
      roomId,
      userId,
      content,
      type: 'text',
      createdAt: new Date()
    },
    { session }
  )
  
  // 2. Update room last message
  await db.rooms.updateOne(
    { _id: roomId },
    {
      $set: { lastMessageAt: new Date() },
      $inc: { 'stats.messagesCount': 1 }
    },
    { session }
  )
  
  // 3. Update unread count for other members
  await db.roomMembers.updateMany(
    { roomId, userId: { $ne: userId } },
    { $inc: { unreadCount: 1 } },
    { session }
  )
  
  return message
})
```

### 2. Create Room Transaction
```javascript
const session = client.startSession()

await session.withTransaction(async () => {
  // 1. Create room
  const room = await db.rooms.insertOne(
    {
      name,
      type,
      memberIds,
      adminIds,
      stats: { messagesCount: 0, membersCount: memberIds.length },
      createdAt: new Date()
    },
    { session }
  )
  
  // 2. Create room members
  const members = memberIds.map(userId => ({
    roomId: room.insertedId,
    userId,
    role: adminIds.includes(userId) ? 'admin' : 'member',
    joinedAt: new Date(),
    unreadCount: 0
  }))
  
  await db.roomMembers.insertMany(members, { session })
  
  return room
})
```

### 3. Mark Messages as Read Transaction
```javascript
const session = client.startSession()

await session.withTransaction(async () => {
  // 1. Update messages read status
  await db.messages.updateMany(
    { roomId, _id: { $in: messageIds } },
    {
      $addToSet: {
        readBy: { userId, readAt: new Date() }
      }
    },
    { session }
  )
  
  // 2. Reset unread count
  await db.roomMembers.updateOne(
    { roomId, userId },
    {
      $set: { unreadCount: 0, lastReadAt: new Date() }
    },
    { session }
  )
})
```

---

## 🔌 Socket.io Architecture

### Connection Flow
```
1. Client connects with JWT token
2. Server validates token
3. Server joins user to their rooms
4. Server broadcasts user online status
5. Client receives room data
```

### Event Handlers

#### Message Handler
```javascript
// Client sends message
socket.on('send-message', async (data) => {
  // Validate and save message (with transaction)
  const message = await messageService.sendMessage(data)
  
  // Broadcast to room
  io.to(data.roomId).emit('new-message', message)
})

// Client edits message
socket.on('edit-message', async (data) => {
  const message = await messageService.editMessage(data)
  io.to(message.roomId).emit('message-edited', message)
})
```

#### Room Handler
```javascript
// Join room
socket.on('join-room', async (data) => {
  socket.join(data.roomId)
  socket.to(data.roomId).emit('user-joined', {
    userId: socket.userId,
    roomId: data.roomId
  })
})

// Leave room
socket.on('leave-room', async (data) => {
  socket.leave(data.roomId)
  socket.to(data.roomId).emit('user-left', {
    userId: socket.userId,
    roomId: data.roomId
  })
})
```

#### Typing Handler
```javascript
// User typing
socket.on('typing', (data) => {
  socket.to(data.roomId).emit('user-typing', {
    userId: socket.userId,
    roomId: data.roomId
  })
})

// User stopped typing
socket.on('stop-typing', (data) => {
  socket.to(data.roomId).emit('user-stopped-typing', {
    userId: socket.userId,
    roomId: data.roomId
  })
})
```

---

## 📊 Performance Optimization

### Caching Strategy
```javascript
// User profile (1 hour)
cache.set(`user:${userId}`, userData, 3600)

// Room info (30 minutes)
cache.set(`room:${roomId}`, roomData, 1800)

// Room members (30 minutes)
cache.set(`room:${roomId}:members`, membersData, 1800)

// Recent messages (5 minutes)
cache.set(`room:${roomId}:messages:recent`, messagesData, 300)
```

### Query Optimization
```javascript
// Efficient message pagination
db.messages.find({ roomId, isDeleted: false })
  .sort({ createdAt: -1 })
  .limit(50)
  .project({ content: 1, userId: 1, createdAt: 1 })

// Efficient room list with unread count
db.roomMembers.aggregate([
  { $match: { userId } },
  {
    $lookup: {
      from: 'rooms',
      localField: 'roomId',
      foreignField: '_id',
      as: 'room'
    }
  },
  { $unwind: '$room' },
  { $sort: { 'room.lastMessageAt': -1 } }
])
```

---

## 🔐 Security

### Authentication
- JWT token in Socket.io handshake
- Token validation on connection
- Auto-disconnect on invalid token

### Authorization
- User can only access joined rooms
- Admin-only actions validated
- Message ownership checked

### Rate Limiting
- 10 messages per minute per user
- 100 API requests per minute
- Socket.io connection limit

---

**Architecture hoàn thành! ✅**

