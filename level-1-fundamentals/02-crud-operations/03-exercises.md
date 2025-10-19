# 📝 CRUD Operations - Bài Tập

Bài tập tự luyện để kiểm tra hiểu biết về CRUD operations.

---

## 📌 Bài Tập 1: Basic CRUD

### Yêu Cầu
Viết code để thực hiện các phép toán CRUD cơ bản.

### Bài Tập

```javascript
const { MongoClient } = require('mongodb');

async function basicCRUD() {
  const client = new MongoClient('mongodb://localhost:27017');
  const collection = client.db('test').collection('products');
  
  // 1. CREATE: Insert a product
  // Expected: { name: 'Laptop', price: 1000, stock: 5 }
  
  // 2. READ: Find the product
  // Expected: Product found with all fields
  
  // 3. UPDATE: Update price to 950
  // Expected: 1 document modified
  
  // 4. DELETE: Delete the product
  // Expected: 1 document deleted
  
  await client.close();
}
```

### Gợi Ý Giải Quyết

```javascript
async function basicCRUD() {
  const client = new MongoClient('mongodb://localhost:27017');
  const collection = client.db('test').collection('products');
  
  try {
    // CREATE
    const insertResult = await collection.insertOne({
      name: 'Laptop',
      price: 1000,
      stock: 5
    });
    console.log('✅ Created:', insertResult.insertedId);
    
    // READ
    const product = await collection.findOne({ name: 'Laptop' });
    console.log('✅ Found:', product);
    
    // UPDATE
    const updateResult = await collection.updateOne(
      { _id: product._id },
      { $set: { price: 950 } }
    );
    console.log('✅ Updated:', updateResult.modifiedCount);
    
    // DELETE
    const deleteResult = await collection.deleteOne({ _id: product._id });
    console.log('✅ Deleted:', deleteResult.deletedCount);
    
  } finally {
    await client.close();
  }
}
```

---

## 📌 Bài Tập 2: insertMany & find

### Yêu Cầu
Thêm nhiều documents và truy vấn với filters.

### Bài Tập

```javascript
// 1. Insert 5 products with different prices
// 2. Find all products with price > 500
// 3. Find products sorted by price (ascending)
// 4. Count products with stock > 0
// 5. Find top 3 most expensive products

// Expected:
// - 5 products inserted
// - 3 products with price > 500
// - Products sorted by price
// - 4 products with stock > 0
// - Top 3 expensive products
```

### Gợi Ý Giải Quyết

```javascript
async function insertAndFind(collection) {
  // 1. Insert
  await collection.insertMany([
    { name: 'Laptop', price: 1000, stock: 5 },
    { name: 'Mouse', price: 50, stock: 20 },
    { name: 'Keyboard', price: 100, stock: 15 },
    { name: 'Monitor', price: 300, stock: 8 },
    { name: 'Headphones', price: 150, stock: 0 }
  ]);
  
  // 2. Find price > 500
  const expensive = await collection.find({ price: { $gt: 500 } }).toArray();
  console.log('Price > 500:', expensive.length);
  
  // 3. Sort by price
  const sorted = await collection.find({}).sort({ price: 1 }).toArray();
  console.log('Sorted:', sorted.map(p => p.name));
  
  // 4. Count stock > 0
  const inStock = await collection.countDocuments({ stock: { $gt: 0 } });
  console.log('In stock:', inStock);
  
  // 5. Top 3 expensive
  const top3 = await collection.find({}).sort({ price: -1 }).limit(3).toArray();
  console.log('Top 3:', top3.map(p => p.name));
}
```

---

## 📌 Bài Tập 3: Update Operators

### Yêu Cầu
Sử dụng các update operators khác nhau.

### Bài Tập

```javascript
// 1. $set: Update product name
// 2. $inc: Increase price by 10
// 3. $push: Add tag to tags array
// 4. $pull: Remove tag from array
// 5. $unset: Remove field

// Expected:
// - Name updated
// - Price increased
// - Tag added
// - Tag removed
// - Field removed
```

### Gợi Ý Giải Quyết

```javascript
async function updateOperators(collection) {
  const productId = ObjectId('...');
  
  // 1. $set
  await collection.updateOne(
    { _id: productId },
    { $set: { name: 'Gaming Laptop' } }
  );
  
  // 2. $inc
  await collection.updateOne(
    { _id: productId },
    { $inc: { price: 10 } }
  );
  
  // 3. $push
  await collection.updateOne(
    { _id: productId },
    { $push: { tags: 'gaming' } }
  );
  
  // 4. $pull
  await collection.updateOne(
    { _id: productId },
    { $pull: { tags: 'gaming' } }
  );
  
  // 5. $unset
  await collection.updateOne(
    { _id: productId },
    { $unset: { description: '' } }
  );
}
```

---

## 📌 Bài Tập 4: Query Operators

### Yêu Cầu
Sử dụng các query operators.

### Bài Tập

