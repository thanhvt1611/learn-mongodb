# Module 3.1: Sharding - Theory

## 📚 Mục Tiêu Học Tập

Sau khi hoàn thành module này, bạn sẽ:
- ✅ Hiểu sharding là gì và tại sao cần sharding
- ✅ Nắm vững kiến trúc sharded cluster
- ✅ Biết cách chọn shard key phù hợp
- ✅ Hiểu chunk distribution và balancing
- ✅ Nắm được các chiến lược sharding

---

## 1. Sharding Là Gì?

### 1.1 Định Nghĩa

**Sharding** là phương pháp phân tán dữ liệu trên nhiều máy chủ (shards) để:
- Tăng khả năng lưu trữ (horizontal scaling)
- Cải thiện hiệu suất đọc/ghi
- Xử lý khối lượng dữ liệu lớn

### 1.2 Khi Nào Cần Sharding?

```
Cần sharding khi:
✅ Dữ liệu > 2TB trên một server
✅ Working set > RAM available
✅ Write throughput vượt quá khả năng của một server
✅ Cần scale horizontally
```

### 1.3 Vertical vs Horizontal Scaling

```
Vertical Scaling (Scale Up):
- Tăng RAM, CPU, Disk của server
- Giới hạn: Hardware limits
- Chi phí: Tăng exponentially

Horizontal Scaling (Scale Out):
- Thêm nhiều servers
- Giới hạn: Gần như không giới hạn
- Chi phí: Tăng linearly
```

---

## 2. Kiến Trúc Sharded Cluster

### 2.1 Components

```
┌─────────────────────────────────────────────────┐
│              Application                        │
└────────────────┬────────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────────┐
│           mongos (Query Router)                 │
│  - Route queries to appropriate shards          │
│  - Merge results from multiple shards           │
└────────┬────────────────────────────────────────┘
         │
         ├──────────┬──────────┬──────────┐
         ▼          ▼          ▼          ▼
    ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐
    │ Shard 1│ │ Shard 2│ │ Shard 3│ │ Shard N│
    │(Replica│ │(Replica│ │(Replica│ │(Replica│
    │  Set)  │ │  Set)  │ │  Set)  │ │  Set)  │
    └────────┘ └────────┘ └────────┘ └────────┘
         ▲          ▲          ▲          ▲
         │          │          │          │
         └──────────┴──────────┴──────────┘
                    │
         ┌──────────────────────┐
         │  Config Servers      │
         │  (Replica Set)       │
         │  - Store metadata    │
         │  - Chunk mapping     │
         └──────────────────────┘
```

### 2.2 Mongos (Query Router)

**Vai trò:**
- Nhận queries từ application
- Route queries đến shard phù hợp
- Merge kết quả từ nhiều shards
- Không lưu trữ dữ liệu

**Ví dụ:**
```javascript
// Application connects to mongos
const client = new MongoClient('mongodb://mongos1:27017,mongos2:27017')

// mongos routes query to appropriate shard
db.users.find({ userId: 12345 })
```

### 2.3 Config Servers

**Vai trò:**
- Lưu metadata của cluster
- Chunk distribution mapping
- Shard configuration
- Phải là replica set (3 servers)

**Metadata:**
```javascript
// Chunk mapping
{
  _id: "mydb.users-userId_MinKey",
  ns: "mydb.users",
  min: { userId: MinKey },
  max: { userId: 1000 },
  shard: "shard01"
}
```

### 2.4 Shards

**Vai trò:**
- Lưu trữ subset của dữ liệu
- Mỗi shard là một replica set
- Xử lý queries cho data của mình

---

## 3. Shard Key

### 3.1 Shard Key Là Gì?

**Shard key** là field hoặc combination of fields dùng để:
- Phân chia dữ liệu giữa các shards
- Xác định document thuộc shard nào
- **Không thể thay đổi sau khi chọn**

### 3.2 Chọn Shard Key

#### Tiêu Chí Quan Trọng:

