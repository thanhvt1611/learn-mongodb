# 🛠️ Database Fundamentals - Thực Hành

Thực hành so sánh SQL và NoSQL databases, hiểu ACID và CAP theorem.

## 🎯 Mục Tiêu

- Cài đặt và sử dụng SQL database (SQLite)
- Cài đặt và sử dụng NoSQL database (MongoDB)
- So sánh cách hoạt động của SQL vs NoSQL
- Hiểu ACID properties qua ví dụ thực tế

---

## 📋 Yêu Cầu

- Node.js v14+
- npm
- SQLite3 (hoặc sử dụng npm package)
- MongoDB (hoặc MongoDB Atlas)

---

## 🔧 Bước 1: Setup SQLite (SQL Database)

### 1.1 Cài Đặt SQLite Package

```bash
npm install sqlite3
```

### 1.2 Tạo File `sql-example.js`

```javascript
const sqlite3 = require('sqlite3').verbose();

// Tạo database
const db = new sqlite3.Database(':memory:');

// Tạo table
db.serialize(() => {
  // Tạo Users table
  db.run(`
    CREATE TABLE users (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      age INTEGER
    )
  `);

  // Tạo Accounts table
  db.run(`
    CREATE TABLE accounts (
      id INTEGER PRIMARY KEY,
      user_id INTEGER NOT NULL,
      balance REAL NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id)
    )
  `);

  console.log('✅ Tables created');
});

// Đóng database
db.close();
```

### 1.3 Chạy Script

```bash
node sql-example.js
```

**Output:**
```
✅ Tables created
```

---

## 🔧 Bước 2: CRUD Operations với SQLite

### 2.1 Tạo File `sql-crud.js`

```javascript
const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database(':memory:');

db.serialize(() => {
  // Tạo table
  db.run(`
    CREATE TABLE users (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL
    )
  `);

  // CREATE - Thêm dữ liệu
  console.log('--- CREATE ---');
  db.run(
    `INSERT INTO users (name, email) VALUES (?, ?)`,
    ['John', 'john@example.com'],
    function(err) {
      if (err) console.error(err);
      console.log(`✅ Inserted user with ID: ${this.lastID}`);
    }
  );

  db.run(
    `INSERT INTO users (name, email) VALUES (?, ?)`,
    ['Jane', 'jane@example.com']
  );

  // READ - Lấy dữ liệu
  console.log('\n--- READ ---');
  db.all(`SELECT * FROM users`, (err, rows) => {
    if (err) console.error(err);
    console.log('All users:', rows);
  });

  // UPDATE - Cập nhật dữ liệu
  console.log('\n--- UPDATE ---');
  db.run(
    `UPDATE users SET name = ? WHERE email = ?`,
    ['John Doe', 'john@example.com'],
    function(err) {
      if (err) console.error(err);
      console.log(`✅ Updated ${this.changes} row(s)`);
    }
  );

  // DELETE - Xóa dữ liệu
  console.log('\n--- DELETE ---');
  db.run(
    `DELETE FROM users WHERE email = ?`,
    ['jane@example.com'],
    function(err) {
      if (err) console.error(err);
      console.log(`✅ Deleted ${this.changes} row(s)`);
    }
  );

  // Hiển thị dữ liệu cuối cùng
  setTimeout(() => {
    db.all(`SELECT * FROM users`, (err, rows) => {
      console.log('\nFinal users:', rows);
      db.close();
    });
  }, 100);
});
```

### 2.2 Chạy Script

```bash
node sql-crud.js
```

**Output:**
```
--- CREATE ---
✅ Inserted user with ID: 1

--- READ ---
All users: [
  { id: 1, name: 'John', email: 'john@example.com' },
  { id: 2, name: 'Jane', email: 'jane@example.com' }
]

--- UPDATE ---
✅ Updated 1 row(s)

--- DELETE ---
✅ Deleted 1 row(s)

Final users: [
  { id: 1, name: 'John Doe', email: 'john@example.com' }
]
```

---

## 🔧 Bước 3: Setup MongoDB (NoSQL Database)

### 3.1 Cài Đặt MongoDB Package

```bash
npm install mongodb
```

### 3.2 Tạo File `mongodb-example.js`

```javascript
const { MongoClient } = require('mongodb');

const uri = 'mongodb://localhost:27017';
const client = new MongoClient(uri);

async function main() {
  try {
    await client.connect();
    console.log('✅ Connected to MongoDB');

    const db = client.db('test_db');
    
    // Tạo collections
    await db.createCollection('users');
    await db.createCollection('accounts');
    
    console.log('✅ Collections created');
  } finally {
    await client.close();
  }
}

main().catch(console.error);
```

### 3.3 Chạy Script

```bash
node mongodb-example.js
```

**Output:**
```
✅ Connected to MongoDB
✅ Collections created
```

---

## 🔧 Bước 4: CRUD Operations với MongoDB

### 4.1 Tạo File `mongodb-crud.js`

