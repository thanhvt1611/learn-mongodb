# 📝 Data Types & Validation - Bài Tập

Bài tập tự luyện để kiểm tra hiểu biết về data types và validation.

---

## 📌 Bài Tập 1: BSON Data Types

### Yêu Cầu
Tạo document với tất cả các BSON data types.

### Bài Tập

```javascript
// Create a document with:
// 1. String: name
// 2. Number: age, height
// 3. Boolean: active
// 4. Date: createdAt
// 5. Array: tags
// 6. Object: address
// 7. ObjectId: _id
// 8. Null: middleName

// Expected: Document with all types inserted successfully
```

### Gợi Ý Giải Quyết

```javascript
const { ObjectId } = require('mongodb');

const document = {
  _id: new ObjectId(),
  name: 'John Doe',           // String
  age: 30,                    // Integer
  height: 5.9,                // Double
  active: true,               // Boolean
  createdAt: new Date(),      // Date
  tags: ['developer', 'mongodb'], // Array
  address: {                  // Object
    street: '123 Main St',
    city: 'NYC'
  },
  middleName: null            // Null
};

await collection.insertOne(document);
```

---

## 📌 Bài Tập 2: Type Checking

### Yêu Cầu
Kiểm tra types của các fields.

### Bài Tập

```javascript
// Insert documents with mixed types:
// { name: 'John', age: 30 }
// { name: 'Jane', age: '25' }
// { name: 'Bob', age: null }

// Then find:
// 1. All documents where age is integer
// 2. All documents where age is string
// 3. All documents where age is null

// Expected:
// - 1 integer
// - 1 string
// - 1 null
```

### Gợi Ý Giải Quyết

```javascript
// Insert
await collection.insertMany([
  { name: 'John', age: 30 },
  { name: 'Jane', age: '25' },
  { name: 'Bob', age: null }
]);

// Find by type
const ints = await collection.find({ age: { $type: 'int' } }).toArray();
const strings = await collection.find({ age: { $type: 'string' } }).toArray();
const nulls = await collection.find({ age: { $type: 'null' } }).toArray();

console.log('Integers:', ints.length);    // 1
console.log('Strings:', strings.length);  // 1
console.log('Nulls:', nulls.length);      // 1
```

---

## 📌 Bài Tập 3: Schema Validation

### Yêu Cầu
Tạo collection với schema validation.

### Bài Tập

```javascript
// Create collection with validation:
// - name: required, string
// - email: required, string, valid email format
// - age: optional, integer, 0-150
// - tags: optional, array of strings

// Test:
// 1. Insert valid document → Success
// 2. Insert without name → Fail
// 3. Insert invalid email → Fail
// 4. Insert age > 150 → Fail

// Expected:
// - Valid: 1 inserted
// - Invalid: 3 rejected
```

### Gợi Ý Giải Quyết

```javascript
// Create collection with schema
await db.createCollection('validated_users', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['name', 'email'],
      properties: {
        name: { bsonType: 'string' },
        email: {
          bsonType: 'string',
          pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$'
        },
        age: { bsonType: 'int', minimum: 0, maximum: 150 },
        tags: { bsonType: 'array', items: { bsonType: 'string' } }
      }
    }
  }
});

// Test cases
try {
  await collection.insertOne({ name: 'John', email: 'john@example.com' });
  console.log('✅ Valid');
} catch (e) {
  console.log('❌ Error');
}
```

---

## 📌 Bài Tập 4: Application-level Validation

### Yêu Cầu
Viết validation function.

### Bài Tập

```javascript
// Create validateUser function that checks:
// 1. name: required, string
// 2. email: required, valid email
// 3. age: optional, 0-150
// 4. tags: optional, array of strings

// Test with:
// - Valid user
// - Missing name
// - Invalid email
// - Age > 150
// - Tags not array

// Expected:
// - Valid: pass
// - Invalid: fail with error message
```

### Gợi Ý Giải Quyết

