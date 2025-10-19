# MongoDB Query Operators Cheatsheet

## 📋 Table of Contents
- [Comparison Operators](#comparison-operators)
- [Logical Operators](#logical-operators)
- [Element Operators](#element-operators)
- [Evaluation Operators](#evaluation-operators)
- [Array Operators](#array-operators)
- [Bitwise Operators](#bitwise-operators)
- [Geospatial Operators](#geospatial-operators)

---

## Comparison Operators

### $eq (Equal)
```javascript
// Find documents where age equals 30
db.users.find({ age: { $eq: 30 } })
// Shorthand
db.users.find({ age: 30 })
```

### $ne (Not Equal)
```javascript
// Find documents where status is not "inactive"
db.users.find({ status: { $ne: "inactive" } })
```

### $gt (Greater Than)
```javascript
// Find documents where age is greater than 18
db.users.find({ age: { $gt: 18 } })
```

### $gte (Greater Than or Equal)
```javascript
// Find documents where age is 18 or older
db.users.find({ age: { $gte: 18 } })
```

### $lt (Less Than)
```javascript
// Find documents where price is less than 100
db.products.find({ price: { $lt: 100 } })
```

### $lte (Less Than or Equal)
```javascript
// Find documents where stock is 10 or less
db.products.find({ stock: { $lte: 10 } })
```

### $in (In Array)
```javascript
// Find documents where status is "active" or "pending"
db.users.find({ status: { $in: ["active", "pending"] } })

// Find documents where age is 25, 30, or 35
db.users.find({ age: { $in: [25, 30, 35] } })
```

### $nin (Not In Array)
```javascript
// Find documents where status is not "inactive" or "deleted"
db.users.find({ status: { $nin: ["inactive", "deleted"] } })
```

---

## Logical Operators

### $and (AND)
```javascript
// Find documents where age >= 18 AND status is "active"
db.users.find({
  $and: [
    { age: { $gte: 18 } },
    { status: "active" }
  ]
})

// Implicit AND (shorthand)
db.users.find({ age: { $gte: 18 }, status: "active" })
```

### $or (OR)
```javascript
// Find documents where age < 18 OR age > 65
db.users.find({
  $or: [
    { age: { $lt: 18 } },
    { age: { $gt: 65 } }
  ]
})
```

### $not (NOT)
```javascript
// Find documents where age is NOT greater than 30
db.users.find({ age: { $not: { $gt: 30 } } })

// Find documents where name does NOT match pattern
db.users.find({ name: { $not: /^A/ } })
```

### $nor (NOR)
```javascript
// Find documents where age is NOT < 18 AND status is NOT "inactive"
db.users.find({
  $nor: [
    { age: { $lt: 18 } },
    { status: "inactive" }
  ]
})
```

---

## Element Operators

### $exists (Field Exists)
```javascript
// Find documents that have an email field
db.users.find({ email: { $exists: true } })

// Find documents that don't have a phone field
db.users.find({ phone: { $exists: false } })
```

### $type (Field Type)
```javascript
// Find documents where age is a number
db.users.find({ age: { $type: "number" } })

// Find documents where age is a string
db.users.find({ age: { $type: "string" } })

// Multiple types
db.users.find({ age: { $type: ["number", "string"] } })
```

**Common BSON Types:**
- `"double"` (1)
- `"string"` (2)
- `"object"` (3)
- `"array"` (4)
- `"binData"` (5)
- `"objectId"` (7)
- `"bool"` (8)
- `"date"` (9)
- `"null"` (10)
- `"int"` (16)
- `"long"` (18)
- `"decimal"` (19)

---

## Evaluation Operators

### $regex (Regular Expression)
```javascript
// Find documents where name starts with "John"
db.users.find({ name: { $regex: /^John/ } })

// Case-insensitive search
db.users.find({ name: { $regex: /john/i } })

// String syntax
db.users.find({ name: { $regex: "^John", $options: "i" } })
```

### $text (Text Search)
```javascript
// Text search (requires text index)
db.articles.find({ $text: { $search: "mongodb database" } })

// Exact phrase search
db.articles.find({ $text: { $search: "\"mongodb database\"" } })

// Exclude words
db.articles.find({ $text: { $search: "mongodb -sql" } })

// With score
db.articles.find(
  { $text: { $search: "mongodb" } },
  { score: { $meta: "textScore" } }
).sort({ score: { $meta: "textScore" } })
```

### $mod (Modulo)
```javascript
// Find documents where age % 5 equals 0
db.users.find({ age: { $mod: [5, 0] } })

// Find even numbers
db.numbers.find({ value: { $mod: [2, 0] } })
```

### $expr (Expression)
```javascript
// Compare two fields
db.products.find({
  $expr: { $gt: ["$price", "$cost"] }
})

// Complex expression
db.orders.find({
  $expr: {
    $gt: [
      { $multiply: ["$quantity", "$price"] },
      1000
    ]
  }
})
```

### $jsonSchema (JSON Schema Validation)
```javascript
db.users.find({
  $jsonSchema: {
    required: ["name", "email"],
    properties: {
      name: { bsonType: "string" },
      email: { bsonType: "string" },
      age: { bsonType: "int", minimum: 0 }
    }
  }
})
```

---

## Array Operators

### $all (All Elements)
```javascript
// Find documents where tags contains both "mongodb" and "database"
db.articles.find({ tags: { $all: ["mongodb", "database"] } })
```

### $elemMatch (Element Match)
```javascript
// Find documents with at least one item matching both conditions
db.orders.find({
  items: {
    $elemMatch: {
      quantity: { $gt: 10 },
      price: { $lt: 100 }
    }
  }
})

// Nested array
db.users.find({
  "addresses": {
    $elemMatch: {
      city: "New York",
      type: "home"
    }
  }
})
```

### $size (Array Size)
```javascript
// Find documents where tags array has exactly 3 elements
db.articles.find({ tags: { $size: 3 } })

// Note: $size doesn't support ranges, use this instead:
db.articles.find({ tags: { $exists: true }, $expr: { $gte: [{ $size: "$tags" }, 3] } })
```

---

## Bitwise Operators

### $bitsAllSet
```javascript
// Find documents where all specified bits are set
db.numbers.find({ flags: { $bitsAllSet: [1, 5] } })
```

### $bitsAnySet
```javascript
// Find documents where any specified bit is set
db.numbers.find({ flags: { $bitsAnySet: [1, 5] } })
```

### $bitsAllClear
```javascript
// Find documents where all specified bits are clear
db.numbers.find({ flags: { $bitsAllClear: [1, 5] } })
```

### $bitsAnyClear
```javascript
// Find documents where any specified bit is clear
db.numbers.find({ flags: { $bitsAnyClear: [1, 5] } })
```

---

## Geospatial Operators

### $geoWithin (Within Geometry)
```javascript
// Find locations within a polygon
db.places.find({
  location: {
    $geoWithin: {
      $geometry: {
        type: "Polygon",
        coordinates: [[
          [0, 0], [3, 6], [6, 1], [0, 0]
        ]]
      }
    }
  }
})

// Within a circle
db.places.find({
  location: {
    $geoWithin: {
      $centerSphere: [[longitude, latitude], radiusInRadians]
    }
  }
})
```

### $geoIntersects (Intersects)
```javascript
// Find geometries that intersect
db.places.find({
  location: {
    $geoIntersects: {
      $geometry: {
        type: "LineString",
        coordinates: [[0, 0], [10, 10]]
      }
    }
  }
})
```

### $near (Near Point)
```javascript
// Find locations near a point (requires 2dsphere index)
db.places.find({
  location: {
    $near: {
      $geometry: {
        type: "Point",
        coordinates: [longitude, latitude]
      },
      $maxDistance: 5000,  // meters
      $minDistance: 1000
    }
  }
})
```

### $nearSphere (Near Point on Sphere)
```javascript
// Similar to $near but calculates distances using spherical geometry
db.places.find({
  location: {
    $nearSphere: {
      $geometry: {
        type: "Point",
        coordinates: [longitude, latitude]
      },
      $maxDistance: 5000
    }
  }
})
```

---

## Complex Query Examples

### Combining Multiple Operators
```javascript
// Complex user query
db.users.find({
  $and: [
    { age: { $gte: 18, $lte: 65 } },
    { status: { $in: ["active", "pending"] } },
    { email: { $exists: true } },
    {
      $or: [
        { role: "admin" },
        { verified: true }
      ]
    }
  ]
})
```

### Nested Document Query
```javascript
// Query nested fields
db.users.find({
  "address.city": "New York",
  "address.zipCode": { $regex: /^100/ }
})
```

### Array of Objects Query
```javascript
// Query array of objects
db.orders.find({
  "items.productId": "ABC123",
  "items.quantity": { $gte: 5 }
})

// With $elemMatch for multiple conditions on same element
db.orders.find({
  items: {
    $elemMatch: {
      productId: "ABC123",
      quantity: { $gte: 5 }
    }
  }
})
```

### Date Range Query
```javascript
// Find documents created in the last 7 days
const sevenDaysAgo = new Date()
sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

db.articles.find({
  createdAt: { $gte: sevenDaysAgo }
})

// Date range
db.articles.find({
  createdAt: {
    $gte: new Date("2024-01-01"),
    $lt: new Date("2024-12-31")
  }
})
```

---

## Performance Tips

✅ **Use indexes** for fields in query conditions  
✅ **Put most selective conditions first** in $and  
✅ **Use covered queries** when possible  
✅ **Avoid $where** and JavaScript evaluation  
✅ **Use $in instead of multiple $or** when possible  
✅ **Use $elemMatch** for complex array queries  
✅ **Create text indexes** for $text searches  
✅ **Create geospatial indexes** for location queries  

---

**Quick Links:**
- [CRUD Cheatsheet](./crud-cheatsheet.md)
- [Aggregation Cheatsheet](./aggregation-cheatsheet.md)
- [Indexing Cheatsheet](./indexing-cheatsheet.md)