```javascript
const { MongoClient } = require('mongodb');

const uri = 'mongodb://localhost:27017';
const client = new MongoClient(uri);

async function main() {
  try {
    await client.connect();
    const db = client.db('test_db');
    const users = db.collection('users');

    // CREATE - Thêm dữ liệu
    console.log('--- CREATE ---');
    const insertResult = await users.insertMany([
      { name: 'John', email: 'john@example.com', age: 30 },
      { name: 'Jane', email: 'jane@example.com', age: 25 }
    ]);
    console.log(`✅ Inserted ${insertResult.insertedCount} documents`);

    // READ - Lấy dữ liệu
    console.log('\n--- READ ---');
    const allUsers = await users.find({}).toArray();
    console.log('All users:', allUsers);

    // UPDATE - Cập nhật dữ liệu
    console.log('\n--- UPDATE ---');
    const updateResult = await users.updateOne(
      { email: 'john@example.com' },
      { $set: { name: 'John Doe', age: 31 } }
    );
    console.log(`✅ Updated ${updateResult.modifiedCount} document(s)`);

    // DELETE - Xóa dữ liệu
    console.log('\n--- DELETE ---');
    const deleteResult = await users.deleteOne({ email: 'jane@example.com' });
    console.log(`✅ Deleted ${deleteResult.deletedCount} document(s)`);

    // Hiển thị dữ liệu cuối cùng
    console.log('\nFinal users:');
    const finalUsers = await users.find({}).toArray();
    console.log(finalUsers);

  } finally {
    await client.close();
  }
}

main().catch(console.error);
```

### 4.2 Chạy Script

```bash
node mongodb-crud.js
```

**Output:**
```
--- CREATE ---
✅ Inserted 2 documents

--- READ ---
All users: [
  { _id: ObjectId(...), name: 'John', email: 'john@example.com', age: 30 },
  { _id: ObjectId(...), name: 'Jane', email: 'jane@example.com', age: 25 }
]

--- UPDATE ---
✅ Updated 1 document(s)

--- DELETE ---
✅ Deleted 1 document(s)

Final users:
[
  { _id: ObjectId(...), name: 'John Doe', email: 'john@example.com', age: 31 }
]
```

---

## 🔧 Bước 5: So Sánh SQL vs NoSQL

### 5.1 Tạo File `comparison.js`

```javascript
console.log('=== SQL vs NoSQL Comparison ===\n');

// SQL Schema
console.log('SQL Schema (Fixed):');
console.log(`
CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  age INTEGER
);
`);

// NoSQL Document
console.log('NoSQL Document (Flexible):');
console.log(`
{
  _id: ObjectId(...),
  name: "John",
  email: "john@example.com",
  age: 30,
  address: {
    street: "123 Main St",
    city: "NYC"
  },
  hobbies: ["reading", "coding"]
}
`);

// Comparison Table
console.log('\n=== Comparison Table ===\n');
console.log('Aspect          | SQL              | NoSQL');
console.log('----------------|------------------|------------------');
console.log('Schema          | Fixed            | Flexible');
console.log('Scalability     | Vertical         | Horizontal');
console.log('Transactions    | ACID             | BASE/ACID');
console.log('Data Structure  | Relational       | Document/Key-Value');
console.log('Query Language  | SQL              | Varies');
console.log('Consistency     | Strong           | Eventual');
console.log('Use Case        | Structured Data  | Unstructured Data');
```

### 5.2 Chạy Script

```bash
node comparison.js
```

---

## 🎯 Bước 6: ACID Properties Demo

### 6.1 Tạo File `acid-demo.js`

```javascript
const { MongoClient } = require('mongodb');

const uri = 'mongodb://localhost:27017';
const client = new MongoClient(uri);

async function demonstrateACID() {
  try {
    await client.connect();
    const db = client.db('test_db');
    const accounts = db.collection('accounts');

    // Setup: Tạo 2 accounts
    await accounts.deleteMany({});
    await accounts.insertMany([
      { _id: 1, name: 'Account A', balance: 1000 },
      { _id: 2, name: 'Account B', balance: 500 }
    ]);

    console.log('=== ACID Properties Demo ===\n');

    // Atomicity: Transfer $100 từ A sang B
    console.log('--- Atomicity Demo ---');
    console.log('Before transfer:');
    let docs = await accounts.find({}).toArray();
    console.log(docs);

    const session = client.startSession();
    try {
      await session.withTransaction(async () => {
        await accounts.updateOne(
          { _id: 1 },
          { $inc: { balance: -100 } },
          { session }
        );
        await accounts.updateOne(
          { _id: 2 },
          { $inc: { balance: 100 } },
          { session }
        );
      });
      console.log('\n✅ Transfer successful (Atomic)');
    } catch (error) {
      console.log('\n❌ Transfer failed (Rolled back)');
    } finally {
      await session.endSession();
    }

    console.log('\nAfter transfer:');
    docs = await accounts.find({}).toArray();
    console.log(docs);

    // Consistency: Total balance unchanged
    const total = docs.reduce((sum, doc) => sum + doc.balance, 0);
    console.log(`\n✅ Total balance: $${total} (Consistent)`);

  } finally {
    await client.close();
  }
}

demonstrateACID().catch(console.error);
```

### 6.2 Chạy Script

```bash
node acid-demo.js
```

---

## ✅ Checklist Thực Hành

- [ ] Cài đặt SQLite và tạo database
- [ ] Thực hiện CRUD operations với SQLite
- [ ] Cài đặt MongoDB và kết nối
- [ ] Thực hiện CRUD operations với MongoDB
- [ ] So sánh SQL vs NoSQL
- [ ] Hiểu ACID properties qua demo

---

## 💡 Key Takeaways

✅ SQL: Schema cố định, ACID transactions, tốt cho dữ liệu có cấu trúc  
✅ NoSQL: Schema linh hoạt, horizontal scalability, tốt cho dữ liệu unstructured  
✅ ACID: Đảm bảo tính toàn vẹn của dữ liệu  
✅ Chọn database phù hợp với use case  

---

**Bạn đã thực hành thành công! Hãy tiếp tục với bài tập. 🚀**

