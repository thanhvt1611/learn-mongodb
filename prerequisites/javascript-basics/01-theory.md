# 📚 JavaScript Basics - Lý Thuyết

Hiểu các khái niệm cơ bản của JavaScript: ES6+, async/await, promises, destructuring.

## 🎯 Mục Tiêu

Sau khi hoàn thành module này, bạn sẽ:
- Hiểu ES6+ features (arrow functions, destructuring, spread operator)
- Hiểu Promises và async/await
- Viết asynchronous code hiệu quả
- Xử lý errors trong async code

---

## 📖 1. ES6+ Features

### 1.1 Arrow Functions

**Cú pháp:**
```javascript
// Traditional function
function add(a, b) {
  return a + b;
}

// Arrow function
const add = (a, b) => {
  return a + b;
};

// Shorthand (implicit return)
const add = (a, b) => a + b;

// Single parameter (parentheses optional)
const square = x => x * x;
```

**Ưu điểm:**
✅ Ngắn gọn hơn  
✅ Lexical `this` binding  
✅ Dễ đọc hơn  

---

### 1.2 Destructuring

**Array Destructuring:**
```javascript
// Traditional
const arr = [1, 2, 3];
const first = arr[0];
const second = arr[1];

// Destructuring
const [first, second, third] = [1, 2, 3];

// Skip elements
const [first, , third] = [1, 2, 3];

// Rest operator
const [first, ...rest] = [1, 2, 3, 4, 5];
// first = 1, rest = [2, 3, 4, 5]
```

**Object Destructuring:**
```javascript
// Traditional
const user = { name: 'John', email: 'john@example.com', age: 30 };
const name = user.name;
const email = user.email;

// Destructuring
const { name, email, age } = user;

// Rename
const { name: userName, email: userEmail } = user;

// Default values
const { name, role = 'user' } = user;

// Nested destructuring
const { address: { city, zip } } = user;
```

---

### 1.3 Spread Operator

```javascript
// Array spread
const arr1 = [1, 2, 3];
const arr2 = [4, 5, 6];
const combined = [...arr1, ...arr2]; // [1, 2, 3, 4, 5, 6]

// Object spread
const user = { name: 'John', age: 30 };
const updatedUser = { ...user, age: 31 }; // { name: 'John', age: 31 }

// Function arguments
const numbers = [1, 2, 3];
Math.max(...numbers); // 3
```

---

### 1.4 Template Literals

```javascript
// Traditional concatenation
const name = 'John';
const greeting = 'Hello, ' + name + '!';

// Template literals
const greeting = `Hello, ${name}!`;

// Multi-line strings
const message = `
  Hello ${name},
  Welcome to MongoDB!
`;
```

---

## 🔄 2. Promises

### 2.1 Promise Basics

**Định nghĩa:** Promise là object đại diện cho một giá trị sẽ có sẵn trong tương lai.

**States:**
- **Pending:** Chưa hoàn thành
- **Fulfilled:** Hoàn thành thành công
- **Rejected:** Hoàn thành với lỗi

**Cú pháp:**
```javascript
const promise = new Promise((resolve, reject) => {
  // Async operation
  if (success) {
    resolve(value); // Fulfilled
  } else {
    reject(error); // Rejected
  }
});
```

### 2.2 Promise Chaining

```javascript
// Fetch user, then fetch posts
fetch('/api/users/1')
  .then(response => response.json())
  .then(user => {
    console.log('User:', user);
    return fetch(`/api/posts?userId=${user.id}`);
  })
  .then(response => response.json())
  .then(posts => console.log('Posts:', posts))
  .catch(error => console.error('Error:', error));
```

### 2.3 Promise Methods

```javascript
// Promise.all - Chờ tất cả promises
Promise.all([promise1, promise2, promise3])
  .then(results => console.log(results))
  .catch(error => console.error(error));

// Promise.race - Chờ promise nhanh nhất
Promise.race([promise1, promise2])
  .then(result => console.log(result));

// Promise.allSettled - Chờ tất cả, bất kể kết quả
Promise.allSettled([promise1, promise2])
  .then(results => console.log(results));
```

