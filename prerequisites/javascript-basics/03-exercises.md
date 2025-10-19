# 📝 JavaScript Basics - Bài Tập

Bài tập tự luyện để kiểm tra hiểu biết về ES6+, promises, và async/await.

---

## 📌 Bài Tập 1: Arrow Functions & Array Methods

### Yêu Cầu
Viết arrow functions để xử lý mảng dữ liệu.

### Bài Tập

```javascript
const users = [
  { id: 1, name: 'John', age: 30, role: 'admin' },
  { id: 2, name: 'Jane', age: 25, role: 'user' },
  { id: 3, name: 'Bob', age: 35, role: 'user' },
  { id: 4, name: 'Alice', age: 28, role: 'admin' }
];

// 1. Lấy tất cả names
// Expected: ['John', 'Jane', 'Bob', 'Alice']

// 2. Lọc users có age > 28
// Expected: [{ id: 1, ... }, { id: 3, ... }, { id: 4, ... }]

// 3. Lấy tất cả admins
// Expected: [{ id: 1, ... }, { id: 4, ... }]

// 4. Tính tổng age
// Expected: 118

// 5. Tạo object { name: role }
// Expected: { John: 'admin', Jane: 'user', ... }
```

### Gợi Ý Giải Quyết

```javascript
// 1. Map names
const names = users.map(u => u.name);

// 2. Filter by age
const olderUsers = users.filter(u => u.age > 28);

// 3. Filter admins
const admins = users.filter(u => u.role === 'admin');

// 4. Sum ages
const totalAge = users.reduce((sum, u) => sum + u.age, 0);

// 5. Create object
const nameRoles = users.reduce((obj, u) => ({
  ...obj,
  [u.name]: u.role
}), {});
```

---

## 📌 Bài Tập 2: Destructuring

### Yêu Cầu
Sử dụng destructuring để trích xuất dữ liệu.

### Bài Tập

```javascript
const user = {
  id: 1,
  name: 'John',
  email: 'john@example.com',
  profile: {
    bio: 'Developer',
    location: 'NYC',
    social: {
      twitter: '@john',
      github: 'john-dev'
    }
  },
  posts: [
    { id: 1, title: 'Post 1' },
    { id: 2, title: 'Post 2' }
  ]
};

// 1. Trích xuất name, email
// Expected: name = 'John', email = 'john@example.com'

// 2. Trích xuất bio, location
// Expected: bio = 'Developer', location = 'NYC'

// 3. Trích xuất twitter, github
// Expected: twitter = '@john', github = 'john-dev'

// 4. Trích xuất first post title
// Expected: 'Post 1'

// 5. Trích xuất với default values
// Expected: role = 'user' (default)
```

### Gợi Ý Giải Quyết

```javascript
// 1. Basic destructuring
const { name, email } = user;

// 2. Nested destructuring
const { profile: { bio, location } } = user;

// 3. Deep nested
const { profile: { social: { twitter, github } } } = user;

// 4. Array destructuring
const [{ title: firstPostTitle }] = user.posts;

// 5. Default values
const { role = 'user' } = user;
```

---

## 📌 Bài Tập 3: Promises

### Yêu Cầu
Viết promises để xử lý async operations.

### Bài Tập

```javascript
// Simulate API calls
function fetchUser(id) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (id > 0) {
        resolve({ id, name: `User ${id}` });
      } else {
        reject(new Error('Invalid ID'));
      }
    }, 500);
  });
}

function fetchPosts(userId) {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve([
        { id: 1, userId, title: 'Post 1' },
        { id: 2, userId, title: 'Post 2' }
      ]);
    }, 500);
  });
}

// 1. Fetch user 1, then fetch posts
// Expected: User and posts logged

// 2. Fetch users 1, 2, 3 in parallel
// Expected: All users logged

// 3. Handle errors
// Expected: Error message logged

// 4. Use Promise.race
// Expected: First result logged
```

### Gợi Ý Giải Quyết

