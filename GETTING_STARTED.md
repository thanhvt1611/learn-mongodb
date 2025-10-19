# 🚀 Hướng Dẫn Bắt Đầu - Setup & Cách Sử Dụng

Hướng dẫn chi tiết để setup môi trường và bắt đầu học MongoDB.

## 📋 Yêu Cầu Hệ Thống

### Tối Thiểu
- **OS:** Windows, macOS, hoặc Linux
- **RAM:** 4GB (8GB khuyến nghị)
- **Disk:** 10GB free space
- **Node.js:** v14+ (khuyến nghị v18+)
- **npm:** v6+

### Khuyến Nghị
- **RAM:** 8GB+
- **Disk:** 20GB+ SSD
- **Node.js:** v18 LTS
- **VS Code:** Latest version

---

## 🔧 Installation Guide

### 1. Cài Đặt Node.js

**Windows/macOS:**
1. Truy cập https://nodejs.org/
2. Download LTS version
3. Chạy installer và follow hướng dẫn
4. Verify installation:
```bash
node --version
npm --version
```

**Linux (Ubuntu/Debian):**
```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs
```

### 2. Cài Đặt MongoDB

#### Option A: Local Installation

**Windows:**
1. Download từ https://www.mongodb.com/try/download/community
2. Chạy installer
3. Chọn "Install MongoDB as a Service"
4. Verify:
```bash
mongod --version
```

**macOS (Homebrew):**
```bash
brew tap mongodb/brew
brew install mongodb-community
brew services start mongodb-community
```

**Linux (Ubuntu/Debian):**
```bash
curl -fsSL https://www.mongodb.org/static/pgp/server-6.0.asc | sudo apt-key add -
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/6.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-6.0.list
sudo apt-get update
sudo apt-get install -y mongodb-org
sudo systemctl start mongod
```

#### Option B: Docker

```bash
# Pull MongoDB image
docker pull mongo:latest

# Run MongoDB container
docker run -d -p 27017:27017 --name mongodb mongo:latest

# Verify
docker ps
```

#### Option C: MongoDB Atlas (Cloud)

1. Truy cập https://www.mongodb.com/cloud/atlas
2. Tạo account
3. Tạo cluster (free tier available)
4. Lấy connection string
5. Sử dụng connection string trong ứng dụng

### 3. Cài Đặt MongoDB Tools

```bash
# MongoDB Shell (mongosh)
npm install -g mongosh

# MongoDB Compass (GUI)
# Download từ https://www.mongodb.com/products/compass
```

### 4. Cài Đặt VS Code Extensions

Recommended extensions:
- **MongoDB for VS Code** - Official MongoDB extension
- **Thunder Client** - API testing
- **REST Client** - HTTP requests
- **Prettier** - Code formatter

---

## ✅ Verify Installation

### Test MongoDB Connection

```bash
# Sử dụng mongosh
mongosh

# Trong mongosh shell
> db.version()
> db.adminCommand('ping')
```

### Test Node.js

```bash
# Tạo file test.js
echo "console.log('Node.js works!')" > test.js

# Chạy
node test.js
```

---

## 📁 Project Setup

### 1. Clone Repository

```bash
git clone https://github.com/yourusername/learn-mongodb.git
cd learn-mongodb
```

### 2. Initialize Node Project

```bash
npm init -y
npm install mongodb dotenv
```

### 3. Create .env File

```bash
# .env
MONGODB_URI=mongodb://localhost:27017
DB_NAME=learn_mongodb
NODE_ENV=development
```

### 4. Create Connection File

```javascript
// db.js
const { MongoClient } = require('mongodb');
require('dotenv').config();

const uri = process.env.MONGODB_URI;
const client = new MongoClient(uri);

async function connect() {
  try {
    await client.connect();
    console.log('Connected to MongoDB');
    return client.db(process.env.DB_NAME);
  } catch (error) {
    console.error('Connection failed:', error);
    process.exit(1);
  }
}

module.exports = { connect, client };
```

---

## 📖 Cách Sử Dụng Tài Liệu

### Quy Trình Học Tập

**Mỗi module có 3 file:**

