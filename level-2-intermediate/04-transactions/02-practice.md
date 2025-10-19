# 🔧 Module 2.4: Transactions - Thực Hành

## 🎯 Mục Tiêu

Thực hành sử dụng transactions trong MongoDB.

---

## 📊 Sample Data

```javascript
// Accounts collection
db.accounts.insertMany([
  { _id: 1, name: "Alice", balance: 1000 },
  { _id: 2, name: "Bob", balance: 500 },
  { _id: 3, name: "Charlie", balance: 2000 }
])

// Orders collection
db.orders.insertMany([
  { _id: 1, userId: 1, items: [], status: "pending" },
  { _id: 2, userId: 2, items: [], status: "pending" }
])

// Inventory collection
db.inventory.insertMany([
  { _id: 1, productId: "P1", stock: 100 },
  { _id: 2, productId: "P2", stock: 50 }
])
```

---

## 1️⃣ Basic Transaction

### Money Transfer
```javascript
const { MongoClient } = require('mongodb')

async function transferMoney() {
  const client = new MongoClient(process.env.MONGODB_URI)
  
  try {
    await client.connect()
    const db = client.db("mydb")
    const session = client.startSession()
    
    try {
      session.startTransaction()
      
      // Deduct from Alice
      await db.collection("accounts").updateOne(
        { _id: 1 },
        { $inc: { balance: -100 } },
        { session }
      )
      
      // Add to Bob
      await db.collection("accounts").updateOne(
        { _id: 2 },
        { $inc: { balance: 100 } },
        { session }
      )
      
      await session.commitTransaction()
      console.log("Transfer successful")
    } catch (error) {
      await session.abortTransaction()
      console.log("Transfer failed:", error)
    } finally {
      session.endSession()
    }
  } finally {
    await client.close()
  }
}

transferMoney()
```

---

## 2️⃣ Transaction with Callback

### Using withTransaction
```javascript
async function transferWithCallback() {
  const client = new MongoClient(process.env.MONGODB_URI)
  
  try {
    await client.connect()
    const db = client.db("mydb")
    const session = client.startSession()
    
    await session.withTransaction(async () => {
      await db.collection("accounts").updateOne(
        { _id: 1 },
        { $inc: { balance: -100 } },
        { session }
      )
      
      await db.collection("accounts").updateOne(
        { _id: 2 },
        { $inc: { balance: 100 } },
        { session }
      )
    })
    
    session.endSession()
    console.log("Transfer successful")
  } finally {
    await client.close()
  }
}

transferWithCallback()
```

---

## 3️⃣ Transaction with Validation

### Check Balance Before Transfer
```javascript
async function transferWithValidation(fromId, toId, amount) {
  const client = new MongoClient(process.env.MONGODB_URI)
  
  try {
    await client.connect()
    const db = client.db("mydb")
    const session = client.startSession()
    
    await session.withTransaction(async () => {
      // Check balance
      const from = await db.collection("accounts").findOne(
        { _id: fromId },
        { session }
      )
      
      if (from.balance < amount) {
        throw new Error("Insufficient balance")
      }
      
      // Deduct
      await db.collection("accounts").updateOne(
        { _id: fromId },
        { $inc: { balance: -amount } },
        { session }
      )
      
      // Add
      await db.collection("accounts").updateOne(
        { _id: toId },
        { $inc: { balance: amount } },
        { session }
      )
    })
    
    session.endSession()
    console.log("Transfer successful")
  } catch (error) {
    console.log("Transfer failed:", error.message)
  } finally {
    await client.close()
  }
}

transferWithValidation(1, 2, 100)
```

---

## 4️⃣ Order Processing Transaction

### Process Order with Inventory Update
```javascript
async function processOrder(orderId, items) {
  const client = new MongoClient(process.env.MONGODB_URI)
  
  try {
    await client.connect()
    const db = client.db("mydb")
    const session = client.startSession()
    
    await session.withTransaction(async () => {
      // Create order
      await db.collection("orders").insertOne(
        {
          _id: orderId,
          items: items,
          status: "pending",
          createdAt: new Date()
        },
        { session }
      )
      
      // Update inventory
      for (const item of items) {
        const result = await db.collection("inventory").updateOne(
          { productId: item.productId, stock: { $gte: item.quantity } },
          { $inc: { stock: -item.quantity } },
          { session }
        )
        
        if (result.modifiedCount === 0) {
          throw new Error(`Insufficient stock for ${item.productId}`)
        }
      }
      
      // Update order status
      await db.collection("orders").updateOne(
        { _id: orderId },
        { $set: { status: "completed" } },
        { session }
      )
    })
    
    session.endSession()
    console.log("Order processed successfully")
  } catch (error) {
    console.log("Order processing failed:", error.message)
  } finally {
    await client.close()
  }
}

processOrder(3, [
  { productId: "P1", quantity: 5 },
  { productId: "P2", quantity: 3 }
])
```

---

## 5️⃣ Transaction with Read/Write Concerns

### Using Snapshot Isolation
```javascript
async function transferWithConcerns() {
  const client = new MongoClient(process.env.MONGODB_URI)
  
  try {
    await client.connect()
    const db = client.db("mydb")
    const session = client.startSession()
    
    session.startTransaction({
      readConcern: { level: "snapshot" },
      writeConcern: { w: "majority" },
      readPreference: "primary"
    })
    
    try {
      await db.collection("accounts").updateOne(
        { _id: 1 },
        { $inc: { balance: -100 } },
        { session }
      )
      
      await db.collection("accounts").updateOne(
        { _id: 2 },
        { $inc: { balance: 100 } },
        { session }
      )
      
      await session.commitTransaction()
      console.log("Transfer successful")
    } catch (error) {
      await session.abortTransaction()
      console.log("Transfer failed:", error)
    } finally {
      session.endSession()
    }
  } finally {
    await client.close()
  }
}

transferWithConcerns()
```

---

## 6️⃣ Error Handling

### Retry on Transient Errors
```javascript
async function transferWithRetry(fromId, toId, amount, maxRetries = 3) {
  const client = new MongoClient(process.env.MONGODB_URI)
  
  try {
    await client.connect()
    const db = client.db("mydb")
    
    for (let i = 0; i < maxRetries; i++) {
      const session = client.startSession()
      
      try {
        await session.withTransaction(async () => {
          await db.collection("accounts").updateOne(
            { _id: fromId },
            { $inc: { balance: -amount } },
            { session }
          )
          
          await db.collection("accounts").updateOne(
            { _id: toId },
            { $inc: { balance: amount } },
            { session }
          )
        })
        
        session.endSession()
        console.log("Transfer successful")
        return
      } catch (error) {
        session.endSession()
        
        if (error.hasErrorLabel("TransientTransactionError")) {
          console.log(`Transient error, retry ${i + 1}/${maxRetries}`)
          continue
        }
        
        throw error
      }
    }
    
    throw new Error("Max retries exceeded")
  } finally {
    await client.close()
  }
}

transferWithRetry(1, 2, 100)
```

---

## 📝 Bài Tập Thực Hành

### Bài 1: Basic Transfer
```javascript
// Transfer 200 from Alice to Charlie
// Use basic transaction
```

### Bài 2: Transfer with Validation
```javascript
// Transfer 5000 from Bob to Alice
// Should fail due to insufficient balance
```

### Bài 3: Order Processing
```javascript
// Process order with 3 items
// Update inventory for each item
// Handle insufficient stock error
```

---

**Thực Hành Hoàn Thành ✅**

