# 📚 MongoDB Setup & Connection - Lý Thuyết

Hiểu cách kết nối MongoDB từ Node.js và quản lý connections.

## 🎯 Mục Tiêu

Sau khi hoàn thành module này, bạn sẽ:
- Hiểu MongoDB connection string
- Biết cách kết nối từ Node.js
- Quản lý connection lifecycle
- Xử lý connection errors
- Sử dụng connection pooling

---

## 📖 1. MongoDB Connection String

### 1.1 Connection String Format

```
mongodb://[username[:password]@]host[:port][/[database][?options]]
```

**Components:**
- `username`: Database user (optional)
- `password`: User password (optional)
- `host`: Server hostname/IP
- `port`: Server port (default: 27017)
- `database`: Database name (optional)
- `options`: Connection options (optional)

### 1.2 Examples

**Local Connection (No Auth)**
```
mongodb://localhost:27017
```

**Local Connection with Database**
```
mongodb://localhost:27017/myapp
```

**Local Connection with Auth**
```
mongodb://admin:password@localhost:27017/myapp
```

**Atlas Connection**
```
mongodb+srv://username:password@cluster.mongodb.net/database?retryWrites=true&w=majority
```

**Docker Connection**
```
mongodb://admin:password@localhost:27017/myapp?authSource=admin
```

### 1.3 Common Options

| Option | Description | Example |
|--------|-------------|---------|
| `retryWrites` | Retry writes on failure | `retryWrites=true` |
| `w` | Write concern | `w=majority` |
| `j` | Journal writes | `j=true` |
| `authSource` | Auth database | `authSource=admin` |
| `maxPoolSize` | Max connections | `maxPoolSize=50` |
| `minPoolSize` | Min connections | `minPoolSize=10` |
| `serverSelectionTimeoutMS` | Timeout | `serverSelectionTimeoutMS=5000` |

---

## 📖 2. Node.js MongoDB Driver

### 2.1 Installation

```bash
npm install mongodb
```

### 2.2 Basic Connection

```javascript
const { MongoClient } = require('mongodb');

const uri = 'mongodb://localhost:27017';
const client = new MongoClient(uri);

async function connect() {
  try {
    await client.connect();
    console.log('Connected to MongoDB');
  } catch (error) {
    console.error('Connection failed:', error);
  }
}
```

### 2.3 Connection Lifecycle

```javascript
async function main() {
  const client = new MongoClient(uri);
  
  try {
    // 1. Connect
    await client.connect();
    console.log('✅ Connected');
    
    // 2. Get database
    const db = client.db('myapp');
    
    // 3. Get collection
    const collection = db.collection('users');
    
    // 4. Perform operations
    const result = await collection.findOne({});
    console.log('✅ Found:', result);
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    // 5. Close connection
    await client.close();
    console.log('✅ Disconnected');
  }
}
```

---

## 📖 3. Connection Pooling

### 3.1 What is Connection Pooling?

Connection pooling maintains a pool of reusable connections to the database.

**Benefits:**
✅ Reuse connections (faster)  
✅ Reduce overhead  
✅ Better performance  
✅ Handle concurrent requests  

### 3.2 Pool Configuration

```javascript
const client = new MongoClient(uri, {
  maxPoolSize: 50,      // Max connections
  minPoolSize: 10,      // Min connections
  maxIdleTimeMS: 45000, // Close idle connections
  waitQueueTimeoutMS: 10000 // Wait for connection
});
```

### 3.3 Pool Monitoring

```javascript
client.on('connectionPoolCreated', () => {
  console.log('Pool created');
});

client.on('connectionPoolClosed', () => {
  console.log('Pool closed');
});

client.on('connectionCreated', () => {
  console.log('Connection created');
});

client.on('connectionClosed', () => {
  console.log('Connection closed');
});
```

---

## 📖 4. Error Handling

### 4.1 Common Errors

**Connection Refused**
```
Error: connect ECONNREFUSED 127.0.0.1:27017
```
→ MongoDB not running

**Authentication Failed**
```
Error: authentication failed
```
→ Wrong username/password

**Network Timeout**
```
Error: connection timeout
```
→ Server unreachable

### 4.2 Error Handling Pattern