1. **01-theory.md** (30-60 phút)
   - Đọc kỹ các khái niệm
   - Chạy thử các ví dụ code
   - Ghi chú những điểm quan trọng

2. **02-practice.md** (1-2 giờ)
   - Làm theo từng bước hướng dẫn
   - Tự tay code, không copy-paste
   - Thử thay đổi code để hiểu sâu hơn

3. **03-exercises.md** (2-3 giờ)
   - Đọc yêu cầu kỹ
   - Tự làm trước khi xem gợi ý
   - So sánh với solution được cung cấp

### Bắt Đầu Học

```bash
# Bước 1: Đọc README
cat README.md

# Bước 2: Xem ROADMAP
cat ROADMAP.md

# Bước 3: Bắt đầu Prerequisites
cd prerequisites/database-fundamentals
cat 01-theory.md

# Bước 4: Thực hành
cat 02-practice.md

# Bước 5: Làm bài tập
cat 03-exercises.md
```

---

## 🎯 Learning Tips

### 1. Tạo Workspace
```bash
# Tạo thư mục cho mỗi module
mkdir -p workspace/level-1/module-1.1
cd workspace/level-1/module-1.1
```

### 2. Ghi Chú
- Ghi chú những khái niệm quan trọng
- Lưu lại những ví dụ hữu ích
- Tạo personal cheatsheet

### 3. Thực Hành Thường Xuyên
- Code mỗi ngày
- Không skip bài tập
- Thử các biến thể của code

### 4. Tham Khảo Tài Liệu
- Sử dụng cheatsheets trong `resources/`
- Xem troubleshooting guide khi gặp lỗi
- Tham khảo official MongoDB docs

---

## 🐛 Troubleshooting

### MongoDB Connection Failed

```bash
# Check if MongoDB is running
# Windows
Get-Service MongoDB

# macOS
brew services list

# Linux
sudo systemctl status mongod

# Start MongoDB if not running
# macOS
brew services start mongodb-community

# Linux
sudo systemctl start mongod
```

### Port Already in Use

```bash
# Change MongoDB port
mongod --port 27018

# Or kill process using port 27017
# Windows
netstat -ano | findstr :27017
taskkill /PID <PID> /F

# macOS/Linux
lsof -i :27017
kill -9 <PID>
```

### Authentication Failed

```bash
# Check if auth is enabled
# If yes, provide credentials
mongosh -u username -p password

# Or use connection string
mongosh "mongodb://username:password@localhost:27017"
```

---

## 📚 Useful Commands

### MongoDB Shell Commands

```bash
# Connect to MongoDB
mongosh

# Show databases
show dbs

# Use database
use learn_mongodb

# Show collections
show collections

# Insert document
db.users.insertOne({ name: "John", email: "john@example.com" })

# Find documents
db.users.find()

# Update document
db.users.updateOne({ _id: ObjectId("...") }, { $set: { name: "Jane" } })

# Delete document
db.users.deleteOne({ _id: ObjectId("...") })

# Exit
exit
```

### Node.js MongoDB Commands

```javascript
// Connect
const { connect } = require('./db');
const db = await connect();

// Insert
await db.collection('users').insertOne({ name: "John" });

// Find
const users = await db.collection('users').find({}).toArray();

// Update
await db.collection('users').updateOne({ _id: id }, { $set: { name: "Jane" } });

// Delete
await db.collection('users').deleteOne({ _id: id });
```

---

## 🔗 Useful Links

- [MongoDB Official Docs](https://docs.mongodb.com/)
- [MongoDB University](https://university.mongodb.com/)
- [MongoDB Community](https://www.mongodb.com/community/)
- [Node.js MongoDB Driver](https://www.npmjs.com/package/mongodb)
- [MongoDB Compass](https://www.mongodb.com/products/compass)

---

## ✨ Next Steps

1. ✅ Setup MongoDB
2. ✅ Setup Node.js
3. ✅ Test connection
4. ✅ Read README.md
5. ✅ Start Prerequisites
6. ✅ Begin Level 1

---

**Bạn đã sẵn sàng! Hãy bắt đầu học MongoDB ngay bây giờ! 🚀**

