# 📚 Module 2.4: Transactions - Lý Thuyết

## 🎯 Mục Tiêu

Sau khi hoàn thành module này, bạn sẽ:
- ✅ Hiểu ACID transactions trong MongoDB
- ✅ Sử dụng multi-document transactions
- ✅ Hiểu isolation levels
- ✅ Xử lý transaction errors
- ✅ Implement transaction patterns

---

## 📖 Nội Dung

### 1. ACID Properties

#### What is ACID?
```
A - Atomicity:   All or nothing
C - Consistency: Valid state
I - Isolation:   Independent execution
D - Durability:  Permanent changes
```

#### MongoDB ACID Support
```javascript
// MongoDB supports ACID transactions since version 4.0
// - Single document: Always ACID
// - Multi-document: ACID with transactions (replica set required)
```

---

### 2. Single Document Transactions

#### Atomic Operations
```javascript
// Single document operations are always atomic
db.accounts.updateOne(
  { _id: 1 },
  { $inc: { balance: -100 }, $push: { transactions: { amount: -100 } } }
)
// Both operations succeed or fail together
```

---

### 3. Multi-Document Transactions

#### Basic Transaction
```javascript
const session = client.startSession()

try {
  session.startTransaction()
  
  // Operation 1
  await db.accounts.updateOne(
    { _id: 1 },
    { $inc: { balance: -100 } },
    { session }
  )
  
  // Operation 2
  await db.accounts.updateOne(
    { _id: 2 },
    { $inc: { balance: 100 } },
    { session }
  )
  
  await session.commitTransaction()
  console.log("Transaction committed")
} catch (error) {
  await session.abortTransaction()
  console.log("Transaction aborted:", error)
} finally {
  session.endSession()
}
```

#### Transaction with Callback
```javascript
const session = client.startSession()

await session.withTransaction(async () => {
  await db.accounts.updateOne(
    { _id: 1 },
    { $inc: { balance: -100 } },
    { session }
  )
  
  await db.accounts.updateOne(
    { _id: 2 },
    { $inc: { balance: 100 } },
    { session }
  )
})

session.endSession()
```

---

### 4. Isolation Levels

#### Read Concern
```javascript
// local: Default, reads latest data
session.startTransaction({ readConcern: { level: "local" } })

// majority: Reads data acknowledged by majority
session.startTransaction({ readConcern: { level: "majority" } })

// snapshot: Reads from consistent snapshot
session.startTransaction({ readConcern: { level: "snapshot" } })
```

#### Write Concern
```javascript
// w: 1 - Acknowledged by primary
session.startTransaction({ writeConcern: { w: 1 } })

// w: "majority" - Acknowledged by majority
session.startTransaction({ writeConcern: { w: "majority" } })
```

---

### 5. Transaction Options

#### Read Preference
```javascript
session.startTransaction({
  readPreference: "primary",
  readConcern: { level: "snapshot" },
  writeConcern: { w: "majority" }
})
```

#### Max Commit Time
```javascript
session.startTransaction({
  maxCommitTimeMS: 5000  // 5 seconds
})
```

---

### 6. Error Handling

#### Transaction Errors
```javascript
try {
  await session.withTransaction(async () => {
    // Transaction operations
  })
} catch (error) {
  if (error.hasErrorLabel("TransientTransactionError")) {
    // Retry transaction
    console.log("Transient error, retrying...")
  } else if (error.hasErrorLabel("UnknownTransactionCommitResult")) {
    // Retry commit
    console.log("Unknown commit result, retrying...")
  } else {
    // Handle other errors
    console.log("Transaction failed:", error)
  }
}
```

---

### 7. Transaction Patterns

#### Bank Transfer Pattern
```javascript
async function transferMoney(fromId, toId, amount) {
  const session = client.startSession()
  
  try {
    await session.withTransaction(async () => {
      // Check balance
      const from = await db.accounts.findOne({ _id: fromId }, { session })
      if (from.balance < amount) {
        throw new Error("Insufficient balance")
      }
      
      // Deduct from sender
      await db.accounts.updateOne(
        { _id: fromId },
        { $inc: { balance: -amount } },
        { session }
      )
      
      // Add to receiver
      await db.accounts.updateOne(
        { _id: toId },
        { $inc: { balance: amount } },
        { session }
      )
    })
    
    console.log("Transfer successful")
  } finally {
    session.endSession()
  }
}
```

#### Order Processing Pattern
```javascript
async function processOrder(orderId, items) {
  const session = client.startSession()
  
  try {
    await session.withTransaction(async () => {
      // Create order
      await db.orders.insertOne(
        { _id: orderId, items, status: "pending" },
        { session }
      )
      
      // Update inventory
      for (const item of items) {
        await db.inventory.updateOne(
          { _id: item.productId },
          { $inc: { stock: -item.quantity } },
          { session }
        )
      }
      
      // Update order status
      await db.orders.updateOne(
        { _id: orderId },
        { $set: { status: "completed" } },
        { session }
      )
    })
  } finally {
    session.endSession()
  }
}
```

---

### 8. Best Practices

#### 1. Keep Transactions Short
```javascript
// ✅ Good: Short transaction
await session.withTransaction(async () => {
  await db.collection.updateOne(...)
  await db.collection.updateOne(...)
})

// ❌ Bad: Long transaction
await session.withTransaction(async () => {
  await db.collection.find(...).toArray()  // Large read
  // Complex processing
  await db.collection.updateMany(...)  // Large write
})
```

#### 2. Use Appropriate Read/Write Concerns
```javascript
// ✅ Good: Appropriate concerns
session.startTransaction({
  readConcern: { level: "snapshot" },
  writeConcern: { w: "majority" }
})

// ❌ Bad: Weak concerns
session.startTransaction({
  readConcern: { level: "local" },
  writeConcern: { w: 1 }
})
```

#### 3. Handle Errors Properly
```javascript
// ✅ Good: Proper error handling
try {
  await session.withTransaction(async () => {
    // Operations
  })
} catch (error) {
  if (error.hasErrorLabel("TransientTransactionError")) {
    // Retry
  }
}

// ❌ Bad: No error handling
await session.withTransaction(async () => {
  // Operations
})
```

---

### 9. Limitations

#### Transaction Limitations
```
- Requires replica set or sharded cluster
- Max transaction time: 60 seconds (default)
- Max operations: 1000 (default)
- Cannot modify capped collections
- Cannot use $out or $merge in aggregation
```

---

## 🎓 Tóm Tắt

| Concept | Description |
|---------|-------------|
| ACID | Atomicity, Consistency, Isolation, Durability |
| Single Document | Always atomic |
| Multi-Document | Requires transactions |
| Read Concern | local, majority, snapshot |
| Write Concern | w: 1, w: "majority" |
| Error Handling | TransientTransactionError, UnknownTransactionCommitResult |

---

## 📚 Tài Liệu Tham Khảo

- [MongoDB Transactions](https://docs.mongodb.com/manual/core/transactions/)
- [ACID Properties](https://docs.mongodb.com/manual/core/write-operations-atomicity/)
- [Read Concern](https://docs.mongodb.com/manual/reference/read-concern/)
- [Write Concern](https://docs.mongodb.com/manual/reference/write-concern/)

---

**Lý Thuyết Hoàn Thành ✅**