```javascript
async function safeConnect() {
  const client = new MongoClient(uri);
  
  try {
    await client.connect();
    return client;
  } catch (error) {
    if (error.name === 'MongoServerError') {
      console.error('Server error:', error.message);
    } else if (error.name === 'MongoAuthenticationError') {
      console.error('Auth error:', error.message);
    } else if (error.name === 'MongoNetworkError') {
      console.error('Network error:', error.message);
    } else {
      console.error('Unknown error:', error);
    }
    throw error;
  }
}
```

---

## 📖 5. Connection Management

### 5.1 Singleton Pattern

```javascript
let cachedClient = null;

async function getClient() {
  if (cachedClient) {
    return cachedClient;
  }
  
  const client = new MongoClient(uri);
  await client.connect();
  cachedClient = client;
  return client;
}

async function closeClient() {
  if (cachedClient) {
    await cachedClient.close();
    cachedClient = null;
  }
}
```

### 5.2 Connection Timeout

```javascript
const client = new MongoClient(uri, {
  serverSelectionTimeoutMS: 5000,  // 5 seconds
  socketTimeoutMS: 45000            // 45 seconds
});

try {
  await client.connect();
} catch (error) {
  console.error('Connection timeout');
}
```

### 5.3 Graceful Shutdown

```javascript
async function gracefulShutdown(client) {
  console.log('Shutting down...');
  
  try {
    await client.close();
    console.log('✅ Connection closed');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error closing connection:', error);
    process.exit(1);
  }
}

// Handle signals
process.on('SIGINT', () => gracefulShutdown(client));
process.on('SIGTERM', () => gracefulShutdown(client));
```

---

## 📖 6. Environment Variables

### 6.1 .env File

```
MONGODB_URI=mongodb://localhost:27017
DB_NAME=myapp
NODE_ENV=development
```

### 6.2 Load Environment Variables

```javascript
require('dotenv').config();

const uri = process.env.MONGODB_URI;
const dbName = process.env.DB_NAME;
const nodeEnv = process.env.NODE_ENV;
```

### 6.3 Configuration by Environment

```javascript
const config = {
  development: {
    uri: 'mongodb://localhost:27017',
    dbName: 'myapp_dev'
  },
  production: {
    uri: process.env.MONGODB_URI,
    dbName: process.env.DB_NAME
  }
};

const env = process.env.NODE_ENV || 'development';
const { uri, dbName } = config[env];
```

---

## 📖 7. Practical Examples

### 7.1 Simple Connection

```javascript
const { MongoClient } = require('mongodb');

async function main() {
  const client = new MongoClient('mongodb://localhost:27017');
  
  try {
    await client.connect();
    const db = client.db('test');
    const result = await db.adminCommand({ ping: 1 });
    console.log('✅ Connected:', result);
  } finally {
    await client.close();
  }
}

main();
```

### 7.2 Connection with Retry

```javascript
async function connectWithRetry(uri, maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      const client = new MongoClient(uri);
      await client.connect();
      console.log('✅ Connected');
      return client;
    } catch (error) {
      console.log(`Attempt ${i + 1} failed, retrying...`);
      if (i === maxRetries - 1) throw error;
      await new Promise(r => setTimeout(r, 1000 * (i + 1)));
    }
  }
}
```

### 7.3 Connection Pool Monitoring

```javascript
const client = new MongoClient(uri, {
  maxPoolSize: 50,
  minPoolSize: 10
});

client.on('connectionPoolCreated', (event) => {
  console.log('Pool created:', event);
});

client.on('connectionCheckedOut', (event) => {
  console.log('Connection checked out');
});

client.on('connectionCheckedIn', (event) => {
  console.log('Connection checked in');
});
```

---

## 🎓 Tóm Tắt

| Khái Niệm | Mô Tả |
|-----------|-------|
| **Connection String** | URI để kết nối MongoDB |
| **MongoClient** | Driver để kết nối |
| **Connection Pooling** | Reuse connections |
| **Error Handling** | Xử lý lỗi kết nối |
| **Lifecycle** | Connect → Use → Close |
| **Environment Variables** | Config từ .env |

---

**Bạn đã hiểu cách kết nối! Hãy tiếp tục với phần thực hành. 🚀**

