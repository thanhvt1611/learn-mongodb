# 🛠️ Data Types & Validation - Thực Hành

Thực hành các data types và validation.

---

## 🔧 Bước 1: BSON Data Types

### 1.1 Tạo File `src/data-types-demo.js`

```javascript
const { MongoClient, ObjectId } = require('mongodb');
require('dotenv').config();

async function demonstrateDataTypes() {
  const client = new MongoClient(process.env.MONGODB_URI);
  
  try {
    await client.connect();
    const db = client.db(process.env.DB_NAME);
    const collection = db.collection('data_types_demo');
    
    // Clear collection
    await collection.deleteMany({});
    
    // Insert document with various types
    const result = await collection.insertOne({
      // String
      name: 'John Doe',
      email: 'john@example.com',
      
      // Numbers
      age: 30,
      height: 5.9,
      
      // Boolean
      active: true,
      verified: false,
      
      // Date
      createdAt: new Date(),
      birthDate: new Date('1993-01-15'),
      
      // Array
      tags: ['developer', 'mongodb', 'nodejs'],
      scores: [85, 90, 78],
      
      // Object
      address: {
        street: '123 Main St',
        city: 'NYC',
        zip: '10001'
      },
      
      // Nested array of objects
      contacts: [
        { type: 'phone', value: '555-1234' },
        { type: 'email', value: 'john.work@example.com' }
      ],
      
      // Null
      middleName: null,
      
      // ObjectId
      _id: new ObjectId()
    });
    
    console.log('✅ Document inserted:', result.insertedId);
    
    // Retrieve and display
    const doc = await collection.findOne({ _id: result.insertedId });
    console.log('✅ Document retrieved:');
    console.log(JSON.stringify(doc, null, 2));
    
  } finally {
    await client.close();
  }
}

demonstrateDataTypes();
```

### 1.2 Chạy Script

```bash
node src/data-types-demo.js
```

---

## 🔧 Bước 2: Type Checking

### 2.1 Tạo File `src/type-checking.js`

```javascript
const { MongoClient } = require('mongodb');
require('dotenv').config();

async function typeChecking() {
  const client = new MongoClient(process.env.MONGODB_URI);
  
  try {
    await client.connect();
    const db = client.db(process.env.DB_NAME);
    const collection = db.collection('users');
    
    // Insert mixed types
    await collection.deleteMany({});
    await collection.insertMany([
      { name: 'John', age: 30 },
      { name: 'Jane', age: '25' },
      { name: 'Bob', age: null }
    ]);
    
    // Find by type
    console.log('🔍 Type Checking:');
    
    // Find strings
    const strings = await collection.find({ name: { $type: 'string' } }).toArray();
    console.log('✅ Strings:', strings.length);
    
    // Find integers
    const ints = await collection.find({ age: { $type: 'int' } }).toArray();
    console.log('✅ Integers:', ints.length);
    
    // Find nulls
    const nulls = await collection.find({ age: { $type: 'null' } }).toArray();
    console.log('✅ Nulls:', nulls.length);
    
  } finally {
    await client.close();
  }
}

typeChecking();
```

---

## 🔧 Bước 3: Schema Validation

### 3.1 Tạo File `src/schema-validation.js`

```javascript
const { MongoClient } = require('mongodb');
require('dotenv').config();

async function schemaValidation() {
  const client = new MongoClient(process.env.MONGODB_URI);
  
  try {
    await client.connect();
    const db = client.db(process.env.DB_NAME);
    
    // Drop existing collection
    try {
      await db.collection('validated_users').drop();
    } catch (e) {}
    
    // Create collection with schema validation
    await db.createCollection('validated_users', {
      validator: {
        $jsonSchema: {
          bsonType: 'object',
          required: ['name', 'email'],
          properties: {
            _id: { bsonType: 'objectId' },
            name: {
              bsonType: 'string',
              description: 'User name (required)'
            },
            email: {
              bsonType: 'string',
              pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$',
              description: 'Valid email (required)'
            },
            age: {
              bsonType: 'int',
              minimum: 0,
              maximum: 150,
              description: 'Age between 0 and 150'
            },
            tags: {
              bsonType: 'array',
              items: { bsonType: 'string' },
              description: 'Array of string tags'
            },
            address: {
              bsonType: 'object',
              properties: {
                street: { bsonType: 'string' },
                city: { bsonType: 'string' },
                zip: { bsonType: 'string' }
              }
            }
          }
        }
      }
    });
    
    console.log('✅ Collection created with schema validation');
    
    const collection = db.collection('validated_users');
    
    // Valid document
    try {
      await collection.insertOne({
        name: 'John',
        email: 'john@example.com',
        age: 30,
        tags: ['developer', 'mongodb']
      });
      console.log('✅ Valid document inserted');
    } catch (error) {
      console.error('❌ Error:', error.message);
    }
    
    // Invalid document (missing required field)
    try {
      await collection.insertOne({
        name: 'Jane'
        // Missing email
      });
      console.log('✅ Invalid document inserted');
    } catch (error) {
      console.error('❌ Validation error:', error.message);
    }
    
    // Invalid document (invalid email)
    try {
      await collection.insertOne({
        name: 'Bob',
        email: 'invalid-email'
      });
      console.log('✅ Invalid email inserted');
    } catch (error) {
      console.error('❌ Validation error:', error.message);
    }
    
  } finally {
    await client.close();
  }
}

schemaValidation();
```

