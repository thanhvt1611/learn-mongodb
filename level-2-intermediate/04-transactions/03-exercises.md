# 💪 Module 2.4: Transactions - Bài Tập

## 🎯 Mục Tiêu

Thực hành transactions trong MongoDB.

---

## 📊 Sample Data

```javascript
// Accounts
db.accounts.insertMany([
  { _id: 1, name: "Alice", balance: 1000 },
  { _id: 2, name: "Bob", balance: 500 },
  { _id: 3, name: "Charlie", balance: 2000 }
])

// Products
db.products.insertMany([
  { _id: 1, name: "Laptop", price: 1000, stock: 10 },
  { _id: 2, name: "Mouse", price: 50, stock: 100 }
])

// Orders
db.orders.insertMany([
  { _id: 1, userId: 1, items: [], total: 0, status: "pending" }
])
```

---

## 🔥 Bài Tập Cơ Bản (Difficulty: ⭐)

### Bài 1: Basic Transaction
**Yêu Cầu:** Transfer 100 from Alice to Bob

```javascript
// Viết code ở đây
```

**Đáp Án:**
```javascript
const session = client.startSession()

try {
  session.startTransaction()
  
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
  
  await session.commitTransaction()
} catch (error) {
  await session.abortTransaction()
} finally {
  session.endSession()
}
```

---

### Bài 2: Transaction with Callback
**Yêu Cầu:** Transfer 200 from Bob to Charlie using withTransaction

```javascript
// Viết code ở đây
```

**Đáp Án:**
```javascript
const session = client.startSession()

await session.withTransaction(async () => {
  await db.accounts.updateOne(
    { _id: 2 },
    { $inc: { balance: -200 } },
    { session }
  )
  
  await db.accounts.updateOne(
    { _id: 3 },
    { $inc: { balance: 200 } },
    { session }
  )
})

session.endSession()
```

---

### Bài 3: Abort Transaction
**Yêu Cầu:** Start transaction, make changes, then abort

```javascript
// Viết code ở đây
```

**Đáp Án:**
```javascript
const session = client.startSession()

try {
  session.startTransaction()
  
  await db.accounts.updateOne(
    { _id: 1 },
    { $inc: { balance: -100 } },
    { session }
  )
  
  // Abort transaction
  await session.abortTransaction()
  console.log("Transaction aborted")
} finally {
  session.endSession()
}
```

---

## 🔥🔥 Bài Tập Trung Bình (Difficulty: ⭐⭐)

### Bài 4: Transfer with Validation
**Yêu Cầu:** Transfer with balance check

```javascript
// Viết code ở đây
```

**Đáp Án:**
```javascript
const session = client.startSession()

await session.withTransaction(async () => {
  const from = await db.accounts.findOne({ _id: 1 }, { session })
  
  if (from.balance < 100) {
    throw new Error("Insufficient balance")
  }
  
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

### Bài 5: Order Processing
**Yêu Cầu:** Create order and update product stock

```javascript
// Viết code ở đây
```

**Đáp Án:**
```javascript
const session = client.startSession()

await session.withTransaction(async () => {
  // Create order
  await db.orders.insertOne(
    {
      _id: 2,
      userId: 1,
      items: [{ productId: 1, quantity: 1 }],
      total: 1000,
      status: "pending"
    },
    { session }
  )
  
  // Update stock
  await db.products.updateOne(
    { _id: 1 },
    { $inc: { stock: -1 } },
    { session }
  )
  
  // Update order status
  await db.orders.updateOne(
    { _id: 2 },
    { $set: { status: "completed" } },
    { session }
  )
})

session.endSession()
```

---

### Bài 6: Transaction with Read Concern
**Yêu Cầu:** Use snapshot read concern

```javascript
// Viết code ở đây
```

**Đáp Án:**
```javascript
const session = client.startSession()

session.startTransaction({
  readConcern: { level: "snapshot" },
  writeConcern: { w: "majority" }
})

try {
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
  
  await session.commitTransaction()
} catch (error) {
  await session.abortTransaction()
} finally {
  session.endSession()
}
```

---

## 🔥🔥🔥 Bài Tập Nâng Cao (Difficulty: ⭐⭐⭐)

### Bài 7: Multi-Item Order
**Yêu Cầu:** Process order with multiple items

```javascript
// Viết code ở đây
```

**Đáp Án:**
```javascript
const session = client.startSession()

await session.withTransaction(async () => {
  const items = [
    { productId: 1, quantity: 2 },
    { productId: 2, quantity: 5 }
  ]
  
  let total = 0
  
  for (const item of items) {
    const product = await db.products.findOne(
      { _id: item.productId },
      { session }
    )
    
    if (product.stock < item.quantity) {
      throw new Error(`Insufficient stock for ${product.name}`)
    }
    
    await db.products.updateOne(
      { _id: item.productId },
      { $inc: { stock: -item.quantity } },
      { session }
    )
    
    total += product.price * item.quantity
  }
  
  await db.orders.insertOne(
    {
      _id: 3,
      userId: 1,
      items: items,
      total: total,
      status: "completed"
    },
    { session }
  )
})

session.endSession()
```

---

### Bài 8: Error Handling
**Yêu Cầu:** Handle TransientTransactionError

```javascript
// Viết code ở đây
```

**Đáp Án:**
```javascript
async function transferWithRetry(maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    const session = client.startSession()
    
    try {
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
      return
    } catch (error) {
      session.endSession()
      
      if (error.hasErrorLabel("TransientTransactionError")) {
        console.log(`Retry ${i + 1}/${maxRetries}`)
        continue
      }
      
      throw error
    }
  }
}

transferWithRetry()
```

---

## 🏆 Bài Tập Thách Thức (Difficulty: ⭐⭐⭐⭐)

### Bài 9: Complete Order System
**Yêu Cầu:** 
1. Check user balance
2. Check product stock
3. Deduct balance
4. Update stock
5. Create order

```javascript
// Viết code ở đây
```

**Đáp Án:**
```javascript
const session = client.startSession()

await session.withTransaction(async () => {
  const userId = 1
  const items = [{ productId: 1, quantity: 1 }]
  
  // Check balance
  const user = await db.accounts.findOne({ _id: userId }, { session })
  
  // Calculate total
  let total = 0
  for (const item of items) {
    const product = await db.products.findOne(
      { _id: item.productId },
      { session }
    )
    
    if (product.stock < item.quantity) {
      throw new Error("Insufficient stock")
    }
    
    total += product.price * item.quantity
  }
  
  if (user.balance < total) {
    throw new Error("Insufficient balance")
  }
  
  // Deduct balance
  await db.accounts.updateOne(
    { _id: userId },
    { $inc: { balance: -total } },
    { session }
  )
  
  // Update stock
  for (const item of items) {
    await db.products.updateOne(
      { _id: item.productId },
      { $inc: { stock: -item.quantity } },
      { session }
    )
  }
  
  // Create order
  await db.orders.insertOne(
    {
      _id: 4,
      userId: userId,
      items: items,
      total: total,
      status: "completed"
    },
    { session }
  )
})

session.endSession()
```

---

## 📋 Checklist

- [ ] Hoàn thành bài 1-3 (Cơ bản)
- [ ] Hoàn thành bài 4-6 (Trung bình)
- [ ] Hoàn thành bài 7-8 (Nâng cao)
- [ ] Hoàn thành bài 9 (Thách thức)

---

**Bài Tập Hoàn Thành ✅**

