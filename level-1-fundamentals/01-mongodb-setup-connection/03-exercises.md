# 📝 MongoDB Setup & Connection - Bài Tập

Bài tập tự luyện để kiểm tra hiểu biết về MongoDB connections.

---

## 📌 Bài Tập 1: Connection String Parsing

### Yêu Cầu
Phân tích các connection strings và xác định components.

### Bài Tập

```javascript
// Parse these connection strings and identify components:

// 1. mongodb://localhost:27017
// Expected: host=localhost, port=27017, auth=none

// 2. mongodb://admin:password@localhost:27017/myapp
// Expected: host=localhost, port=27017, user=admin, db=myapp

// 3. mongodb+srv://user:pass@cluster.mongodb.net/database?retryWrites=true
// Expected: srv=true, user=user, cluster=cluster, db=database

// 4. mongodb://localhost:27017,localhost:27018/myapp?replicaSet=rs0
// Expected: multiple hosts, replicaSet option

// 5. mongodb://user:pass@host1:27017,host2:27017/db?w=majority
// Expected: multiple hosts, write concern option
```

### Gợi Ý Giải Quyết

```javascript
// 1. mongodb://localhost:27017
// host: localhost
// port: 27017
// auth: none
// database: default

// 2. mongodb://admin:password@localhost:27017/myapp
// username: admin
// password: password
// host: localhost
// port: 27017
// database: myapp

// 3. mongodb+srv://user:pass@cluster.mongodb.net/database?retryWrites=true
// srv: true (Atlas)
// username: user
// password: pass
// cluster: cluster
// database: database
// options: retryWrites=true

// 4. mongodb://localhost:27017,localhost:27018/myapp?replicaSet=rs0
// hosts: [localhost:27017, localhost:27018]
// database: myapp
// options: replicaSet=rs0

// 5. mongodb://user:pass@host1:27017,host2:27017/db?w=majority
// username: user
// password: pass
// hosts: [host1:27017, host2:27017]
// database: db
// options: w=majority
```

---

## 📌 Bài Tập 2: Basic Connection

### Yêu Cầu
Viết code để kết nối MongoDB và test connection.

### Bài Tập

```javascript
const { MongoClient } = require('mongodb');

// 1. Create MongoClient with local URI
// 2. Connect to MongoDB
// 3. Run ping command
// 4. Close connection
// 5. Log success/error messages

// Expected output:
// ✅ Connected to MongoDB
// ✅ Ping successful: { ok: 1 }
// ✅ Connection closed
```

### Gợi Ý Giải Quyết

```javascript
const { MongoClient } = require('mongodb');

async function testConnection() {
  const uri = 'mongodb://localhost:27017';
  const client = new MongoClient(uri);
  
  try {
    await client.connect();
    console.log('✅ Connected to MongoDB');
    
    const db = client.db();
    const result = await db.adminCommand({ ping: 1 });
    console.log('✅ Ping successful:', result);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await client.close();
    console.log('✅ Connection closed');
  }
}

testConnection();
```

---

## 📌 Bài Tập 3: Error Handling

### Yêu Cầu
Xử lý các lỗi kết nối phổ biến.

### Bài Tập

```javascript
// Handle these error scenarios:

// 1. Connection Refused
// → MongoDB not running
// → Expected: Catch error and log message

// 2. Authentication Failed
// → Wrong username/password
// → Expected: Catch error and log message

// 3. Network Timeout
// → Server unreachable
// → Expected: Catch error and log message

// 4. Invalid Connection String
// → Malformed URI
// → Expected: Catch error and log message
```

### Gợi Ý Giải Quyết

```javascript
async function connectWithErrorHandling(uri) {
  const client = new MongoClient(uri);
  
  try {
    await client.connect();
    console.log('✅ Connected');
    return client;
  } catch (error) {
    if (error.code === 'ECONNREFUSED') {
      console.error('❌ Connection refused - MongoDB not running');
    } else if (error.name === 'MongoAuthenticationError') {
      console.error('❌ Authentication failed - wrong credentials');
    } else if (error.name === 'MongoNetworkError') {
      console.error('❌ Network error - server unreachable');
    } else if (error.name === 'MongoParseError') {
      console.error('❌ Invalid connection string');
    } else {
      console.error('❌ Unknown error:', error.message);
    }
    throw error;
  }
}
```

---

## 📌 Bài Tập 4: Connection Retry

### Yêu Cầu
Viết function để retry connection khi gagal.

### Bài Tập

```javascript
// Write connectWithRetry function that:
// 1. Tries to connect
// 2. If fails, retry up to 3 times
// 3. Wait 1 second between retries
// 4. Log each attempt
// 5. Throw error if all retries fail

// Expected output:
// 🔄 Connection attempt 1/3...
// ❌ Attempt 1 failed: Connection refused
// ⏳ Retrying in 1000ms...
// 🔄 Connection attempt 2/3...
// ✅ Connected
```

