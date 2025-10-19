# 🛠️ MongoDB Setup & Connection - Thực Hành

Thực hành kết nối MongoDB từ Node.js.

---

## 🔧 Bước 1: Project Setup

### 1.1 Tạo Project

```bash
mkdir mongodb-connection-demo
cd mongodb-connection-demo
npm init -y
npm install mongodb dotenv
```

### 1.2 Tạo .env File

```
MONGODB_URI=mongodb://localhost:27017
DB_NAME=myapp
NODE_ENV=development
```

### 1.3 Tạo Thư Mục

```bash
mkdir src
mkdir src/config
mkdir src/utils
```

---

## 🔧 Bước 2: Basic Connection

### 2.1 Tạo File `src/config/database.js`

```javascript
const { MongoClient } = require('mongodb');
require('dotenv').config();

const uri = process.env.MONGODB_URI;
const dbName = process.env.DB_NAME;

let cachedClient = null;

async function connectDB() {
  if (cachedClient) {
    console.log('✅ Using cached connection');
    return cachedClient;
  }

  try {
    const client = new MongoClient(uri);
    await client.connect();
    
    console.log('✅ Connected to MongoDB');
    cachedClient = client;
    return client;
  } catch (error) {
    console.error('❌ Connection failed:', error.message);
    throw error;
  }
}

async function getDB() {
  const client = await connectDB();
  return client.db(dbName);
}

async function closeDB() {
  if (cachedClient) {
    await cachedClient.close();
    cachedClient = null;
    console.log('✅ Connection closed');
  }
}

module.exports = { connectDB, getDB, closeDB };
```

### 2.2 Tạo File `src/test-connection.js`

```javascript
const { connectDB, closeDB } = require('./config/database');

async function main() {
  try {
    console.log('🔄 Connecting to MongoDB...');
    const client = await connectDB();
    
    console.log('✅ Connection successful');
    
    // Test ping
    const db = client.db();
    const result = await db.adminCommand({ ping: 1 });
    console.log('✅ Ping result:', result);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await closeDB();
  }
}

main();
```

### 2.3 Chạy Script

```bash
node src/test-connection.js
```

**Expected Output:**
```
🔄 Connecting to MongoDB...
✅ Connected to MongoDB
✅ Connection successful
✅ Ping result: { ok: 1 }
✅ Connection closed
```

---

## 🔧 Bước 3: Connection with Error Handling

### 3.1 Tạo File `src/utils/error-handler.js`

```javascript
class MongoConnectionError extends Error {
  constructor(message, originalError) {
    super(message);
    this.name = 'MongoConnectionError';
    this.originalError = originalError;
  }
}

function handleConnectionError(error) {
  if (error.name === 'MongoServerError') {
    return new MongoConnectionError('Server error', error);
  } else if (error.name === 'MongoAuthenticationError') {
    return new MongoConnectionError('Authentication failed', error);
  } else if (error.name === 'MongoNetworkError') {
    return new MongoConnectionError('Network error', error);
  } else if (error.code === 'ECONNREFUSED') {
    return new MongoConnectionError('Connection refused - MongoDB not running', error);
  }
  return error;
}

module.exports = { MongoConnectionError, handleConnectionError };
```

### 3.2 Tạo File `src/config/database-safe.js`

```javascript
const { MongoClient } = require('mongodb');
const { handleConnectionError } = require('../utils/error-handler');
require('dotenv').config();

const uri = process.env.MONGODB_URI;
const dbName = process.env.DB_NAME;

async function connectDBSafe(maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      console.log(`🔄 Connection attempt ${i + 1}/${maxRetries}...`);
      
      const client = new MongoClient(uri, {
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000
      });
      
      await client.connect();
      console.log('✅ Connected to MongoDB');
      return client;
      
    } catch (error) {
      const handledError = handleConnectionError(error);
      console.error(`❌ Attempt ${i + 1} failed:`, handledError.message);
      
      if (i === maxRetries - 1) {
        throw handledError;
      }
      
      const delay = 1000 * (i + 1);
      console.log(`⏳ Retrying in ${delay}ms...`);
      await new Promise(r => setTimeout(r, delay));
    }
  }
}

module.exports = { connectDBSafe };
```

### 3.3 Tạo File `src/test-connection-safe.js`