```javascript
// 1. Find products with price between 100 and 500
// 2. Find products with name containing 'Laptop'
// 3. Find products with stock = 0
// 4. Find products with tags including 'gaming'
// 5. Find products with price > 200 AND stock > 0

// Expected:
// - 2 products (100-500)
// - 1 product (Laptop)
// - 1 product (stock = 0)
// - Products with gaming tag
// - Products matching both conditions
```

### Gợi Ý Giải Quyết

```javascript
async function queryOperators(collection) {
  // 1. Between 100 and 500
  const range = await collection.find({
    price: { $gte: 100, $lte: 500 }
  }).toArray();
  
  // 2. Name contains 'Laptop'
  const laptop = await collection.find({
    name: { $regex: 'Laptop', $options: 'i' }
  }).toArray();
  
  // 3. Stock = 0
  const outOfStock = await collection.find({ stock: 0 }).toArray();
  
  // 4. Tags includes 'gaming'
  const gaming = await collection.find({
    tags: { $in: ['gaming'] }
  }).toArray();
  
  // 5. Price > 200 AND stock > 0
  const available = await collection.find({
    $and: [
      { price: { $gt: 200 } },
      { stock: { $gt: 0 } }
    ]
  }).toArray();
}
```

---

## 📌 Bài Tập 5: Bulk Operations

### Yêu Cầu
Thực hiện multiple operations cùng lúc.

### Bài Tập

```javascript
// 1. Insert 2 new products
// 2. Update 1 product price
// 3. Delete 1 product
// All in one bulkWrite call

// Expected:
// - 2 inserted
// - 1 modified
// - 1 deleted
```

### Gợi Ý Giải Quyết

```javascript
async function bulkOperations(collection) {
  const result = await collection.bulkWrite([
    {
      insertOne: {
        document: { name: 'USB Cable', price: 10, stock: 100 }
      }
    },
    {
      insertOne: {
        document: { name: 'HDMI Cable', price: 15, stock: 50 }
      }
    },
    {
      updateOne: {
        filter: { name: 'Laptop' },
        update: { $set: { price: 950 } }
      }
    },
    {
      deleteOne: {
        filter: { name: 'Mouse' }
      }
    }
  ]);
  
  console.log('Inserted:', result.insertedCount);
  console.log('Modified:', result.modifiedCount);
  console.log('Deleted:', result.deletedCount);
}
```

---

## 📌 Bài Tập 6: Coding Challenge

### Yêu Cầu
Viết function để quản lý inventory.

### Challenge

```javascript
// Create InventoryManager class with:
// 1. addProduct(name, price, stock)
// 2. getProduct(name)
// 3. updatePrice(name, newPrice)
// 4. decreaseStock(name, quantity)
// 5. deleteProduct(name)
// 6. getOutOfStock()
// 7. getTotalValue()

// Usage:
// const manager = new InventoryManager(collection);
// await manager.addProduct('Laptop', 1000, 5);
// const product = await manager.getProduct('Laptop');
// await manager.updatePrice('Laptop', 950);
// await manager.decreaseStock('Laptop', 1);
// const outOfStock = await manager.getOutOfStock();
// const total = await manager.getTotalValue();
```

### Gợi Ý Giải Quyết

```javascript
class InventoryManager {
  constructor(collection) {
    this.collection = collection;
  }

  async addProduct(name, price, stock) {
    return await this.collection.insertOne({ name, price, stock });
  }

  async getProduct(name) {
    return await this.collection.findOne({ name });
  }

  async updatePrice(name, newPrice) {
    return await this.collection.updateOne(
      { name },
      { $set: { price: newPrice } }
    );
  }

  async decreaseStock(name, quantity) {
    return await this.collection.updateOne(
      { name },
      { $inc: { stock: -quantity } }
    );
  }

  async deleteProduct(name) {
    return await this.collection.deleteOne({ name });
  }

  async getOutOfStock() {
    return await this.collection.find({ stock: 0 }).toArray();
  }

  async getTotalValue() {
    const result = await this.collection.aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: { $multiply: ['$price', '$stock'] } }
        }
      }
    ]).toArray();
    return result[0]?.total || 0;
  }
}
```

---

## ✅ Checklist Bài Tập

- [ ] Hoàn thành Bài Tập 1: Basic CRUD
- [ ] Hoàn thành Bài Tập 2: insertMany & find
- [ ] Hoàn thành Bài Tập 3: Update Operators
- [ ] Hoàn thành Bài Tập 4: Query Operators
- [ ] Hoàn thành Bài Tập 5: Bulk Operations
- [ ] Hoàn thành Bài Tập 6: Coding Challenge

---

## 💡 Key Takeaways

✅ insertOne/insertMany  
✅ findOne/find with filters  
✅ Update operators ($set, $inc, $push, $pull)  
✅ Query operators ($gt, $lt, $in, $regex)  
✅ Bulk operations  
✅ Inventory management pattern  

---

**Bạn đã hoàn thành bài tập! Hãy tiếp tục với Module 3. 🚀**