### Gợi Ý Giải Quyết

```javascript
async function connectWithRetry(uri, maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      console.log(`🔄 Connection attempt ${i + 1}/${maxRetries}...`);
      
      const client = new MongoClient(uri, {
        serverSelectionTimeoutMS: 5000
      });
      
      await client.connect();
      console.log('✅ Connected');
      return client;
      
    } catch (error) {
      console.error(`❌ Attempt ${i + 1} failed:`, error.message);
      
      if (i === maxRetries - 1) {
        throw error;
      }
      
      const delay = 1000 * (i + 1);
      console.log(`⏳ Retrying in ${delay}ms...`);
      await new Promise(r => setTimeout(r, delay));
    }
  }
}
```

---

## 📌 Bài Tập 5: Connection Pooling

### Yêu Cầu
Tạo connection pool và monitor events.

### Bài Tập

```javascript
// Create MongoClient with pool configuration:
// 1. maxPoolSize: 50
// 2. minPoolSize: 10
// 3. Monitor pool events (created, closed, etc.)
// 4. Run 5 concurrent queries
// 5. Log pool events

// Expected output:
// 📊 Pool created
// 📊 Connection created (multiple times)
// ✅ Query 1 completed
// ✅ Query 2 completed
// ...
// 📊 Pool closed
```

### Gợi Ý Giải Quyết

```javascript
const client = new MongoClient(uri, {
  maxPoolSize: 50,
  minPoolSize: 10
});

client.on('connectionPoolCreated', () => {
  console.log('📊 Pool created');
});

client.on('connectionCreated', () => {
  console.log('📊 Connection created');
});

client.on('connectionPoolClosed', () => {
  console.log('📊 Pool closed');
});

async function runConcurrentQueries() {
  try {
    await client.connect();
    
    const db = client.db();
    const promises = [];
    
    for (let i = 0; i < 5; i++) {
      promises.push(
        db.adminCommand({ ping: 1 })
          .then(() => console.log(`✅ Query ${i + 1} completed`))
      );
    }
    
    await Promise.all(promises);
    
  } finally {
    await client.close();
  }
}

runConcurrentQueries();
```

---

## 📌 Bài Tập 6: Coding Challenge

### Yêu Cầu
Viết database connection manager class.

### Challenge

```javascript
// Create DatabaseManager class with:
// 1. Constructor(uri, dbName, options)
// 2. connect() method
// 3. disconnect() method
// 4. getDB() method
// 5. getCollection(name) method
// 6. Error handling
// 7. Connection pooling

// Usage:
// const db = new DatabaseManager(uri, 'myapp');
// await db.connect();
// const users = await db.getCollection('users').findOne({});
// await db.disconnect();
```

### Gợi Ý Giải Quyết

```javascript
class DatabaseManager {
  constructor(uri, dbName, options = {}) {
    this.uri = uri;
    this.dbName = dbName;
    this.options = {
      maxPoolSize: 50,
      minPoolSize: 10,
      ...options
    };
    this.client = null;
    this.db = null;
  }

  async connect() {
    try {
      this.client = new MongoClient(this.uri, this.options);
      await this.client.connect();
      this.db = this.client.db(this.dbName);
      console.log('✅ Connected');
      return this;
    } catch (error) {
      console.error('❌ Connection failed:', error.message);
      throw error;
    }
  }

  async disconnect() {
    if (this.client) {
      await this.client.close();
      console.log('✅ Disconnected');
    }
  }

  getDB() {
    if (!this.db) throw new Error('Not connected');
    return this.db;
  }

  getCollection(name) {
    return this.getDB().collection(name);
  }
}

// Usage
const db = new DatabaseManager('mongodb://localhost:27017', 'myapp');
await db.connect();
const users = db.getCollection('users');
await db.disconnect();
```

---

## ✅ Checklist Bài Tập

- [ ] Hoàn thành Bài Tập 1: Connection String Parsing
- [ ] Hoàn thành Bài Tập 2: Basic Connection
- [ ] Hoàn thành Bài Tập 3: Error Handling
- [ ] Hoàn thành Bài Tập 4: Connection Retry
- [ ] Hoàn thành Bài Tập 5: Connection Pooling
- [ ] Hoàn thành Bài Tập 6: Coding Challenge

---

## 💡 Key Takeaways

✅ Connection string format  
✅ MongoClient usage  
✅ Error handling  
✅ Connection retry logic  
✅ Connection pooling  
✅ Database manager pattern  

---

**Bạn đã hoàn thành bài tập! Hãy tiếp tục với Module 2. 🚀**

