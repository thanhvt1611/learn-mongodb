# 📝 Querying & Filtering - Bài Tập

Bài tập tự luyện để kiểm tra hiểu biết về querying và filtering.

---

## 📌 Bài Tập 1: Comparison Operators

### Yêu Cầu
Sử dụng comparison operators để filter dữ liệu.

### Bài Tập

```javascript
// Sample data:
// { name: 'John', age: 30, salary: 50000 }
// { name: 'Jane', age: 25, salary: 45000 }
// { name: 'Bob', age: 35, salary: 60000 }
// { name: 'Alice', age: 28, salary: 48000 }

// Queries:
// 1. Find users with age = 30
// 2. Find users with age ≠ 30
// 3. Find users with age > 30
// 4. Find users with salary ≤ 50000
// 5. Find users with age in [25, 30, 35]

// Expected:
// 1. 1 user (John)
// 2. 3 users
// 3. 2 users (Bob, Alice)
// 4. 3 users
// 5. 3 users
```

### Gợi Ý Giải Quyết

```javascript
// 1. $eq
const eq = await collection.find({ age: { $eq: 30 } }).toArray();

// 2. $ne
const ne = await collection.find({ age: { $ne: 30 } }).toArray();

// 3. $gt
const gt = await collection.find({ age: { $gt: 30 } }).toArray();

// 4. $lte
const lte = await collection.find({ salary: { $lte: 50000 } }).toArray();

// 5. $in
const in_op = await collection.find({ age: { $in: [25, 30, 35] } }).toArray();
```

---

## 📌 Bài Tập 2: Logical Operators

### Yêu Cầu
Kết hợp nhiều conditions với logical operators.

### Bài Tập

```javascript
// Queries:
// 1. Find users with age > 25 AND age < 35
// 2. Find users with age < 25 OR age > 35
// 3. Find users with NOT (age > 30)
// 4. Find users with status = 'active' AND age >= 30
// 5. Find users with role = 'admin' OR role = 'manager'

// Expected:
// 1. 3 users (Jane, Alice, John)
// 2. 1 user (Bob)
// 3. 3 users
// 4. 2 users
// 5. 2 users
```

### Gợi Ý Giải Quyết

```javascript
// 1. Implicit $and
const and1 = await collection.find({ age: { $gt: 25, $lt: 35 } }).toArray();

// 2. $or
const or = await collection.find({
  $or: [{ age: { $lt: 25 } }, { age: { $gt: 35 } }]
}).toArray();

// 3. $not
const not = await collection.find({ age: { $not: { $gt: 30 } } }).toArray();

// 4. Implicit $and
const and2 = await collection.find({
  status: 'active',
  age: { $gte: 30 }
}).toArray();

// 5. $in
const in_op = await collection.find({
  role: { $in: ['admin', 'manager'] }
}).toArray();
```

---

## 📌 Bài Tập 3: Array Operators

### Yêu Cầu
Sử dụng array operators để filter array fields.

### Bài Tập

```javascript
// Sample data:
// { name: 'John', tags: ['developer', 'mongodb'] }
// { name: 'Jane', tags: ['designer', 'ui'] }
// { name: 'Bob', tags: ['developer', 'python', 'nodejs'] }

// Queries:
// 1. Find users with 'developer' tag
// 2. Find users with 'mongodb' OR 'nodejs' tag
// 3. Find users with exactly 2 tags
// 4. Find users with both 'developer' AND 'python' tags
// 5. Find users with 'dev' in any tag

// Expected:
// 1. 2 users (John, Bob)
// 2. 2 users (John, Bob)
// 3. 2 users (John, Jane)
// 4. 1 user (Bob)
// 5. 2 users (John, Bob)
```

### Gợi Ý Giải Quyết

```javascript
// 1. $in
const in1 = await collection.find({ tags: { $in: ['developer'] } }).toArray();

// 2. $in
const in2 = await collection.find({ tags: { $in: ['mongodb', 'nodejs'] } }).toArray();

// 3. $size
const size = await collection.find({ tags: { $size: 2 } }).toArray();

// 4. $all
const all = await collection.find({ tags: { $all: ['developer', 'python'] } }).toArray();

// 5. $elemMatch
const elemMatch = await collection.find({
  tags: { $elemMatch: { $regex: 'dev' } }
}).toArray();
```

---

## 📌 Bài Tập 4: Cursor Methods

### Yêu Cầu
Sử dụng cursor methods để sắp xếp, giới hạn, và chiếu dữ liệu.

### Bài Tập

```javascript
// Queries:
// 1. Get first 3 users
// 2. Skip first 2 users, get next 2
// 3. Sort users by age (ascending)
// 4. Sort users by age (descending)
// 5. Get only name and age fields
// 6. Count users with status = 'active'

// Expected:
// 1. 3 users
// 2. 2 users
// 3. Sorted by age ascending
// 4. Sorted by age descending
// 5. Only name and age
// 6. Count number
```

### Gợi Ý Giải Quyết

