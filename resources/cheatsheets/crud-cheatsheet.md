# MongoDB CRUD Operations Cheatsheet

## 📋 Table of Contents
- [Create Operations](#create-operations)
- [Read Operations](#read-operations)
- [Update Operations](#update-operations)
- [Delete Operations](#delete-operations)
- [Common Patterns](#common-patterns)

---

## Create Operations

### Insert One Document
```javascript
db.collection.insertOne({
  name: "John Doe",
  age: 30,
  email: "john@example.com"
})
```

### Insert Multiple Documents
```javascript
db.collection.insertMany([
  { name: "Alice", age: 25 },
  { name: "Bob", age: 35 },
  { name: "Charlie", age: 28 }
])
```

### Insert with Options
```javascript
// Ordered insert (default: true)
db.collection.insertMany([...], { ordered: false })

// With write concern
db.collection.insertOne({...}, { 
  writeConcern: { w: "majority", wtimeout: 5000 }
})
```

---

## Read Operations

### Find All Documents
```javascript
db.collection.find()
```

### Find with Filter
```javascript
// Exact match
db.collection.find({ age: 30 })

// Multiple conditions (AND)
db.collection.find({ age: 30, status: "active" })

// OR condition
db.collection.find({
  $or: [
    { age: { $lt: 25 } },
    { age: { $gt: 60 } }
  ]
})
```

### Find One Document
```javascript
db.collection.findOne({ email: "john@example.com" })
```

### Projection (Select Fields)
```javascript
// Include specific fields
db.collection.find({}, { name: 1, email: 1 })

// Exclude specific fields
db.collection.find({}, { password: 0, _id: 0 })
```

### Sorting
```javascript
// Ascending
db.collection.find().sort({ age: 1 })

// Descending
db.collection.find().sort({ createdAt: -1 })

// Multiple fields
db.collection.find().sort({ status: 1, age: -1 })
```

### Limit and Skip
```javascript
// Limit results
db.collection.find().limit(10)

// Skip documents (pagination)
db.collection.find().skip(20).limit(10)

// Page 3 with 10 items per page
const page = 3
const perPage = 10
db.collection.find()
  .skip((page - 1) * perPage)
  .limit(perPage)
```

### Count Documents
```javascript
// Count all
db.collection.countDocuments()

// Count with filter
db.collection.countDocuments({ status: "active" })

// Estimated count (faster, less accurate)
db.collection.estimatedDocumentCount()
```

---

## Update Operations

### Update One Document
```javascript
// Set fields
db.collection.updateOne(
  { email: "john@example.com" },
  { $set: { age: 31, updatedAt: new Date() } }
)

// Increment value
db.collection.updateOne(
  { _id: ObjectId("...") },
  { $inc: { views: 1 } }
)
```

### Update Multiple Documents
```javascript
db.collection.updateMany(
  { status: "pending" },
  { $set: { status: "active" } }
)
```

### Replace One Document
```javascript
db.collection.replaceOne(
  { _id: ObjectId("...") },
  {
    name: "New Name",
    age: 30,
    email: "new@example.com"
  }
)
```

### Update with Upsert
```javascript
// Insert if not exists, update if exists
db.collection.updateOne(
  { email: "john@example.com" },
  { $set: { name: "John", age: 30 } },
  { upsert: true }
)
```

### Update Operators
```javascript
// $set - Set field value
{ $set: { status: "active" } }

// $unset - Remove field
{ $unset: { tempField: "" } }

// $inc - Increment/decrement
{ $inc: { age: 1, score: -5 } }

// $mul - Multiply
{ $mul: { price: 1.1 } }

// $rename - Rename field
{ $rename: { "name": "fullName" } }

// $min - Update if new value is less
{ $min: { lowScore: 50 } }

// $max - Update if new value is greater
{ $max: { highScore: 100 } }

// $currentDate - Set to current date
{ $currentDate: { lastModified: true } }
```

### Array Update Operators
```javascript
// $push - Add to array
db.collection.updateOne(
  { _id: ObjectId("...") },
  { $push: { tags: "mongodb" } }
)

// $push with $each (multiple items)
db.collection.updateOne(
  { _id: ObjectId("...") },
  { $push: { tags: { $each: ["mongodb", "database"] } } }
)

// $addToSet - Add if not exists
db.collection.updateOne(
  { _id: ObjectId("...") },
  { $addToSet: { tags: "mongodb" } }
)

// $pop - Remove first/last element
db.collection.updateOne(
  { _id: ObjectId("...") },
  { $pop: { tags: 1 } }  // 1 = last, -1 = first
)

// $pull - Remove matching elements
db.collection.updateOne(
  { _id: ObjectId("...") },
  { $pull: { tags: "mongodb" } }
)

// $pullAll - Remove multiple values
db.collection.updateOne(
  { _id: ObjectId("...") },
  { $pullAll: { tags: ["mongodb", "database"] } }
)

// Update array element by position
db.collection.updateOne(
  { _id: ObjectId("...") },
  { $set: { "tags.0": "updated" } }
)

// Update array element by condition ($)
db.collection.updateOne(
  { _id: ObjectId("..."), "items.id": 123 },
  { $set: { "items.$.quantity": 5 } }
)

// Update all array elements ($[])
db.collection.updateOne(
  { _id: ObjectId("...") },
  { $inc: { "items.$[].quantity": 1 } }
)

// Update filtered array elements ($[identifier])
db.collection.updateOne(
  { _id: ObjectId("...") },
  { $set: { "items.$[elem].status": "shipped" } },
  { arrayFilters: [{ "elem.quantity": { $gte: 10 } }] }
)
```

---

## Delete Operations

### Delete One Document
```javascript
db.collection.deleteOne({ email: "john@example.com" })
```

### Delete Multiple Documents
```javascript
db.collection.deleteMany({ status: "inactive" })
```

### Delete All Documents
```javascript
db.collection.deleteMany({})
```

### Find and Delete
```javascript
// Returns deleted document
db.collection.findOneAndDelete(
  { email: "john@example.com" },
  { sort: { createdAt: -1 } }
)
```

---

## Common Patterns

### Find and Update
```javascript
// Returns original document by default
db.collection.findOneAndUpdate(
  { email: "john@example.com" },
  { $set: { status: "active" } }
)

// Return updated document
db.collection.findOneAndUpdate(
  { email: "john@example.com" },
  { $set: { status: "active" } },
  { returnDocument: "after" }
)
```

### Find and Replace
```javascript
db.collection.findOneAndReplace(
  { email: "john@example.com" },
  { name: "John", age: 31, email: "john@example.com" },
  { returnDocument: "after" }
)
```

### Bulk Write Operations
```javascript
db.collection.bulkWrite([
  {
    insertOne: {
      document: { name: "Alice", age: 25 }
    }
  },
  {
    updateOne: {
      filter: { name: "Bob" },
      update: { $set: { age: 36 } }
    }
  },
  {
    deleteOne: {
      filter: { name: "Charlie" }
    }
  }
], { ordered: false })
```

### Transactions
```javascript
const session = client.startSession()

try {
  await session.withTransaction(async () => {
    await db.collection1.insertOne({ ... }, { session })
    await db.collection2.updateOne({ ... }, { ... }, { session })
  })
} finally {
  await session.endSession()
}
```

---

## Query Operators Quick Reference

### Comparison
- `$eq` - Equal
- `$ne` - Not equal
- `$gt` - Greater than
- `$gte` - Greater than or equal
- `$lt` - Less than
- `$lte` - Less than or equal
- `$in` - In array
- `$nin` - Not in array

### Logical
- `$and` - AND condition
- `$or` - OR condition
- `$not` - NOT condition
- `$nor` - NOR condition

### Element
- `$exists` - Field exists
- `$type` - Field type

### Array
- `$all` - Contains all elements
- `$elemMatch` - Array element matches
- `$size` - Array size

### Examples
```javascript
// Comparison
db.collection.find({ age: { $gte: 18, $lt: 65 } })
db.collection.find({ status: { $in: ["active", "pending"] } })

// Logical
db.collection.find({
  $and: [
    { age: { $gte: 18 } },
    { status: "active" }
  ]
})

// Element
db.collection.find({ email: { $exists: true } })
db.collection.find({ age: { $type: "number" } })

// Array
db.collection.find({ tags: { $all: ["mongodb", "database"] } })
db.collection.find({ 
  items: { 
    $elemMatch: { 
      quantity: { $gt: 10 }, 
      price: { $lt: 100 } 
    } 
  } 
})
```

---

## Performance Tips

✅ **Use indexes** for frequently queried fields  
✅ **Use projection** to return only needed fields  
✅ **Use limit()** to restrict result size  
✅ **Use covered queries** (query + projection use same index)  
✅ **Avoid $where** and JavaScript expressions  
✅ **Use bulk operations** for multiple writes  
✅ **Use appropriate write concerns** for your use case  

---

**Quick Links:**
- [Query Operators Cheatsheet](./query-operators-cheatsheet.md)
- [Aggregation Cheatsheet](./aggregation-cheatsheet.md)
- [Indexing Cheatsheet](./indexing-cheatsheet.md)

