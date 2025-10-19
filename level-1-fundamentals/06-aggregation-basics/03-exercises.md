# 📝 Aggregation Basics - Bài Tập

Bài tập tự luyện để kiểm tra hiểu biết về aggregation.

---

## 📌 Bài Tập 1: Basic Aggregation

### Yêu Cầu
Sử dụng $match, $group, $sort.

### Bài Tập

```javascript
// Sample data:
// { name: 'Laptop', category: 'electronics', price: 1000 }
// { name: 'Mouse', category: 'electronics', price: 50 }
// { name: 'Desk', category: 'furniture', price: 300 }
// { name: 'Chair', category: 'furniture', price: 150 }

// Queries:
// 1. Find all electronics
// 2. Group by category, sum prices
// 3. Sort by total price descending
// 4. Limit to top 2 categories

// Expected:
// - 2 electronics
// - electronics: $1050, furniture: $450
// - electronics first
// - 2 results
```

### Gợi Ý Giải Quyết

```javascript
// 1. $match
const matched = await collection.aggregate([
  { $match: { category: 'electronics' } }
]).toArray();

// 2. $group
const grouped = await collection.aggregate([
  {
    $group: {
      _id: '$category',
      total: { $sum: '$price' }
    }
  }
]).toArray();

// 3. $sort
const sorted = await collection.aggregate([
  {
    $group: {
      _id: '$category',
      total: { $sum: '$price' }
    }
  },
  { $sort: { total: -1 } }
]).toArray();

// 4. $limit
const limited = await collection.aggregate([
  {
    $group: {
      _id: '$category',
      total: { $sum: '$price' }
    }
  },
  { $sort: { total: -1 } },
  { $limit: 2 }
]).toArray();
```

---

## 📌 Bài Tập 2: Aggregation Operators

### Yêu Cầu
Sử dụng $sum, $avg, $min, $max.

### Bài Tập

```javascript
// Queries:
// 1. Total price of all products
// 2. Average price by category
// 3. Min and max price by category
// 4. Count products by category

// Expected:
// - Total: $1500
// - electronics: avg $525, furniture: avg $225
// - electronics: min $50, max $1000
// - electronics: 2, furniture: 2
```

### Gợi Ý Giải Quyết

```javascript
// 1. $sum
const total = await collection.aggregate([
  {
    $group: {
      _id: null,
      total: { $sum: '$price' }
    }
  }
]).toArray();

// 2. $avg
const avg = await collection.aggregate([
  {
    $group: {
      _id: '$category',
      avgPrice: { $avg: '$price' }
    }
  }
]).toArray();

// 3. $min, $max
const minMax = await collection.aggregate([
  {
    $group: {
      _id: '$category',
      minPrice: { $min: '$price' },
      maxPrice: { $max: '$price' }
    }
  }
]).toArray();

// 4. Count
const count = await collection.aggregate([
  {
    $group: {
      _id: '$category',
      count: { $sum: 1 }
    }
  }
]).toArray();
```

---

## 📌 Bài Tập 3: Array Operators

### Yêu Cầu
Sử dụng $push và $addToSet.

### Bài Tập

```javascript
// Queries:
// 1. Collect all product names by category ($push)
// 2. Collect unique tags by category ($addToSet)

// Expected:
// - electronics: [Laptop, Mouse, Monitor]
// - furniture: [Desk, Chair]
// - Unique tags collected
```

### Gợi Ý Giải Quyết

```javascript
// 1. $push
const push = await collection.aggregate([
  {
    $group: {
      _id: '$category',
      items: { $push: '$name' }
    }
  }
]).toArray();

// 2. $addToSet
const addToSet = await collection.aggregate([
  {
    $group: {
      _id: '$category',
      uniqueTags: { $addToSet: '$tag' }
    }
  }
]).toArray();
```

---

## 📌 Bài Tập 4: Complex Pipelines

### Yêu Cầu
Kết hợp nhiều stages.

