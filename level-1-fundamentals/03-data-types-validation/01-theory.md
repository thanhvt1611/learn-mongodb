# 📚 Data Types & Validation - Lý Thuyết

Hiểu các data types trong MongoDB và cách validate dữ liệu.

## 🎯 Mục Tiêu

Sau khi hoàn thành module này, bạn sẽ:
- Hiểu các BSON data types
- Biết cách sử dụng từng type
- Validate dữ liệu trước khi lưu
- Sử dụng schema validation

---

## 📖 1. BSON Data Types

### 1.1 String

```javascript
{ name: 'John' }
{ email: 'john@example.com' }
```

**Ưu điểm:**
✅ Dễ sử dụng  
✅ UTF-8 encoded  
✅ Flexible length  

---

### 1.2 Number

**Integer (32-bit):**
```javascript
{ age: 30 }
{ count: 100 }
```

**Long (64-bit):**
```javascript
{ _id: Long('123456789') }
```

**Double (64-bit float):**
```javascript
{ price: 99.99 }
{ rating: 4.5 }
```

---

### 1.3 Boolean

```javascript
{ active: true }
{ verified: false }
```

---

### 1.4 Date

```javascript
{ createdAt: new Date() }
{ birthDate: new Date('1990-01-01') }
```

**Operations:**
```javascript
// Current date
new Date()

// Specific date
new Date('2024-01-01')

// Timestamp
new Date(1704067200000)
```

---

### 1.5 Array

```javascript
{ tags: ['mongodb', 'nodejs', 'database'] }
{ scores: [85, 90, 78] }
{ nested: [{ id: 1 }, { id: 2 }] }
```

---

### 1.6 Object (Embedded Document)

```javascript
{
  name: 'John',
  address: {
    street: '123 Main St',
    city: 'NYC',
    zip: '10001'
  }
}
```

---

### 1.7 ObjectId

```javascript
{ _id: ObjectId('507f1f77bcf86cd799439011') }
```

**Characteristics:**
- 12 bytes
- Unique
- Auto-generated
- Sortable by creation time

---

### 1.8 Null

```javascript
{ middleName: null }
```

---

### 1.9 Binary Data

```javascript
{ image: Binary(buffer) }
```

---

### 1.10 Regular Expression

```javascript
{ email: { $regex: '^[a-z]+@example.com$' } }
```

---

## 📖 2. Type Checking

### 2.1 $type Operator

```javascript
// Find strings
db.collection.find({ name: { $type: 'string' } })

// Find numbers
db.collection.find({ age: { $type: 'int' } })

// Find arrays
db.collection.find({ tags: { $type: 'array' } })

// Find objects
db.collection.find({ address: { $type: 'object' } })
```

---

### 2.2 JavaScript Type Checking

```javascript
typeof value === 'string'
typeof value === 'number'
Array.isArray(value)
value instanceof Date
value instanceof ObjectId
```

---

## 📖 3. Data Validation

### 3.1 Schema Validation

```javascript
db.createCollection('users', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['name', 'email'],
      properties: {
        _id: { bsonType: 'objectId' },
        name: { bsonType: 'string' },
        email: { bsonType: 'string' },
        age: { bsonType: 'int', minimum: 0, maximum: 150 },
        tags: { bsonType: 'array', items: { bsonType: 'string' } },
        address: {
          bsonType: 'object',
          properties: {
            street: { bsonType: 'string' },
            city: { bsonType: 'string' }
          }
        }
      }
    }
  }
});
```

---

### 3.2 Application-level Validation

```javascript
function validateUser(user) {
  if (!user.name || typeof user.name !== 'string') {
    throw new Error('Name is required and must be string');
  }
  
  if (!user.email || !user.email.includes('@')) {
    throw new Error('Valid email is required');
  }
  
  if (user.age && (user.age < 0 || user.age > 150)) {
    throw new Error('Age must be between 0 and 150');
  }
  
  return true;
}
```

---

### 3.3 Validation Libraries

**Joi:**
```javascript
const schema = Joi.object({
  name: Joi.string().required(),
  email: Joi.string().email().required(),
  age: Joi.number().min(0).max(150)
});

const { error, value } = schema.validate(user);
```

**Yup:**
```javascript
const schema = yup.object({
  name: yup.string().required(),
  email: yup.string().email().required(),
  age: yup.number().min(0).max(150)
});

await schema.validate(user);
```

---

## 📖 4. Type Conversion

### 4.1 String to Number

```javascript
const num = parseInt('123');      // 123
const float = parseFloat('123.45'); // 123.45
const num2 = Number('123');       // 123
```

### 4.2 Number to String

```javascript
const str = (123).toString();     // '123'
const str2 = String(123);        // '123'
```

### 4.3 String to Date

```javascript
const date = new Date('2024-01-01');
const timestamp = Date.parse('2024-01-01');
```

### 4.4 Date to String

```javascript
const str = date.toISOString();
const str2 = date.toString();
```

---

## 📖 5. Practical Examples

### 5.1 User Document

```javascript
{
  _id: ObjectId('...'),
  name: 'John Doe',
  email: 'john@example.com',
  age: 30,
  verified: true,
  createdAt: new Date('2024-01-01'),
  tags: ['developer', 'mongodb'],
  address: {
    street: '123 Main St',
    city: 'NYC',
    zip: '10001'
  }
}
```

### 5.2 Product Document

```javascript
{
  _id: ObjectId('...'),
  name: 'Laptop',
  price: 999.99,
  stock: 5,
  inStock: true,
  tags: ['electronics', 'computers'],
  specs: {
    cpu: 'Intel i7',
    ram: 16,
    storage: 512
  },
  reviews: [
    { rating: 5, comment: 'Great!' },
    { rating: 4, comment: 'Good' }
  ],
  createdAt: new Date()
}
```

---

## 📖 6. Best Practices

### 6.1 Type Consistency

```javascript
// ❌ Bad: Inconsistent types
{ age: 30 }
{ age: '30' }
{ age: null }

// ✅ Good: Consistent types
{ age: 30 }
{ age: 25 }
{ age: 35 }
```

### 6.2 Null vs Missing

```javascript
// ❌ Bad: Inconsistent
{ middleName: null }
{ middleName: undefined }
// (missing field)

// ✅ Good: Consistent
{ middleName: null }  // Explicitly null
// (missing field)    // Not present
```

### 6.3 Date Handling

```javascript
// ✅ Good: Use Date objects
{ createdAt: new Date() }

// ❌ Bad: Use strings
{ createdAt: '2024-01-01' }
```

---

## 🎓 Tóm Tắt

| Type | Example | Use Case |
|------|---------|----------|
| **String** | 'John' | Text data |
| **Number** | 30, 99.99 | Numeric data |
| **Boolean** | true, false | Flags |
| **Date** | new Date() | Timestamps |
| **Array** | [1, 2, 3] | Collections |
| **Object** | { city: 'NYC' } | Nested data |
| **ObjectId** | ObjectId(...) | Unique IDs |
| **Null** | null | Missing values |

---

**Bạn đã hiểu data types! Hãy tiếp tục với phần thực hành. 🚀**

