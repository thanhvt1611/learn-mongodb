# 📋 Requirements - Real-time Chat Application

## 🎯 Functional Requirements

### 1. User Management

#### 1.1 Authentication
- ✅ User registration với email và password
- ✅ Email validation
- ✅ Password hashing (bcrypt)
- ✅ Login với JWT token
- ✅ Logout

#### 1.2 Profile Management
- ✅ View profile
- ✅ Update profile (display name, avatar)
- ✅ Update status (online, offline, away)
- ✅ Last seen tracking

#### 1.3 User Status
- ✅ Online/Offline indicator
- ✅ Last seen timestamp
- ✅ Away status (auto after 5 minutes)

---

### 2. Room Management

#### 2.1 Create Room
- ✅ Create group room (multiple members)
- ✅ Create direct room (2 members)
- ✅ Set room name and settings
- ✅ Add initial members
- ✅ Set admins

#### 2.2 Join/Leave Room
- ✅ Join public room
- ✅ Leave room
- ✅ Auto-create direct room if not exists

#### 2.3 Manage Members
- ✅ Add members (admin only)
- ✅ Remove members (admin only)
- ✅ Promote to admin
- ✅ View members list

#### 2.4 Room Settings
- ✅ Update room name (admin only)
- ✅ Set private/public
- ✅ Set max members limit
- ✅ Delete room (admin only)

---

### 3. Messaging

#### 3.1 Send Message
- ✅ Send text message
- ✅ Send image
- ✅ Send file attachment
- ✅ Reply to message
- ✅ Validation (max length, file size)

#### 3.2 Message Actions
- ✅ Edit own message
- ✅ Delete own message
- ✅ Delete any message (admin)
- ✅ View message history

#### 3.3 Message Delivery
- ✅ Real-time delivery via Socket.io
- ✅ Offline message queue
- ✅ Message persistence
- ✅ Delivery confirmation

---

### 4. Read Receipts

#### 4.1 Mark as Read
- ✅ Auto-mark when viewing room
- ✅ Manual mark as read
- ✅ Track read timestamp per user

#### 4.2 Unread Count
- ✅ Show unread count per room
- ✅ Update count in real-time
- ✅ Reset count when reading

#### 4.3 Read Status
- ✅ Show who read message
- ✅ Show read timestamp
- ✅ Display read indicators

---

### 5. Real-time Features

#### 5.1 Typing Indicators
- ✅ Show when user is typing
- ✅ Display typing user name
- ✅ Auto-hide after 3 seconds

#### 5.2 Online Status
- ✅ Show online users
- ✅ Update status in real-time
- ✅ Last seen for offline users

#### 5.3 Notifications
- ✅ New message notification
- ✅ Mention notification
- ✅ Room invite notification

---

### 6. Search & Filter

#### 6.1 Search Messages
- ✅ Full-text search in room
- ✅ Search across all rooms
- ✅ Filter by date range
- ✅ Filter by sender

#### 6.2 Search Rooms
- ✅ Search by room name
- ✅ Filter by type (group/direct)
- ✅ Sort by last message

#### 6.3 Search Users
- ✅ Search by username
- ✅ Search by display name
- ✅ Filter by online status

---

## 🔧 Technical Requirements

### 1. Database

#### 1.1 Collections
- ✅ users
- ✅ rooms
- ✅ messages
- ✅ roomMembers

#### 1.2 Indexes
- ✅ Unique indexes (username, email)
- ✅ Compound indexes (roomId + createdAt)
- ✅ Text indexes (message content)
- ✅ Sparse indexes (optional fields)

#### 1.3 Transactions
- ✅ Send message transaction
- ✅ Create room transaction
- ✅ Delete room transaction
- ✅ Add/Remove member transaction

---

### 2. API Design

#### 2.1 REST API
```
POST   /api/auth/register
POST   /api/auth/login
GET    /api/users/:id
PUT    /api/users/:id
GET    /api/rooms
POST   /api/rooms
GET    /api/rooms/:id
PUT    /api/rooms/:id
DELETE /api/rooms/:id
POST   /api/rooms/:id/members
DELETE /api/rooms/:id/members/:userId
GET    /api/rooms/:id/messages
POST   /api/rooms/:id/messages
PUT    /api/messages/:id
DELETE /api/messages/:id
POST   /api/messages/:id/read
```