---

## 🔧 Bước 4: Application-level Validation

### 4.1 Tạo File `src/app-validation.js`

```javascript
const { MongoClient } = require('mongodb');
require('dotenv').config();

// Validation functions
function validateUser(user) {
  const errors = [];
  
  // Name validation
  if (!user.name || typeof user.name !== 'string') {
    errors.push('Name is required and must be string');
  }
  
  // Email validation
  if (!user.email || !user.email.includes('@')) {
    errors.push('Valid email is required');
  }
  
  // Age validation
  if (user.age !== undefined) {
    if (typeof user.age !== 'number' || user.age < 0 || user.age > 150) {
      errors.push('Age must be number between 0 and 150');
    }
  }
  
  // Tags validation
  if (user.tags !== undefined) {
    if (!Array.isArray(user.tags)) {
      errors.push('Tags must be array');
    } else if (!user.tags.every(tag => typeof tag === 'string')) {
      errors.push('All tags must be strings');
    }
  }
  
  return { valid: errors.length === 0, errors };
}

async function appValidation() {
  const client = new MongoClient(process.env.MONGODB_URI);
  
  try {
    await client.connect();
    const db = client.db(process.env.DB_NAME);
    const collection = db.collection('app_validated_users');
    
    await collection.deleteMany({});
    
    // Test cases
    const testUsers = [
      { name: 'John', email: 'john@example.com', age: 30 },
      { name: 'Jane', email: 'invalid-email', age: 25 },
      { name: 'Bob', email: 'bob@example.com', age: 200 },
      { email: 'alice@example.com', age: 28 }
    ];
    
    console.log('🔍 Application-level Validation:');
    
    for (const user of testUsers) {
      const { valid, errors } = validateUser(user);
      
      if (valid) {
        await collection.insertOne(user);
        console.log(`✅ ${user.name}: Valid, inserted`);
      } else {
        console.log(`❌ ${user.name || 'Unknown'}: Invalid`);
        errors.forEach(err => console.log(`   - ${err}`));
      }
    }
    
  } finally {
    await client.close();
  }
}

appValidation();
```

---

## 🔧 Bước 5: Type Conversion

### 5.1 Tạo File `src/type-conversion.js`

```javascript
const { MongoClient } = require('mongodb');
require('dotenv').config();

async function typeConversion() {
  const client = new MongoClient(process.env.MONGODB_URI);
  
  try {
    await client.connect();
    const db = client.db(process.env.DB_NAME);
    const collection = db.collection('conversions');
    
    await collection.deleteMany({});
    
    console.log('🔄 Type Conversion:');
    
    // String to Number
    const str = '123';
    const num = parseInt(str);
    console.log(`✅ String to Number: '${str}' → ${num}`);
    
    // Number to String
    const num2 = 456;
    const str2 = num2.toString();
    console.log(`✅ Number to String: ${num2} → '${str2}'`);
    
    // String to Date
    const dateStr = '2024-01-01';
    const date = new Date(dateStr);
    console.log(`✅ String to Date: '${dateStr}' → ${date.toISOString()}`);
    
    // Date to String
    const dateStr2 = date.toISOString();
    console.log(`✅ Date to String: ${date} → '${dateStr2}'`);
    
    // String to Array
    const str3 = 'a,b,c';
    const arr = str3.split(',');
    console.log(`✅ String to Array: '${str3}' → [${arr}]`);
    
    // Array to String
    const arr2 = ['x', 'y', 'z'];
    const str4 = arr2.join(',');
    console.log(`✅ Array to String: [${arr2}] → '${str4}'`);
    
  } finally {
    await client.close();
  }
}

typeConversion();
```

---

## ✅ Checklist Thực Hành

- [ ] Thực hành BSON data types
- [ ] Thực hành type checking
- [ ] Thực hành schema validation
- [ ] Thực hành application-level validation
- [ ] Thực hành type conversion

---

## 💡 Key Takeaways

✅ BSON data types  
✅ Type checking  
✅ Schema validation  
✅ Application-level validation  
✅ Type conversion  

---

**Bạn đã thực hành thành công! Hãy tiếp tục với bài tập. 🚀**