**1. Cardinality (Độ phân tán)**
```javascript
// ❌ BAD: Low cardinality
{ country: "Vietnam" }  // Chỉ có ~200 giá trị

// ✅ GOOD: High cardinality
{ userId: ObjectId() }  // Millions of unique values
```

**2. Frequency (Tần suất)**
```javascript
// ❌ BAD: Uneven distribution
{ status: "active" }  // 90% documents có status = "active"

// ✅ GOOD: Even distribution
{ userId: ObjectId() }  // Phân bố đều
```

**3. Monotonicity (Tính đơn điệu)**
```javascript
// ❌ BAD: Monotonically increasing
{ _id: ObjectId() }  // Luôn tăng dần
{ timestamp: Date() }  // Luôn tăng dần

// ✅ GOOD: Non-monotonic
{ userId: hash(ObjectId()) }  // Random distribution
```

### 3.3 Shard Key Strategies

#### Strategy 1: Hashed Shard Key

```javascript
// Enable sharding on database
sh.enableSharding("mydb")

// Shard collection with hashed key
sh.shardCollection("mydb.users", { userId: "hashed" })
```

**Ưu điểm:**
- ✅ Phân bố đều dữ liệu
- ✅ Tránh hotspots
- ✅ Tốt cho monotonically increasing keys

**Nhược điểm:**
- ❌ Không hỗ trợ range queries hiệu quả
- ❌ Không thể target queries

#### Strategy 2: Range-based Shard Key

```javascript
// Shard by range
sh.shardCollection("mydb.orders", { orderDate: 1 })
```

**Ưu điểm:**
- ✅ Hỗ trợ range queries tốt
- ✅ Có thể target queries
- ✅ Tốt cho time-series data

**Nhược điểm:**
- ❌ Có thể tạo hotspots
- ❌ Cần chọn key cẩn thận

#### Strategy 3: Compound Shard Key

```javascript
// Combine multiple fields
sh.shardCollection("mydb.events", { 
  country: 1, 
  userId: 1 
})
```

**Ưu điểm:**
- ✅ Cân bằng giữa distribution và targeting
- ✅ Linh hoạt hơn

**Nhược điểm:**
- ❌ Phức tạp hơn
- ❌ Cần hiểu query patterns

### 3.4 Shard Key Examples

#### E-commerce Application

```javascript
// ❌ BAD: Low cardinality
{ category: 1 }

// ❌ BAD: Hotspot on recent orders
{ orderDate: 1 }

// ✅ GOOD: High cardinality + even distribution
{ customerId: "hashed" }

// ✅ BETTER: Compound key
{ country: 1, customerId: 1 }
```

#### Social Media Application

```javascript
// ❌ BAD: Hotspot on popular users
{ userId: 1 }

// ✅ GOOD: Even distribution
{ userId: "hashed" }

// ✅ BETTER: For time-based queries
{ userId: 1, timestamp: 1 }
```

#### IoT/Time-series Data

```javascript
// ❌ BAD: All writes go to one shard
{ timestamp: 1 }

// ✅ GOOD: Distribute by device
{ deviceId: "hashed" }

// ✅ BETTER: Compound for time queries
{ deviceId: 1, timestamp: 1 }
```

---

## 4. Chunks và Balancing

### 4.1 Chunks

**Chunk** là một range liên tục của shard key values:

```javascript
// Chunk 1
{ userId: MinKey } --> { userId: 1000 }

// Chunk 2
{ userId: 1000 } --> { userId: 2000 }

// Chunk 3
{ userId: 2000 } --> { userId: MaxKey }
```

**Đặc điểm:**
- Default size: 64MB (có thể config)
- Tự động split khi đạt max size
- Có thể migrate giữa các shards

### 4.2 Chunk Splitting

```javascript
// Automatic splitting
// Khi chunk > 64MB, MongoDB tự động split

// Manual splitting
sh.splitAt("mydb.users", { userId: 5000 })
```

### 4.3 Balancer

**Balancer** tự động di chuyển chunks giữa các shards để:
- Đảm bảo phân bố đều
- Tránh một shard quá tải

```javascript
// Check balancer status
sh.getBalancerState()

// Start balancer
sh.startBalancer()

// Stop balancer
sh.stopBalancer()

// Check if balancer is running
sh.isBalancerRunning()
```