```javascript
const { connectDBSafe } = require('./config/database-safe');

async function main() {
  let client;
  
  try {
    client = await connectDBSafe(3);
    
    const db = client.db();
    const result = await db.adminCommand({ ping: 1 });
    console.log('✅ Ping successful:', result);
    
  } catch (error) {
    console.error('❌ Failed to connect:', error.message);
    process.exit(1);
  } finally {
    if (client) {
      await client.close();
      console.log('✅ Connection closed');
    }
  }
}

main();
```

### 3.4 Chạy Script

```bash
node src/test-connection-safe.js
```

---

## 🔧 Bước 4: Connection Pooling

### 4.1 Tạo File `src/config/database-pool.js`

```javascript
const { MongoClient } = require('mongodb');
require('dotenv').config();

const uri = process.env.MONGODB_URI;
const dbName = process.env.DB_NAME;

const client = new MongoClient(uri, {
  maxPoolSize: 50,
  minPoolSize: 10,
  maxIdleTimeMS: 45000,
  waitQueueTimeoutMS: 10000
});

// Monitor pool events
client.on('connectionPoolCreated', (event) => {
  console.log('📊 Pool created');
});

client.on('connectionPoolClosed', (event) => {
  console.log('📊 Pool closed');
});

client.on('connectionCreated', (event) => {
  console.log('📊 Connection created');
});

client.on('connectionClosed', (event) => {
  console.log('📊 Connection closed');
});

async function connectWithPool() {
  try {
    await client.connect();
    console.log('✅ Connected with pool');
    return client;
  } catch (error) {
    console.error('❌ Connection failed:', error.message);
    throw error;
  }
}

module.exports = { connectWithPool, client };
```

### 4.2 Tạo File `src/test-pool.js`

```javascript
const { connectWithPool, client } = require('./config/database-pool');

async function simulateQueries() {
  try {
    await connectWithPool();
    
    const db = client.db();
    
    // Simulate multiple concurrent queries
    console.log('🔄 Running 5 concurrent queries...');
    
    const promises = [];
    for (let i = 0; i < 5; i++) {
      promises.push(
        db.adminCommand({ ping: 1 })
          .then(() => console.log(`✅ Query ${i + 1} completed`))
      );
    }
    
    await Promise.all(promises);
    console.log('✅ All queries completed');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await client.close();
  }
}

simulateQueries();
```

### 4.3 Chạy Script

```bash
node src/test-pool.js
```

---

## 🔧 Bước 5: Environment-based Configuration

### 5.1 Tạo File `src/config/config.js`

```javascript
require('dotenv').config();

const config = {
  development: {
    uri: 'mongodb://localhost:27017',
    dbName: 'myapp_dev',
    poolSize: 10
  },
  production: {
    uri: process.env.MONGODB_URI,
    dbName: process.env.DB_NAME,
    poolSize: 50
  },
  test: {
    uri: 'mongodb://localhost:27017',
    dbName: 'myapp_test',
    poolSize: 5
  }
};

const env = process.env.NODE_ENV || 'development';
const currentConfig = config[env];

console.log(`📋 Using ${env} configuration`);

module.exports = currentConfig;
```

### 5.2 Tạo File `src/config/database-env.js`

```javascript
const { MongoClient } = require('mongodb');
const config = require('./config');

let cachedClient = null;

async function connectDB() {
  if (cachedClient) {
    return cachedClient;
  }

  try {
    const client = new MongoClient(config.uri, {
      maxPoolSize: config.poolSize
    });
    
    await client.connect();
    console.log(`✅ Connected to ${config.dbName}`);
    
    cachedClient = client;
    return client;
  } catch (error) {
    console.error('❌ Connection failed:', error.message);
    throw error;
  }
}

async function getDB() {
  const client = await connectDB();
  return client.db(config.dbName);
}

module.exports = { connectDB, getDB };
```

### 5.3 Chạy Script

```bash
# Development
NODE_ENV=development node src/test-connection.js

# Production
NODE_ENV=production node src/test-connection.js

# Test
NODE_ENV=test node src/test-connection.js
```

---

## ✅ Checklist Thực Hành

- [ ] Tạo project và install dependencies
- [ ] Tạo .env file
- [ ] Thực hành basic connection
- [ ] Thực hành error handling
- [ ] Thực hành connection pooling
- [ ] Thực hành environment-based config

---

## 💡 Key Takeaways

✅ Connection string format  
✅ MongoClient usage  
✅ Connection lifecycle  
✅ Error handling  
✅ Connection pooling  
✅ Environment configuration  

---

**Bạn đã thực hành thành công! Hãy tiếp tục với bài tập. 🚀**

