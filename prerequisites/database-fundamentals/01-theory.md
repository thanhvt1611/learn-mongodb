# 📚 Database Fundamentals - Lý Thuyết

Hiểu các khái niệm cơ bản về databases, SQL vs NoSQL, ACID, và CAP theorem.

## 🎯 Mục Tiêu

Sau khi hoàn thành module này, bạn sẽ:
- Hiểu khái niệm DBMS (Database Management System)
- Phân biệt SQL và NoSQL databases
- Hiểu ACID properties
- Hiểu CAP theorem
- Biết khi nào sử dụng SQL vs NoSQL

---

## 📖 1. Database Management System (DBMS)

### Định Nghĩa
**DBMS** là phần mềm quản lý dữ liệu, cho phép:
- Lưu trữ dữ liệu
- Truy cập dữ liệu
- Cập nhật dữ liệu
- Xóa dữ liệu
- Bảo vệ dữ liệu

### Các Thành Phần Chính
```
┌─────────────────────────────────────┐
│      Application Layer              │
├─────────────────────────────────────┤
│      Query Language (SQL)           │
├─────────────────────────────────────┤
│      Query Optimizer                │
├─────────────────────────────────────┤
│      Storage Engine                 │
├─────────────────────────────────────┤
│      File System / Disk             │
└─────────────────────────────────────┘
```

### Lợi Ích của DBMS
✅ Data Persistence - Dữ liệu lưu trữ lâu dài  
✅ Data Integrity - Dữ liệu chính xác, nhất quán  
✅ Data Security - Bảo vệ dữ liệu  
✅ Concurrent Access - Nhiều user truy cập cùng lúc  
✅ Backup & Recovery - Sao lưu và phục hồi  

---

## 🗄️ 2. SQL vs NoSQL Databases

### SQL (Relational) Databases

**Đặc điểm:**
- Dữ liệu được tổ chức thành **tables** (bảng)
- Mỗi table có **rows** (hàng) và **columns** (cột)
- Sử dụng **SQL** (Structured Query Language)
- **Schema cố định** - phải định nghĩa trước
- **ACID compliant** - đảm bảo tính nhất quán

**Ví dụ:**
```
Users Table:
┌────┬──────────┬─────────────────┐
│ id │   name   │      email      │
├────┼──────────┼─────────────────┤
│ 1  │ John     │ john@example.com│
│ 2  │ Jane     │ jane@example.com│
└────┴──────────┴─────────────────┘
```

**Các DBMS SQL phổ biến:**
- PostgreSQL
- MySQL
- Oracle
- SQL Server
- MariaDB

**Ưu điểm:**
✅ Dữ liệu có cấu trúc rõ ràng  
✅ Dễ join dữ liệu từ nhiều tables  
✅ ACID transactions  
✅ Mature và ổn định  

**Nhược điểm:**
❌ Khó scale horizontally  
❌ Schema cố định, khó thay đổi  
❌ Không tốt cho dữ liệu unstructured  

---

### NoSQL (Non-Relational) Databases

**Đặc điểm:**
- Dữ liệu được tổ chức thành **documents**, **key-value**, **graphs**, hoặc **columns**
- **Schema linh hoạt** - không cần định nghĩa trước
- Sử dụng **query languages** khác nhau
- **Horizontal scalability** - dễ scale out

**Các loại NoSQL:**

#### 1. Document Databases (MongoDB, CouchDB)
```json
{
  "_id": 1,
  "name": "John",
  "email": "john@example.com",
  "address": {
    "street": "123 Main St",
    "city": "NYC"
  }
}
```

#### 2. Key-Value Databases (Redis, Memcached)
```
key: "user:1"
value: { name: "John", email: "john@example.com" }
```

#### 3. Graph Databases (Neo4j)
```
(User) --[FOLLOWS]--> (User)
(User) --[LIKES]--> (Post)
```

#### 4. Column-Family Databases (HBase, Cassandra)
```
Row Key | Column Family | Column | Value
user:1  | profile       | name   | John
user:1  | profile       | email  | john@example.com
```

**Ưu điểm:**
✅ Schema linh hoạt  
✅ Dễ scale horizontally  
✅ Tốt cho dữ liệu unstructured  
✅ High performance  

**Nhược điểm:**
❌ Không có ACID transactions (trước đây)  
❌ Dữ liệu có thể không nhất quán  
❌ Khó join dữ liệu  

---

### So Sánh SQL vs NoSQL

| Tiêu Chí | SQL | NoSQL |
|----------|-----|-------|
| **Schema** | Cố định | Linh hoạt |
| **Scalability** | Vertical | Horizontal |
| **Transactions** | ACID | BASE (hoặc ACID) |
| **Data Structure** | Relational | Document/Key-Value/Graph |
| **Query Language** | SQL | Varies |
| **Consistency** | Strong | Eventual |
| **Use Case** | Structured data | Unstructured data |