---

## ⏳ 3. Async/Await

### 3.1 Async Functions

```javascript
// Traditional promise
function fetchUser(id) {
  return fetch(`/api/users/${id}`)
    .then(response => response.json());
}

// Async/await
async function fetchUser(id) {
  const response = await fetch(`/api/users/${id}`);
  const user = await response.json();
  return user;
}
```

### 3.2 Await Expression

```javascript
// Await pauses execution until promise resolves
async function main() {
  console.log('Start');
  
  const user = await fetchUser(1); // Chờ
  console.log('User:', user);
  
  const posts = await fetchPosts(user.id); // Chờ
  console.log('Posts:', posts);
  
  console.log('End');
}
```

### 3.3 Error Handling

```javascript
// Try-catch
async function main() {
  try {
    const user = await fetchUser(1);
    const posts = await fetchPosts(user.id);
    console.log('Success:', { user, posts });
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    console.log('Done');
  }
}

// Multiple catches
async function main() {
  try {
    const user = await fetchUser(1);
  } catch (error) {
    if (error.status === 404) {
      console.error('User not found');
    } else {
      console.error('Network error');
    }
  }
}
```

---

## 🔀 4. Async Patterns

### 4.1 Sequential Execution

```javascript
// Chạy lần lượt
async function sequential() {
  const user = await fetchUser(1);      // Chờ 1s
  const posts = await fetchPosts(1);    // Chờ 1s
  const comments = await fetchComments(1); // Chờ 1s
  // Total: 3s
}
```

### 4.2 Parallel Execution

```javascript
// Chạy song song
async function parallel() {
  const [user, posts, comments] = await Promise.all([
    fetchUser(1),
    fetchPosts(1),
    fetchComments(1)
  ]);
  // Total: 1s (nhanh nhất)
}
```

### 4.3 Conditional Async

```javascript
async function conditional() {
  const user = await fetchUser(1);
  
  if (user.role === 'admin') {
    const adminData = await fetchAdminData();
    return { user, adminData };
  } else {
    return { user };
  }
}
```

---

## 🛠️ 5. Practical Examples

### 5.1 Database Connection

```javascript
async function connectDB() {
  try {
    const connection = await db.connect();
    console.log('Connected to database');
    return connection;
  } catch (error) {
    console.error('Connection failed:', error);
    throw error;
  }
}
```

### 5.2 API Call with Retry

```javascript
async function fetchWithRetry(url, maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.json();
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1)));
    }
  }
}
```

### 5.3 Batch Processing

```javascript
async function processBatch(items, processor, batchSize = 10) {
  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize);
    await Promise.all(batch.map(processor));
  }
}
```

---

## 📊 Comparison: Callbacks vs Promises vs Async/Await

```javascript
// Callbacks (Callback Hell)
function fetchData(callback) {
  fetchUser(1, (user) => {
    fetchPosts(user.id, (posts) => {
      fetchComments(posts[0].id, (comments) => {
        callback({ user, posts, comments });
      });
    });
  });
}

// Promises (Better)
function fetchData() {
  return fetchUser(1)
    .then(user => fetchPosts(user.id).then(posts => ({ user, posts })))
    .then(({ user, posts }) => fetchComments(posts[0].id).then(comments => ({ user, posts, comments })));
}

// Async/Await (Best)
async function fetchData() {
  const user = await fetchUser(1);
  const posts = await fetchPosts(user.id);
  const comments = await fetchComments(posts[0].id);
  return { user, posts, comments };
}
```

---

## 🎓 Tóm Tắt

| Khái Niệm | Mô Tả |
|-----------|-------|
| **Arrow Functions** | Cú pháp ngắn gọn cho functions |
| **Destructuring** | Trích xuất values từ arrays/objects |
| **Spread Operator** | Mở rộng arrays/objects |
| **Promises** | Đại diện cho giá trị trong tương lai |
| **Async/Await** | Cách viết async code giống synchronous |

---

**Bạn đã hiểu các khái niệm! Hãy tiếp tục với phần thực hành. 🚀**