### 4.4 Migration Process

```
1. Balancer phát hiện imbalance
2. Chọn chunk để migrate
3. Copy chunk data đến destination shard
4. Update config servers
5. Delete data từ source shard
```

---

## 5. Query Routing

### 5.1 Targeted Query

Query có shard key → mongos route đến 1 shard:

```javascript
// Targeted query (efficient)
db.users.find({ userId: 12345 })

// mongos chỉ query 1 shard
```

### 5.2 Broadcast Query

Query không có shard key → mongos query tất cả shards:

```javascript
// Broadcast query (inefficient)
db.users.find({ email: "user@example.com" })

// mongos phải query tất cả shards
```

### 5.3 Optimization Tips

```javascript
// ✅ GOOD: Include shard key
db.orders.find({ 
  customerId: 12345,  // Shard key
  status: "pending" 
})

// ❌ BAD: Missing shard key
db.orders.find({ 
  status: "pending"  // Broadcast to all shards
})

// ✅ GOOD: Compound shard key
db.events.find({
  country: "Vietnam",  // Part of shard key
  userId: 12345        // Part of shard key
})
```

---

## 6. Sharding Limitations

### 6.1 Không Thể Thay Đổi Shard Key

```javascript
// ❌ Cannot change shard key after sharding
// Phải reshard collection (MongoDB 5.0+)
```

### 6.2 Unique Indexes

```javascript
// ✅ Unique index phải bao gồm shard key
db.users.createIndex(
  { userId: 1, email: 1 },
  { unique: true }
)

// ❌ Unique index không có shard key
db.users.createIndex(
  { email: 1 },
  { unique: true }  // ERROR!
)
```

### 6.3 Transactions

```javascript
// ✅ Single shard transactions
session.startTransaction()
db.users.updateOne({ userId: 123 }, { $set: { name: "John" } })
session.commitTransaction()

// ⚠️ Multi-shard transactions (slower)
session.startTransaction()
db.users.updateOne({ userId: 123 }, { $set: { name: "John" } })
db.orders.updateOne({ orderId: 456 }, { $set: { status: "shipped" } })
session.commitTransaction()
```

---

## 7. Best Practices

### 7.1 Shard Key Selection

```
✅ DO:
- Chọn high cardinality key
- Đảm bảo even distribution
- Tránh monotonically increasing keys
- Xem xét query patterns
- Test với production-like data

❌ DON'T:
- Shard quá sớm (< 2TB)
- Chọn low cardinality key
- Bỏ qua query patterns
- Shard mọi collection
```

### 7.2 Monitoring

```javascript
// Monitor shard distribution
db.collection.getShardDistribution()

// Check chunk distribution
sh.status()

// Monitor balancer
sh.getBalancerState()
```

### 7.3 Performance

```
✅ Include shard key trong queries
✅ Use indexes on non-shard key fields
✅ Monitor chunk migrations
✅ Schedule balancer window
✅ Use read preference for read scaling
```

---

## 📝 Tóm Tắt

### Key Concepts

1. **Sharding** = Horizontal scaling bằng cách phân tán dữ liệu
2. **Shard Key** = Field dùng để phân chia dữ liệu (không thể thay đổi)
3. **Chunks** = Range của shard key values (default 64MB)
4. **Balancer** = Tự động phân bố chunks đều giữa shards
5. **mongos** = Query router, không lưu dữ liệu

### Shard Key Selection

```
High Cardinality + Even Distribution + Non-monotonic = Good Shard Key
```

### Query Performance

```
Targeted Query (có shard key) > Broadcast Query (không có shard key)
```

---

## 🎯 Câu Hỏi Ôn Tập

1. Sharding khác gì với replication?
2. Khi nào nên sử dụng hashed shard key?
3. Tại sao monotonically increasing key không tốt cho sharding?
4. Balancer hoạt động như thế nào?
5. Targeted query và broadcast query khác nhau ra sao?

---

**Next:** [02-practice.md](./02-practice.md) - Setup sharding cluster

