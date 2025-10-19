# 📝 Database Fundamentals - Bài Tập

Bài tập tự luyện để kiểm tra hiểu biết về databases, SQL vs NoSQL, ACID, và CAP theorem.

---

## 📌 Bài Tập 1: Phân Loại Database

### Yêu Cầu
Cho các use cases dưới đây, hãy quyết định sử dụng **SQL** hay **NoSQL** và giải thích lý do.

### Use Cases

**1. Banking System**
- Lưu trữ thông tin tài khoản, giao dịch
- Cần ACID transactions
- Dữ liệu có cấu trúc rõ ràng

**2. Social Media Platform**
- Lưu trữ posts, comments, likes
- Dữ liệu thay đổi thường xuyên
- Cần scale cho millions of users

**3. E-commerce Inventory**
- Lưu trữ sản phẩm, categories, stock
- Cần join dữ liệu từ nhiều tables
- Dữ liệu có cấu trúc

**4. IoT Sensor Data**
- Lưu trữ dữ liệu từ millions of sensors
- Dữ liệu unstructured, thay đổi thường xuyên
- Cần high throughput

**5. CRM System**
- Lưu trữ customers, orders, interactions
- Cần complex queries
- Dữ liệu có cấu trúc

### Gợi Ý Giải Quyết

```
1. Banking System → SQL
   Lý do: ACID transactions, structured data, consistency critical

2. Social Media Platform → NoSQL
   Lý do: Flexible schema, horizontal scalability, high throughput

3. E-commerce Inventory → SQL
   Lý do: Structured data, complex joins, consistency important

4. IoT Sensor Data → NoSQL
   Lý do: Unstructured data, high volume, flexible schema

5. CRM System → SQL
   Lý do: Structured data, complex queries, relationships important
```

---

## 📌 Bài Tập 2: ACID Properties

### Yêu Cầu
Cho các scenarios dưới đây, hãy xác định ACID property nào được vi phạm.

### Scenarios

**Scenario 1: Atomicity Violation**
```
Transfer $100 từ Account A sang Account B:
1. Debit $100 từ Account A ✅
2. Credit $100 vào Account B ❌ (Server crash)

Kết quả: Account A mất $100, Account B không nhận được
```

**Scenario 2: Consistency Violation**
```
Constraint: Total money = $1000

Before: Account A = $500, Account B = $500 (Total = $1000)
Transfer: $100 từ A sang B
After: Account A = $400, Account B = $600 (Total = $1000) ✅

Nhưng nếu:
After: Account A = $400, Account B = $500 (Total = $900) ❌
```

**Scenario 3: Isolation Violation**
```
Transaction 1: Transfer $100 từ A sang B
Transaction 2: Transfer $50 từ B sang C

Nếu Transaction 2 đọc dữ liệu của Transaction 1 trước khi commit:
- Dirty read: Đọc dữ liệu chưa commit
- Non-repeatable read: Dữ liệu thay đổi giữa 2 lần đọc
```

**Scenario 4: Durability Violation**
```
Transaction commit ✅
Dữ liệu được ghi vào memory
Server crash ❌
Dữ liệu bị mất (không được ghi vào disk)
```

### Gợi Ý Giải Quyết

```
Scenario 1: Atomicity Violation
- Lý do: Transaction không hoàn toàn thành công
- Giải pháp: Rollback bước 1 nếu bước 2 thất bại

Scenario 2: Consistency Violation
- Lý do: Constraint bị vi phạm
- Giải pháp: Validate constraints trước khi commit

Scenario 3: Isolation Violation
- Lý do: Transactions không độc lập
- Giải pháp: Sử dụng isolation levels (Serializable)

Scenario 4: Durability Violation
- Lý do: Dữ liệu không được persist
- Giải pháp: Ghi dữ liệu vào disk trước khi commit
```

---

## 📌 Bài Tập 3: CAP Theorem

### Yêu Cầu
Cho các distributed systems dưới đây, hãy xác định chúng chọn CAP properties nào.

### Systems

**System 1: Traditional SQL Database (PostgreSQL)**
- Tất cả nodes thấy cùng dữ liệu
- Nếu có network partition, system không available
- Chọn: **CP** (Consistency + Partition Tolerance)

**System 2: Cassandra**
- Nodes có thể có dữ liệu khác nhau tạm thời
- System luôn available
- Chọn: **AP** (Availability + Partition Tolerance)