```javascript
// 1. Promise chaining
fetchUser(1)
  .then(user => {
    console.log('User:', user);
    return fetchPosts(user.id);
  })
  .then(posts => console.log('Posts:', posts))
  .catch(error => console.error('Error:', error));

// 2. Promise.all
Promise.all([fetchUser(1), fetchUser(2), fetchUser(3)])
  .then(users => console.log('Users:', users));

// 3. Error handling
fetchUser(-1)
  .then(user => console.log('User:', user))
  .catch(error => console.error('Error:', error.message));

// 4. Promise.race
Promise.race([fetchUser(1), fetchUser(2)])
  .then(user => console.log('First:', user));
```

---

## 📌 Bài Tập 4: Async/Await

### Yêu Cầu
Viết async functions để xử lý async operations.

### Bài Tập

```javascript
// 1. Fetch user and posts sequentially
async function getUserWithPosts(userId) {
  // Fetch user
  // Fetch posts
  // Return { user, posts }
}

// 2. Fetch multiple users in parallel
async function getMultipleUsers(ids) {
  // Fetch all users in parallel
  // Return array of users
}

// 3. Error handling
async function safeGetUser(userId) {
  // Try to fetch user
  // Catch errors
  // Return user or null
}

// 4. Retry logic
async function fetchWithRetry(userId, maxRetries = 3) {
  // Try to fetch
  // Retry on failure
  // Return user or throw error
}
```

### Gợi Ý Giải Quyết

```javascript
// 1. Sequential
async function getUserWithPosts(userId) {
  const user = await fetchUser(userId);
  const posts = await fetchPosts(userId);
  return { user, posts };
}

// 2. Parallel
async function getMultipleUsers(ids) {
  return await Promise.all(ids.map(id => fetchUser(id)));
}

// 3. Error handling
async function safeGetUser(userId) {
  try {
    return await fetchUser(userId);
  } catch (error) {
    console.error('Error:', error);
    return null;
  }
}

// 4. Retry
async function fetchWithRetry(userId, maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fetchUser(userId);
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      await new Promise(r => setTimeout(r, 1000 * (i + 1)));
    }
  }
}
```

---

## 📌 Bài Tập 5: Coding Challenge

### Yêu Cầu
Viết function để xử lý complex async operations.

### Challenge

```javascript
// Simulate database
const db = {
  users: [
    { id: 1, name: 'John' },
    { id: 2, name: 'Jane' }
  ],
  posts: [
    { id: 1, userId: 1, title: 'Post 1' },
    { id: 2, userId: 1, title: 'Post 2' },
    { id: 3, userId: 2, title: 'Post 3' }
  ]
};

// Simulate async queries
function queryUsers() {
  return new Promise(resolve => {
    setTimeout(() => resolve(db.users), 500);
  });
}

function queryPosts(userId) {
  return new Promise(resolve => {
    setTimeout(() => {
      resolve(db.posts.filter(p => p.userId === userId));
    }, 500);
  });
}

// Task: Write function to get all users with their posts
// Expected output:
// [
//   { id: 1, name: 'John', posts: [{ id: 1, ... }, { id: 2, ... }] },
//   { id: 2, name: 'Jane', posts: [{ id: 3, ... }] }
// ]
```

### Gợi Ý Giải Quyết

```javascript
async function getUsersWithPosts() {
  const users = await queryUsers();
  
  const usersWithPosts = await Promise.all(
    users.map(async (user) => ({
      ...user,
      posts: await queryPosts(user.id)
    }))
  );
  
  return usersWithPosts;
}

// Usage
getUsersWithPosts().then(result => console.log(result));
```

---

## ✅ Checklist Bài Tập

- [ ] Hoàn thành Bài Tập 1: Arrow Functions & Array Methods
- [ ] Hoàn thành Bài Tập 2: Destructuring
- [ ] Hoàn thành Bài Tập 3: Promises
- [ ] Hoàn thành Bài Tập 4: Async/Await
- [ ] Hoàn thành Bài Tập 5: Coding Challenge

---

## 💡 Key Takeaways

✅ Arrow functions: Ngắn gọn, dễ đọc  
✅ Destructuring: Trích xuất dữ liệu hiệu quả  
✅ Promises: Xử lý async operations  
✅ Async/await: Viết async code dễ hiểu  
✅ Parallel execution: Nhanh hơn sequential  
✅ Error handling: Xử lý lỗi đúng cách  

---

**Bạn đã hoàn thành bài tập! Hãy tiếp tục với Setup Environment. 🚀**