### Bài Tập

```javascript
// Pipeline:
// 1. Match category = 'electronics'
// 2. Group by category, calculate total value (price * quantity)
// 3. Sort by total value descending
// 4. Limit to 1

// Expected:
// - Only electronics
// - Total value calculated
// - Sorted
// - 1 result
```

### Gợi Ý Giải Quyết

```javascript
const result = await collection.aggregate([
  { $match: { category: 'electronics' } },
  {
    $group: {
      _id: '$category',
      totalValue: { $sum: { $multiply: ['$price', '$quantity'] } }
    }
  },
  { $sort: { totalValue: -1 } },
  { $limit: 1 }
]).toArray();
```

---

## 📌 Bài Tập 5: $project Stage

### Yêu Cầu
Sử dụng $project để transform fields.

### Bài Tập

```javascript
// Queries:
// 1. Select only name and price
// 2. Calculate value (price * quantity)
// 3. Rename fields (name → productName)
// 4. Exclude _id

// Expected:
// - Only selected fields
// - Value calculated
// - Fields renamed
// - No _id
```

### Gợi Ý Giải Quyết

```javascript
// 1. Select fields
const select = await collection.aggregate([
  { $project: { name: 1, price: 1, _id: 0 } }
]).toArray();

// 2. Calculate
const calc = await collection.aggregate([
  {
    $project: {
      name: 1,
      price: 1,
      quantity: 1,
      value: { $multiply: ['$price', '$quantity'] }
    }
  }
]).toArray();

// 3. Rename
const rename = await collection.aggregate([
  {
    $project: {
      productName: '$name',
      productPrice: '$price',
      _id: 0
    }
  }
]).toArray();
```

---

## 📌 Bài Tập 6: Coding Challenge

### Yêu Cầu
Viết AggregationBuilder class.

### Challenge

```javascript
// Create AggregationBuilder class with:
// 1. match(filter)
// 2. group(groupBy, aggregations)
// 3. sort(field, order)
// 4. limit(n)
// 5. project(fields)
// 6. build() - return pipeline
// 7. execute(collection) - execute pipeline

// Usage:
// const agg = new AggregationBuilder()
//   .match({ category: 'electronics' })
//   .group('category', { total: { $sum: '$price' } })
//   .sort('total', -1)
//   .limit(5)
//   .execute(collection);
```

### Gợi Ý Giải Quyết

```javascript
class AggregationBuilder {
  constructor() {
    this.pipeline = [];
  }

  match(filter) {
    this.pipeline.push({ $match: filter });
    return this;
  }

  group(groupBy, aggregations) {
    this.pipeline.push({
      $group: { _id: `$${groupBy}`, ...aggregations }
    });
    return this;
  }

  sort(field, order) {
    this.pipeline.push({ $sort: { [field]: order } });
    return this;
  }

  limit(n) {
    this.pipeline.push({ $limit: n });
    return this;
  }

  project(fields) {
    this.pipeline.push({ $project: fields });
    return this;
  }

  build() {
    return this.pipeline;
  }

  async execute(collection) {
    return await collection.aggregate(this.pipeline).toArray();
  }
}
```

---

## ✅ Checklist Bài Tập

- [ ] Hoàn thành Bài Tập 1: Basic Aggregation
- [ ] Hoàn thành Bài Tập 2: Aggregation Operators
- [ ] Hoàn thành Bài Tập 3: Array Operators
- [ ] Hoàn thành Bài Tập 4: Complex Pipelines
- [ ] Hoàn thành Bài Tập 5: $project Stage
- [ ] Hoàn thành Bài Tập 6: Coding Challenge

---

## 💡 Key Takeaways

✅ Aggregation pipeline  
✅ $match, $group, $sort stages  
✅ Accumulator operators  
✅ Array operators  
✅ $project stage  
✅ Complex pipelines  

---

**Bạn đã hoàn thành bài tập! Hãy tiếp tục với Capstone Projects. 🚀**