```javascript
function validateUser(user) {
  const errors = [];
  
  if (!user.name || typeof user.name !== 'string') {
    errors.push('Name required');
  }
  
  if (!user.email || !user.email.includes('@')) {
    errors.push('Valid email required');
  }
  
  if (user.age !== undefined) {
    if (typeof user.age !== 'number' || user.age < 0 || user.age > 150) {
      errors.push('Age 0-150');
    }
  }
  
  if (user.tags !== undefined) {
    if (!Array.isArray(user.tags) || !user.tags.every(t => typeof t === 'string')) {
      errors.push('Tags must be string array');
    }
  }
  
  return { valid: errors.length === 0, errors };
}

// Test
const result = validateUser({ name: 'John', email: 'john@example.com' });
console.log(result.valid); // true
```

---

## 📌 Bài Tập 5: Type Conversion

### Yêu Cầu
Chuyển đổi giữa các types.

### Bài Tập

```javascript
// 1. Convert string '123' to number
// 2. Convert number 456 to string
// 3. Convert string '2024-01-01' to Date
// 4. Convert Date to ISO string
// 5. Convert string 'a,b,c' to array
// 6. Convert array ['x','y','z'] to string

// Expected:
// - '123' → 123
// - 456 → '456'
// - '2024-01-01' → Date object
// - Date → '2024-01-01T00:00:00.000Z'
// - 'a,b,c' → ['a','b','c']
// - ['x','y','z'] → 'x,y,z'
```

### Gợi Ý Giải Quyết

```javascript
// String to Number
const num = parseInt('123');
console.log(num); // 123

// Number to String
const str = (456).toString();
console.log(str); // '456'

// String to Date
const date = new Date('2024-01-01');
console.log(date);

// Date to String
const dateStr = date.toISOString();
console.log(dateStr);

// String to Array
const arr = 'a,b,c'.split(',');
console.log(arr); // ['a','b','c']

// Array to String
const str2 = ['x','y','z'].join(',');
console.log(str2); // 'x,y,z'
```

---

## 📌 Bài Tập 6: Coding Challenge

### Yêu Cầu
Viết UserValidator class.

### Challenge

```javascript
// Create UserValidator class with:
// 1. validate(user) - validate user object
// 2. validateName(name) - validate name
// 3. validateEmail(email) - validate email
// 4. validateAge(age) - validate age
// 5. validateTags(tags) - validate tags
// 6. getErrors() - get all errors

// Usage:
// const validator = new UserValidator();
// const result = validator.validate(user);
// if (!result.valid) {
//   console.log(result.errors);
// }
```

### Gợi Ý Giải Quyết

```javascript
class UserValidator {
  constructor() {
    this.errors = [];
  }

  validateName(name) {
    if (!name || typeof name !== 'string') {
      this.errors.push('Name required and must be string');
      return false;
    }
    return true;
  }

  validateEmail(email) {
    if (!email || !email.includes('@')) {
      this.errors.push('Valid email required');
      return false;
    }
    return true;
  }

  validateAge(age) {
    if (age !== undefined) {
      if (typeof age !== 'number' || age < 0 || age > 150) {
        this.errors.push('Age must be 0-150');
        return false;
      }
    }
    return true;
  }

  validateTags(tags) {
    if (tags !== undefined) {
      if (!Array.isArray(tags) || !tags.every(t => typeof t === 'string')) {
        this.errors.push('Tags must be string array');
        return false;
      }
    }
    return true;
  }

  validate(user) {
    this.errors = [];
    
    this.validateName(user.name);
    this.validateEmail(user.email);
    this.validateAge(user.age);
    this.validateTags(user.tags);
    
    return {
      valid: this.errors.length === 0,
      errors: this.errors
    };
  }
}
```

---

## ✅ Checklist Bài Tập

- [ ] Hoàn thành Bài Tập 1: BSON Data Types
- [ ] Hoàn thành Bài Tập 2: Type Checking
- [ ] Hoàn thành Bài Tập 3: Schema Validation
- [ ] Hoàn thành Bài Tập 4: Application-level Validation
- [ ] Hoàn thành Bài Tập 5: Type Conversion
- [ ] Hoàn thành Bài Tập 6: Coding Challenge

---

## 💡 Key Takeaways

✅ BSON data types  
✅ Type checking with $type  
✅ Schema validation  
✅ Application-level validation  
✅ Type conversion  
✅ Validator pattern  

---

**Bạn đã hoàn thành bài tập! Hãy tiếp tục với Module 4. 🚀**