```javascript
// 1. limit
const limit = await collection.find({}).limit(3).toArray();

// 2. skip + limit
const page = await collection.find({}).skip(2).limit(2).toArray();

// 3. sort ascending
const sortAsc = await collection.find({}).sort({ age: 1 }).toArray();

// 4. sort descending
const sortDesc = await collection.find({}).sort({ age: -1 }).toArray();

// 5. project
const project = await collection.find({}).project({ name: 1, age: 1, _id: 0 }).toArray();

// 6. countDocuments
const count = await collection.countDocuments({ status: 'active' });
```

---

## 📌 Bài Tập 5: Complex Queries

### Yêu Cầu
Kết hợp nhiều operators và cursor methods.

### Bài Tập

```javascript
// Queries:
// 1. Find active users aged 25-35, sorted by age, limit 5
// 2. Find users with 'developer' tag, salary > 50000, sorted by salary desc
// 3. Find users with status in [active, pending], skip 2, limit 3
// 4. Find users with age > 30 OR role = 'manager', project name only
// 5. Find users with 'mongodb' tag, count total

// Expected:
// 1. Active users 25-35 sorted
// 2. Developers earning > 50000
// 3. Paginated results
// 4. Names only
// 5. Total count
```

### Gợi Ý Giải Quyết

```javascript
// 1. Complex query with cursor methods
const q1 = await collection.find({
  status: 'active',
  age: { $gte: 25, $lte: 35 }
})
  .sort({ age: 1 })
  .limit(5)
  .toArray();

// 2. Multiple conditions
const q2 = await collection.find({
  tags: { $in: ['developer'] },
  salary: { $gt: 50000 }
})
  .sort({ salary: -1 })
  .toArray();

// 3. Pagination
const q3 = await collection.find({
  status: { $in: ['active', 'pending'] }
})
  .skip(2)
  .limit(3)
  .toArray();

// 4. $or with projection
const q4 = await collection.find({
  $or: [{ age: { $gt: 30 } }, { role: 'manager' }]
})
  .project({ name: 1, _id: 0 })
  .toArray();

// 5. Count with filter
const q5 = await collection.countDocuments({
  tags: { $in: ['mongodb'] }
});
```

---

## 📌 Bài Tập 6: Coding Challenge

### Yêu Cầu
Viết QueryBuilder class.

### Challenge

```javascript
// Create QueryBuilder class with:
// 1. filter(field, operator, value)
// 2. and(field, operator, value)
// 3. or(field, operator, value)
// 4. limit(n)
// 5. skip(n)
// 6. sort(field, order)
// 7. project(fields)
// 8. build() - return query object
// 9. execute(collection) - execute query

// Usage:
// const query = new QueryBuilder()
//   .filter('age', '$gt', 25)
//   .and('status', '$eq', 'active')
//   .sort('age', 1)
//   .limit(10)
//   .execute(collection);
```

### Gợi Ý Giải Quyết

```javascript
class QueryBuilder {
  constructor() {
    this.query = {};
    this.options = {};
  }

  filter(field, operator, value) {
    this.query[field] = { [operator]: value };
    return this;
  }

  and(field, operator, value) {
    if (!this.query.$and) this.query.$and = [];
    this.query.$and.push({ [field]: { [operator]: value } });
    return this;
  }

  or(field, operator, value) {
    if (!this.query.$or) this.query.$or = [];
    this.query.$or.push({ [field]: { [operator]: value } });
    return this;
  }

  limit(n) {
    this.options.limit = n;
    return this;
  }

  skip(n) {
    this.options.skip = n;
    return this;
  }

  sort(field, order) {
    this.options.sort = { [field]: order };
    return this;
  }

  project(fields) {
    this.options.project = fields;
    return this;
  }

  build() {
    return { query: this.query, options: this.options };
  }

  async execute(collection) {
    let cursor = collection.find(this.query);
    if (this.options.sort) cursor = cursor.sort(this.options.sort);
    if (this.options.skip) cursor = cursor.skip(this.options.skip);
    if (this.options.limit) cursor = cursor.limit(this.options.limit);
    if (this.options.project) cursor = cursor.project(this.options.project);
    return await cursor.toArray();
  }
}
```

---

## ✅ Checklist Bài Tập

- [ ] Hoàn thành Bài Tập 1: Comparison Operators
- [ ] Hoàn thành Bài Tập 2: Logical Operators
- [ ] Hoàn thành Bài Tập 3: Array Operators
- [ ] Hoàn thành Bài Tập 4: Cursor Methods
- [ ] Hoàn thành Bài Tập 5: Complex Queries
- [ ] Hoàn thành Bài Tập 6: Coding Challenge

---

## 💡 Key Takeaways

✅ Comparison operators  
✅ Logical operators  
✅ Array operators  
✅ Cursor methods  
✅ Complex queries  
✅ QueryBuilder pattern  

---

**Bạn đã hoàn thành bài tập! Hãy tiếp tục với Module 5. 🚀**

