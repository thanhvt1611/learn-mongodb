# MongoDB Aggregation Pipeline Cheatsheet

## 📋 Table of Contents
- [Pipeline Stages](#pipeline-stages)
- [Aggregation Operators](#aggregation-operators)
- [Common Patterns](#common-patterns)
- [Performance Tips](#performance-tips)

---

## Pipeline Stages

### $match (Filter Documents)
```javascript
// Filter documents (like find())
db.orders.aggregate([
  { $match: { status: "completed", total: { $gte: 100 } } }
])

// Use early in pipeline for performance
db.orders.aggregate([
  { $match: { createdAt: { $gte: new Date("2024-01-01") } } },
  // ... other stages
])
```

### $project (Select/Transform Fields)
```javascript
// Include/exclude fields
db.users.aggregate([
  {
    $project: {
      name: 1,
      email: 1,
      _id: 0
    }
  }
])

// Computed fields
db.orders.aggregate([
  {
    $project: {
      orderId: 1,
      total: 1,
      tax: { $multiply: ["$total", 0.08] },
      grandTotal: { $add: ["$total", { $multiply: ["$total", 0.08] }] }
    }
  }
])
```

### $group (Group and Aggregate)
```javascript
// Group by field
db.orders.aggregate([
  {
    $group: {
      _id: "$status",
      count: { $sum: 1 },
      totalAmount: { $sum: "$total" },
      avgAmount: { $avg: "$total" }
    }
  }
])

// Group by multiple fields
db.orders.aggregate([
  {
    $group: {
      _id: {
        year: { $year: "$createdAt" },
        month: { $month: "$createdAt" }
      },
      revenue: { $sum: "$total" },
      orders: { $sum: 1 }
    }
  }
])

// Group all documents
db.orders.aggregate([
  {
    $group: {
      _id: null,
      totalRevenue: { $sum: "$total" },
      avgOrder: { $avg: "$total" },
      maxOrder: { $max: "$total" },
      minOrder: { $min: "$total" }
    }
  }
])
```

### $sort (Sort Documents)
```javascript
// Sort ascending
db.products.aggregate([
  { $sort: { price: 1 } }
])

// Sort descending
db.products.aggregate([
  { $sort: { createdAt: -1 } }
])

// Multiple fields
db.products.aggregate([
  { $sort: { category: 1, price: -1 } }
])
```

### $limit (Limit Results)
```javascript
// Get top 10
db.products.aggregate([
  { $sort: { sales: -1 } },
  { $limit: 10 }
])
```

### $skip (Skip Documents)
```javascript
// Pagination
const page = 2
const perPage = 20

db.products.aggregate([
  { $skip: (page - 1) * perPage },
  { $limit: perPage }
])
```

### $unwind (Deconstruct Array)
```javascript
// Unwind array field
db.orders.aggregate([
  { $unwind: "$items" }
])

// Preserve null and empty arrays
db.orders.aggregate([
  {
    $unwind: {
      path: "$items",
      preserveNullAndEmptyArrays: true
    }
  }
])

// With array index
db.orders.aggregate([
  {
    $unwind: {
      path: "$items",
      includeArrayIndex: "itemIndex"
    }
  }
])
```

### $lookup (Join Collections)
```javascript
// Simple lookup
db.orders.aggregate([
  {
    $lookup: {
      from: "users",
      localField: "userId",
      foreignField: "_id",
      as: "user"
    }
  }
])

// Unwind result
db.orders.aggregate([
  {
    $lookup: {
      from: "users",
      localField: "userId",
      foreignField: "_id",
      as: "user"
    }
  },
  { $unwind: "$user" }
])

// Pipeline lookup (advanced)
db.orders.aggregate([
  {
    $lookup: {
      from: "products",
      let: { orderItems: "$items" },
      pipeline: [
        {
          $match: {
            $expr: {
              $in: ["$_id", "$$orderItems.productId"]
            }
          }
        }
      ],
      as: "productDetails"
    }
  }
])
```

### $addFields (Add New Fields)
```javascript
// Add computed fields
db.orders.aggregate([
  {
    $addFields: {
      tax: { $multiply: ["$subtotal", 0.08] },
      total: {
        $add: [
          "$subtotal",
          { $multiply: ["$subtotal", 0.08] }
        ]
      }
    }
  }
])
```

### $replaceRoot (Replace Document Root)
```javascript
// Promote nested document
db.users.aggregate([
  {
    $replaceRoot: {
      newRoot: "$profile"
    }
  }
])

// Merge fields
db.users.aggregate([
  {
    $replaceRoot: {
      newRoot: {
        $mergeObjects: ["$profile", "$$ROOT"]
      }
    }
  }
])
```

### $facet (Multiple Pipelines)
```javascript
// Run multiple aggregations
db.products.aggregate([
  {
    $facet: {
      categoryCounts: [
        { $group: { _id: "$category", count: { $sum: 1 } } }
      ],
      priceStats: [
        {
          $group: {
            _id: null,
            avgPrice: { $avg: "$price" },
            maxPrice: { $max: "$price" },
            minPrice: { $min: "$price" }
          }
        }
      ],
      topProducts: [
        { $sort: { sales: -1 } },
        { $limit: 10 }
      ]
    }
  }
])
```

### $bucket (Categorize into Buckets)
```javascript
// Age groups
db.users.aggregate([
  {
    $bucket: {
      groupBy: "$age",
      boundaries: [0, 18, 30, 50, 100],
      default: "Other",
      output: {
        count: { $sum: 1 },
        users: { $push: "$name" }
      }
    }
  }
])
```

### $bucketAuto (Auto Buckets)
```javascript
// Automatically create buckets
db.products.aggregate([
  {
    $bucketAuto: {
      groupBy: "$price",
      buckets: 5,
      output: {
        count: { $sum: 1 },
        avgPrice: { $avg: "$price" }
      }
    }
  }
])
```

### $count (Count Documents)
```javascript
// Count documents in pipeline
db.orders.aggregate([
  { $match: { status: "completed" } },
  { $count: "totalOrders" }
])
```

### $out (Write to Collection)
```javascript
// Write results to new collection
db.orders.aggregate([
  { $match: { status: "completed" } },
  { $group: { _id: "$userId", totalSpent: { $sum: "$total" } } },
  { $out: "userSpending" }
])
```

### $merge (Merge to Collection)
```javascript
// Merge results into existing collection
db.orders.aggregate([
  { $group: { _id: "$userId", totalOrders: { $sum: 1 } } },
  {
    $merge: {
      into: "users",
      on: "_id",
      whenMatched: "merge",
      whenNotMatched: "discard"
    }
  }
])
```

---

## Aggregation Operators

### Arithmetic Operators
```javascript
{
  $add: ["$price", "$tax"],           // Addition
  $subtract: ["$total", "$discount"], // Subtraction
  $multiply: ["$price", "$quantity"], // Multiplication
  $divide: ["$total", "$quantity"],   // Division
  $mod: ["$value", 10],               // Modulo
  $abs: "$balance",                   // Absolute value
  $ceil: "$price",                    // Round up
  $floor: "$price",                   // Round down
  $round: ["$price", 2],              // Round to decimals
  $pow: ["$base", "$exponent"],       // Power
  $sqrt: "$area"                      // Square root
}
```

### String Operators
```javascript
{
  $concat: ["$firstName", " ", "$lastName"],  // Concatenate
  $substr: ["$name", 0, 5],                   // Substring
  $toLower: "$email",                         // To lowercase
  $toUpper: "$name",                          // To uppercase
  $trim: { input: "$name" },                  // Trim whitespace
  $split: ["$fullName", " "],                 // Split string
  $strLenCP: "$name",                         // String length
  $indexOfCP: ["$email", "@"]                 // Index of substring
}
```

### Date Operators
```javascript
{
  $year: "$createdAt",                        // Extract year
  $month: "$createdAt",                       // Extract month
  $dayOfMonth: "$createdAt",                  // Extract day
  $hour: "$createdAt",                        // Extract hour
  $minute: "$createdAt",                      // Extract minute
  $second: "$createdAt",                      // Extract second
  $dayOfWeek: "$createdAt",                   // Day of week (1-7)
  $dayOfYear: "$createdAt",                   // Day of year
  $week: "$createdAt",                        // Week number
  $dateToString: {                            // Format date
    format: "%Y-%m-%d",
    date: "$createdAt"
  },
  $dateDiff: {                                // Date difference
    startDate: "$startDate",
    endDate: "$endDate",
    unit: "day"
  }
}
```

### Conditional Operators
```javascript
{
  // If-then-else
  $cond: {
    if: { $gte: ["$age", 18] },
    then: "adult",
    else: "minor"
  },
  
  // Switch-case
  $switch: {
    branches: [
      { case: { $lt: ["$score", 60] }, then: "F" },
      { case: { $lt: ["$score", 70] }, then: "D" },
      { case: { $lt: ["$score", 80] }, then: "C" },
      { case: { $lt: ["$score", 90] }, then: "B" }
    ],
    default: "A"
  },
  
  // If null
  $ifNull: ["$phone", "N/A"]
}
```

### Array Operators
```javascript
{
  $size: "$tags",                             // Array size
  $arrayElemAt: ["$items", 0],                // Get element at index
  $slice: ["$items", 5],                      // First N elements
  $concatArrays: ["$tags", "$categories"],    // Concatenate arrays
  $filter: {                                  // Filter array
    input: "$items",
    as: "item",
    cond: { $gte: ["$$item.quantity", 10] }
  },
  $map: {                                     // Transform array
    input: "$items",
    as: "item",
    in: { $multiply: ["$$item.price", "$$item.quantity"] }
  },
  $reduce: {                                  // Reduce array
    input: "$items",
    initialValue: 0,
    in: { $add: ["$$value", "$$this.total"] }
  },
  $in: ["mongodb", "$tags"],                  // Element in array
  $indexOfArray: ["$tags", "mongodb"]         // Index of element
}
```

### Accumulator Operators (in $group)
```javascript
{
  $sum: 1,                    // Count
  $sum: "$amount",            // Sum field
  $avg: "$price",             // Average
  $min: "$price",             // Minimum
  $max: "$price",             // Maximum
  $first: "$name",            // First value
  $last: "$name",             // Last value
  $push: "$item",             // Push to array
  $addToSet: "$category",     // Add unique to array
  $stdDevPop: "$score",       // Standard deviation (population)
  $stdDevSamp: "$score"       // Standard deviation (sample)
}
```

---

## Common Patterns

### Top N per Group
```javascript
// Top 3 products per category
db.products.aggregate([
  { $sort: { category: 1, sales: -1 } },
  {
    $group: {
      _id: "$category",
      products: { $push: "$$ROOT" }
    }
  },
  {
    $project: {
      topProducts: { $slice: ["$products", 3] }
    }
  }
])
```

### Running Total
```javascript
// Cumulative sales
db.sales.aggregate([
  { $sort: { date: 1 } },
  {
    $group: {
      _id: null,
      sales: { $push: { date: "$date", amount: "$amount" } }
    }
  },
  {
    $project: {
      sales: {
        $reduce: {
          input: "$sales",
          initialValue: { total: 0, results: [] },
          in: {
            total: { $add: ["$$value.total", "$$this.amount"] },
            results: {
              $concatArrays: [
                "$$value.results",
                [{
                  date: "$$this.date",
                  amount: "$$this.amount",
                  cumulative: { $add: ["$$value.total", "$$this.amount"] }
                }]
              ]
            }
          }
        }
      }
    }
  }
])
```

### Pivot Data
```javascript
// Pivot sales by month
db.sales.aggregate([
  {
    $group: {
      _id: {
        product: "$product",
        month: { $month: "$date" }
      },
      total: { $sum: "$amount" }
    }
  },
  {
    $group: {
      _id: "$_id.product",
      sales: {
        $push: {
          month: "$_id.month",
          total: "$total"
        }
      }
    }
  }
])
```

---

## Performance Tips

✅ **Use $match early** to filter documents  
✅ **Use indexes** for $match and $sort stages  
✅ **Limit fields** with $project early  
✅ **Use $limit** after $sort for top-N queries  
✅ **Avoid $lookup** on large collections  
✅ **Use allowDiskUse** for large datasets  
✅ **Monitor with explain()** to optimize  

```javascript
// Enable disk use for large aggregations
db.collection.aggregate([...], { allowDiskUse: true })

// Explain aggregation
db.collection.explain("executionStats").aggregate([...])
```

---

**Quick Links:**
- [CRUD Cheatsheet](./crud-cheatsheet.md)
- [Query Operators Cheatsheet](./query-operators-cheatsheet.md)
- [Indexing Cheatsheet](./indexing-cheatsheet.md)