---

## 🔐 3. ACID Properties

**ACID** là 4 tính chất đảm bảo tính toàn vẹn của dữ liệu trong transactions:

### A - Atomicity (Tính Nguyên Tử)
**Định nghĩa:** Transaction hoặc thành công hoàn toàn, hoặc thất bại hoàn toàn.

**Ví dụ:**
```
Transfer $100 từ Account A sang Account B:
1. Debit $100 từ Account A
2. Credit $100 vào Account B

Nếu bước 2 thất bại, bước 1 cũng được rollback.
Không có trạng thái "nửa vời".
```

### C - Consistency (Tính Nhất Quán)
**Định nghĩa:** Database luôn ở trạng thái nhất quán trước và sau transaction.

**Ví dụ:**
```
Constraint: Total money = $1000

Before: Account A = $500, Account B = $500 (Total = $1000)
Transfer: $100 từ A sang B
After: Account A = $400, Account B = $600 (Total = $1000)

Constraint vẫn được thỏa mãn.
```

### I - Isolation (Tính Cô Lập)
**Định nghĩa:** Các transactions chạy độc lập, không ảnh hưởng lẫn nhau.

**Ví dụ:**
```
Transaction 1: Transfer $100 từ A sang B
Transaction 2: Transfer $50 từ B sang C

Hai transactions chạy song song nhưng không ảnh hưởng lẫn nhau.
```

### D - Durability (Tính Bền Vững)
**Định nghĩa:** Dữ liệu được commit sẽ lưu trữ vĩnh viễn, ngay cả khi có lỗi hệ thống.

**Ví dụ:**
```
Sau khi transaction commit, dữ liệu được ghi vào disk.
Ngay cả khi server crash, dữ liệu vẫn an toàn.
```

---

## 🎯 4. CAP Theorem

**CAP Theorem** nói rằng một distributed system chỉ có thể đảm bảo 2 trong 3 tính chất:

### C - Consistency (Nhất Quán)
Tất cả nodes thấy cùng một dữ liệu tại cùng một thời điểm.

### A - Availability (Khả Dụng)
System luôn sẵn sàng phục vụ requests.

### P - Partition Tolerance (Chịu Phân Vùng)
System tiếp tục hoạt động ngay cả khi có network partition.

### Các Lựa Chọn

```
┌─────────────────────────────────────┐
│         CAP Theorem                 │
│                                     │
│    CA: Consistency + Availability   │
│    (Traditional SQL Databases)      │
│                                     │
│    CP: Consistency + Partition      │
│    (MongoDB, HBase)                 │
│                                     │
│    AP: Availability + Partition     │
│    (Cassandra, DynamoDB)            │
└─────────────────────────────────────┘
```

**MongoDB:** Chọn **CP** (Consistency + Partition Tolerance)
- Đảm bảo dữ liệu nhất quán
- Chịu được network partition
- Có thể không available tạm thời

---

## 📊 5. Khi Nào Sử Dụng SQL vs NoSQL

### Sử Dụng SQL Khi:
✅ Dữ liệu có cấu trúc rõ ràng  
✅ Cần ACID transactions  
✅ Cần join dữ liệu từ nhiều tables  
✅ Dữ liệu không thay đổi thường xuyên  
✅ Ví dụ: Banking, E-commerce, CRM  

### Sử Dụng NoSQL Khi:
✅ Dữ liệu unstructured hoặc semi-structured  
✅ Cần scale horizontally  
✅ Cần high performance  
✅ Schema thay đổi thường xuyên  
✅ Ví dụ: Social Media, IoT, Real-time Analytics  

---

## 🎓 Tóm Tắt

| Khái Niệm | Định Nghĩa |
|-----------|-----------|
| **DBMS** | Phần mềm quản lý dữ liệu |
| **SQL** | Relational databases, schema cố định |
| **NoSQL** | Non-relational, schema linh hoạt |
| **ACID** | Atomicity, Consistency, Isolation, Durability |
| **CAP** | Consistency, Availability, Partition Tolerance |

---

## 📚 Tài Liệu Tham Khảo

- [ACID Properties](https://en.wikipedia.org/wiki/ACID)
- [CAP Theorem](https://en.wikipedia.org/wiki/CAP_theorem)
- [SQL vs NoSQL](https://www.mongodb.com/nosql-explained)
- [Database Design](https://en.wikipedia.org/wiki/Database_design)

---

**Bạn đã hiểu các khái niệm cơ bản! Hãy tiếp tục với phần thực hành. 🚀**