#### 2.2 Socket.io Events
```
// Client → Server
join-room
leave-room
send-message
typing
stop-typing
mark-read

// Server → Client
new-message
message-edited
message-deleted
user-joined
user-left
user-typing
user-online
user-offline
message-read
```

---

### 3. Performance

#### 3.1 Query Optimization
- ✅ Use indexes for all queries
- ✅ Limit fields returned (projection)
- ✅ Pagination for message history
- ✅ Avoid N+1 queries

#### 3.2 Caching
- ✅ Cache user profiles (1 hour)
- ✅ Cache room info (30 minutes)
- ✅ Cache room members (30 minutes)
- ✅ Cache recent messages (5 minutes)

#### 3.3 Bulk Operations
- ✅ Bulk mark messages as read
- ✅ Bulk update unread counts
- ✅ Batch insert messages

#### 3.4 Real-time Optimization
- ✅ Socket.io rooms for broadcasting
- ✅ Redis adapter for scaling
- ✅ Message queuing for offline users

---

### 4. Security

#### 4.1 Authentication
- ✅ JWT token authentication
- ✅ Token expiration (24 hours)
- ✅ Refresh token mechanism

#### 4.2 Authorization
- ✅ User can only access joined rooms
- ✅ Admin-only actions (add/remove members)
- ✅ Message ownership validation

#### 4.3 Input Validation
- ✅ Sanitize user input
- ✅ Validate message content
- ✅ Validate file uploads
- ✅ Prevent XSS attacks

#### 4.4 Rate Limiting
- ✅ Limit messages per minute (10)
- ✅ Limit API requests per user (100/min)
- ✅ Prevent spam

---

### 5. Testing

#### 5.1 Unit Tests
- ✅ Test all models
- ✅ Test all services
- ✅ Test transaction logic
- ✅ Coverage > 80%

#### 5.2 Integration Tests
- ✅ Test all API endpoints
- ✅ Test Socket.io events
- ✅ Test transactions
- ✅ Coverage > 70%

#### 5.3 Performance Tests
- ✅ Load testing (1000 concurrent users)
- ✅ Message delivery latency < 100ms
- ✅ Room load time < 200ms

---

## 📊 Data Requirements

### 1. Data Volume
- ✅ Support 10,000+ users
- ✅ Support 100,000+ rooms
- ✅ Support 10,000,000+ messages
- ✅ Support 1,000+ concurrent connections

### 2. Data Retention
- ✅ Keep all messages
- ✅ Archive old rooms (inactive > 1 year)
- ✅ Delete user data on request

### 3. Backup
- ✅ Daily backups
- ✅ Point-in-time recovery
- ✅ Backup retention: 30 days

---

## 🎯 Success Criteria

### 1. Functionality
- ✅ All features working
- ✅ Real-time updates working
- ✅ Transactions working correctly
- ✅ No critical bugs

### 2. Performance
- ✅ Message delivery < 100ms
- ✅ Room load time < 200ms
- ✅ Search response < 300ms
- ✅ Support 1000+ concurrent users

### 3. Reliability
- ✅ Transaction success rate > 99%
- ✅ Message delivery rate > 99.9%
- ✅ Uptime > 99.9%

### 4. Code Quality
- ✅ Clean code
- ✅ Well documented
- ✅ Test coverage > 80%
- ✅ No code smells

---

## 📈 Scalability Requirements

### 1. Horizontal Scaling
- ✅ Stateless API servers
- ✅ Redis adapter for Socket.io
- ✅ Load balancing

### 2. Database Scaling
- ✅ Replica set for high availability
- ✅ Read preference for queries
- ✅ Connection pooling

### 3. Caching
- ✅ Redis for session storage
- ✅ Redis for caching
- ✅ Cache invalidation strategy

---

**Requirements hoàn thành! ✅**