**System 3: MongoDB (Replica Set)**
- Đảm bảo consistency
- Chịu được network partition
- Chọn: **CP** (Consistency + Partition Tolerance)

### Gợi Ý Giải Quyết

```
PostgreSQL → CP
- Consistency: Tất cả nodes thấy cùng dữ liệu
- Partition Tolerance: Chịu network partition
- Sacrifice: Availability (có thể không available tạm thời)

Cassandra → AP
- Availability: Luôn sẵn sàng phục vụ
- Partition Tolerance: Chịu network partition
- Sacrifice: Consistency (eventual consistency)

MongoDB → CP
- Consistency: Đảm bảo dữ liệu nhất quán
- Partition Tolerance: Chịu network partition
- Sacrifice: Availability (có thể không available)
```

---

## 📌 Bài Tập 4: Schema Design

### Yêu Cầu
Thiết kế schema cho một Blog System với SQL và NoSQL.

### Requirements
- Lưu trữ Users, Posts, Comments
- Mỗi user có nhiều posts
- Mỗi post có nhiều comments
- Mỗi comment thuộc về một user

### SQL Schema

```sql
CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  created_at TIMESTAMP
);

CREATE TABLE posts (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  content TEXT,
  created_at TIMESTAMP,
  FOREIGN KEY(user_id) REFERENCES users(id)
);

CREATE TABLE comments (
  id INTEGER PRIMARY KEY,
  post_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP,
  FOREIGN KEY(post_id) REFERENCES posts(id),
  FOREIGN KEY(user_id) REFERENCES users(id)
);
```

### NoSQL Document

```javascript
// Users Collection
{
  _id: ObjectId,
  name: "John",
  email: "john@example.com",
  created_at: ISODate
}

// Posts Collection
{
  _id: ObjectId,
  user_id: ObjectId,
  title: "My First Post",
  content: "...",
  created_at: ISODate,
  comments: [
    {
      _id: ObjectId,
      user_id: ObjectId,
      content: "Great post!",
      created_at: ISODate
    }
  ]
}
```

### Gợi Ý Giải Quyết

```
SQL Approach:
- Normalize data: Tách thành 3 tables
- Ưu điểm: Dữ liệu không bị trùng lặp
- Nhược điểm: Cần join 3 tables để lấy post với comments

NoSQL Approach:
- Embed comments vào posts
- Ưu điểm: Lấy post với comments chỉ cần 1 query
- Nhược điểm: Dữ liệu có thể bị trùng lặp
```

---

## 📌 Bài Tập 5: Coding Challenge

### Yêu Cầu
Viết code để so sánh performance của SQL vs NoSQL khi lấy post với comments.

### SQL Query
```sql
SELECT p.*, c.* FROM posts p
LEFT JOIN comments c ON p.id = c.post_id
WHERE p.id = 1;
```

### NoSQL Query
```javascript
db.posts.findOne({ _id: ObjectId("...") })
```

### Gợi Ý Giải Quyết

```javascript
const { MongoClient } = require('mongodb');
const sqlite3 = require('sqlite3');

// MongoDB: 1 query
async function getPostWithCommentsMongo(db, postId) {
  const post = await db.collection('posts').findOne({ _id: postId });
  return post; // Comments already embedded
}

// SQLite: 1 query with JOIN
function getPostWithCommentsSQL(db, postId) {
  return new Promise((resolve, reject) => {
    db.all(
      `SELECT p.*, c.* FROM posts p
       LEFT JOIN comments c ON p.id = c.post_id
       WHERE p.id = ?`,
      [postId],
      (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      }
    );
  });
}

// MongoDB: Simpler, fewer queries
// SQL: More complex, but normalized data
```

---

## ✅ Checklist Bài Tập

- [ ] Hoàn thành Bài Tập 1: Phân loại database
- [ ] Hoàn thành Bài Tập 2: ACID properties
- [ ] Hoàn thành Bài Tập 3: CAP theorem
- [ ] Hoàn thành Bài Tập 4: Schema design
- [ ] Hoàn thành Bài Tập 5: Coding challenge

---

## 💡 Key Takeaways

✅ Chọn database phù hợp với use case  
✅ Hiểu ACID properties để đảm bảo data integrity  
✅ Hiểu CAP theorem để thiết kế distributed systems  
✅ SQL tốt cho dữ liệu structured, NoSQL tốt cho unstructured  
✅ Schema design là quan trọng cho cả SQL và NoSQL  

---

**Bạn đã hoàn thành bài tập! Hãy tiếp tục với JavaScript Basics. 🚀**

