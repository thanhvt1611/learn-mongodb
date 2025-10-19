# 📝 Setup Environment - Bài Tập

Bài tập tự luyện để kiểm tra setup MongoDB.

---

## 📌 Bài Tập 1: Verify Installation

### Yêu Cầu
Xác minh rằng MongoDB đã được cài đặt và chạy đúng.

### Bước Thực Hiện

**1. Check MongoDB Version**
```bash
mongod --version
```

**Expected Output:**
```
db version v6.0.0
Build Info: {
  "version": "6.0.0",
  ...
}
```

**2. Start MongoDB**
```bash
# Local
mongod

# Docker
docker run -d -p 27017:27017 --name mongodb mongo:latest

# Atlas
# Already running in cloud
```

**3. Connect to MongoDB**
```bash
mongosh
```

**4. Check Connection**
```javascript
> db.version()
6.0.0

> db.adminCommand('ping')
{ ok: 1 }
```

### Gợi Ý Giải Quyết

```bash
# If mongod --version fails
# → MongoDB not installed, reinstall

# If connection refused
# → MongoDB not running, start it

# If authentication failed
# → Wrong credentials, check username/password

# If port already in use
# → Use different port: mongod --port 27018
```

---

## 📌 Bài Tập 2: Create Database & Collection

### Yêu Cầu
Tạo database và collection, thêm dữ liệu.

### Bước Thực Hiện

**1. Connect to MongoDB**
```bash
mongosh
```

**2. Create Database**
```javascript
> use test_db
switched to db test_db
```

**3. Create Collection**
```javascript
> db.createCollection('users')
{ ok: 1 }
```

**4. Insert Document**
```javascript
> db.users.insertOne({
  name: 'John',
  email: 'john@example.com',
  age: 30
})
```

**5. Find Document**
```javascript
> db.users.find()
[
  {
    _id: ObjectId(...),
    name: 'John',
    email: 'john@example.com',
    age: 30
  }
]
```

**6. Show Databases**
```javascript
> show dbs
test_db  0.000GB
```

### Gợi Ý Giải Quyết

```javascript
// If collection not created
// → Use insertOne, it auto-creates collection

// If document not found
// → Check database name: use test_db

// If ObjectId not showing
// → It's normal, MongoDB auto-generates it
```

---

## 📌 Bài Tập 3: Node.js Connection

### Yêu Cầu
Viết Node.js script để kết nối MongoDB.

### Bước Thực Hiện

**1. Create Project**
```bash
mkdir mongodb-test
cd mongodb-test
npm init -y
npm install mongodb
```

**2. Create .env File**
```
MONGODB_URI=mongodb://localhost:27017
DB_NAME=test_db
```

**3. Create connect.js**
```javascript
const { MongoClient } = require('mongodb');
require('dotenv').config();

const uri = process.env.MONGODB_URI;
const client = new MongoClient(uri);

async function main() {
  try {
    await client.connect();
    console.log('✅ Connected to MongoDB');
    
    const db = client.db(process.env.DB_NAME);
    const result = await db.adminCommand({ ping: 1 });
    console.log('✅ Ping successful:', result);
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await client.close();
  }
}

main();
```

**4. Run Script**
```bash
node connect.js
```

**Expected Output:**
```
✅ Connected to MongoDB
✅ Ping successful: { ok: 1 }
```

### Gợi Ý Giải Quyết

```javascript
// If connection refused
// → Check MongoDB is running
// → Check URI is correct

// If module not found
// → npm install mongodb

// If .env not loaded
// → npm install dotenv
```

---

## 📌 Bài Tập 4: Docker Setup

### Yêu Cầu
Setup MongoDB using Docker.

### Bước Thực Hiện

**1. Pull Image**
```bash
docker pull mongo:latest
```

**2. Run Container**
```bash
docker run -d \
  --name mongodb \
  -p 27017:27017 \
  -e MONGO_INITDB_ROOT_USERNAME=admin \
  -e MONGO_INITDB_ROOT_PASSWORD=password \
  mongo:latest
```

**3. Verify Container**
```bash
docker ps
```

**Expected Output:**
```
CONTAINER ID   IMAGE          STATUS
abc123...      mongo:latest   Up 2 minutes
```

**4. Connect**
```bash
docker exec -it mongodb mongosh -u admin -p password
```

**5. Test**
```javascript
> db.version()
6.0.0
```

**6. Stop Container**
```bash
docker stop mongodb
```

### Gợi Ý Giải Quyết

```bash
# If docker command not found
# → Install Docker Desktop

# If port already in use
# → docker run -p 27018:27017 (use different port)

# If authentication failed
# → Check username/password in docker run command

# If container not running
# → docker logs mongodb (check logs)
```

---

## 📌 Bài Tập 5: Atlas Setup

### Yêu Cầu
Setup MongoDB Atlas account và connect.

### Bước Thực Hiện

**1. Create Account**
- Go to https://www.mongodb.com/cloud/atlas
- Sign up

**2. Create Cluster**
- Click "Build a Database"
- Choose Free tier
- Select region
- Click "Create"

**3. Create User**
- Go to "Database Access"
- Add user with username/password

**4. Whitelist IP**
- Go to "Network Access"
- Add your IP

**5. Get Connection String**
- Click "Connect"
- Copy connection string

**6. Connect**
```bash
mongosh "mongodb+srv://username:password@cluster.mongodb.net/database"
```

**7. Test**
```javascript
> db.version()
6.0.0
```

### Gợi Ý Giải Quyết

```bash
# If connection timeout
# → Check IP whitelist in Network Access

# If authentication failed
# → Check username/password

# If cluster not ready
# → Wait 5-10 minutes for cluster to initialize

# If connection string not working
# → Copy again from Atlas console
```

---

## 📌 Bài Tập 6: Troubleshooting

### Yêu Cầu
Giải quyết các vấn đề thường gặp.

### Scenarios

**Scenario 1: Port Already in Use**
```bash
# Find process
lsof -i :27017

# Kill process
kill -9 <PID>

# Or use different port
mongod --port 27018
```

**Scenario 2: Connection Refused**
```bash
# Check if running
ps aux | grep mongod

# Start MongoDB
mongod

# Or check Docker
docker ps
```

**Scenario 3: Authentication Failed**
```bash
# Check credentials
# For local: no auth by default
# For Docker: check env variables
# For Atlas: check username/password
```

**Scenario 4: Database Not Found**
```bash
# Show databases
show dbs

# Create database
use new_db
db.createCollection('test')
```

---

## ✅ Checklist

- [ ] Verify MongoDB installation
- [ ] Create database and collection
- [ ] Write Node.js connection script
- [ ] Setup Docker (optional)
- [ ] Setup Atlas (optional)
- [ ] Troubleshoot issues

---

## 💡 Key Takeaways

✅ MongoDB installed and running  
✅ Can connect from mongosh  
✅ Can connect from Node.js  
✅ Know how to troubleshoot  
✅ Ready for next level  

---

**Bạn đã hoàn thành Prerequisites! Hãy tiếp tục với Level 1. 🚀**

