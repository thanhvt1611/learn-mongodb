# 🛠️ JavaScript Basics - Thực Hành

Thực hành ES6+ features, promises, và async/await.

---

## 🔧 Bước 1: Arrow Functions & Destructuring

### 1.1 Tạo File `arrow-functions.js`

```javascript
// Traditional function
function greet(name) {
  return `Hello, ${name}!`;
}

// Arrow function
const greet2 = (name) => `Hello, ${name}!`;

// Multiple parameters
const add = (a, b) => a + b;

// No parameters
const getRandom = () => Math.random();

// Array methods with arrow functions
const numbers = [1, 2, 3, 4, 5];
const doubled = numbers.map(n => n * 2);
const evens = numbers.filter(n => n % 2 === 0);
const sum = numbers.reduce((acc, n) => acc + n, 0);

console.log('Doubled:', doubled);      // [2, 4, 6, 8, 10]
console.log('Evens:', evens);          // [2, 4]
console.log('Sum:', sum);              // 15
```

### 1.2 Chạy Script

```bash
node arrow-functions.js
```

---

## 🔧 Bước 2: Destructuring

### 2.1 Tạo File `destructuring.js`

```javascript
// Array destructuring
const [first, second, ...rest] = [1, 2, 3, 4, 5];
console.log('First:', first);          // 1
console.log('Second:', second);        // 2
console.log('Rest:', rest);            // [3, 4, 5]

// Object destructuring
const user = {
  name: 'John',
  email: 'john@example.com',
  age: 30,
  address: {
    city: 'NYC',
    zip: '10001'
  }
};

const { name, email, age } = user;
console.log('\nUser:', { name, email, age });

// Rename
const { name: userName, email: userEmail } = user;
console.log('Renamed:', { userName, userEmail });

// Default values
const { role = 'user', status = 'active' } = user;
console.log('With defaults:', { role, status });

// Nested destructuring
const { address: { city, zip } } = user;
console.log('Address:', { city, zip });

// Function parameters
function displayUser({ name, email }) {
  console.log(`\n${name} (${email})`);
}
displayUser(user);
```

### 2.2 Chạy Script

```bash
node destructuring.js
```

---

## 🔧 Bước 3: Spread Operator

### 3.1 Tạo File `spread-operator.js`

```javascript
// Array spread
const arr1 = [1, 2, 3];
const arr2 = [4, 5, 6];
const combined = [...arr1, ...arr2];
console.log('Combined arrays:', combined);  // [1, 2, 3, 4, 5, 6]

// Add elements
const withExtra = [0, ...arr1, 3.5, ...arr2, 7];
console.log('With extra:', withExtra);      // [0, 1, 2, 3, 3.5, 4, 5, 6, 7]

// Object spread
const user = { name: 'John', age: 30 };
const updatedUser = { ...user, age: 31, role: 'admin' };
console.log('\nOriginal user:', user);
console.log('Updated user:', updatedUser);

// Merge objects
const profile = { bio: 'Developer', location: 'NYC' };
const merged = { ...user, ...profile };
console.log('Merged:', merged);

// Function arguments
const numbers = [1, 2, 3];
console.log('\nMax:', Math.max(...numbers));  // 3
console.log('Min:', Math.min(...numbers));    // 1
```

### 3.2 Chạy Script

```bash
node spread-operator.js
```

---

## 🔧 Bước 4: Promises

### 4.1 Tạo File `promises.js`

```javascript
// Create a promise
function fetchUser(id) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (id > 0) {
        resolve({ id, name: 'John', email: 'john@example.com' });
      } else {
        reject(new Error('Invalid user ID'));
      }
    }, 1000);
  });
}

// Promise chaining
console.log('Fetching user...');
fetchUser(1)
  .then(user => {
    console.log('User:', user);
    return user.id;
  })
  .then(userId => {
    console.log('User ID:', userId);
    return fetchUser(userId);
  })
  .then(user => console.log('Fetched again:', user))
  .catch(error => console.error('Error:', error.message));

// Promise.all
console.log('\nFetching multiple users...');
Promise.all([fetchUser(1), fetchUser(2), fetchUser(3)])
  .then(users => console.log('All users:', users))
  .catch(error => console.error('Error:', error.message));

// Promise.race
console.log('\nRacing promises...');
Promise.race([fetchUser(1), fetchUser(2)])
  .then(user => console.log('First user:', user))
  .catch(error => console.error('Error:', error.message));
```

### 4.2 Chạy Script

```bash
node promises.js
```

---

## 🔧 Bước 5: Async/Await

### 5.1 Tạo File `async-await.js`

```javascript
// Simulate API calls
function fetchUser(id) {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({ id, name: `User ${id}`, email: `user${id}@example.com` });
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

// Sequential execution
async function sequential() {
  console.log('=== Sequential Execution ===');
  console.time('sequential');
  
  const user = await fetchUser(1);
  console.log('User:', user);
  
  const posts = await fetchPosts(user.id);
  console.log('Posts:', posts);
  
  console.timeEnd('sequential');
}

// Parallel execution
async function parallel() {
  console.log('\n=== Parallel Execution ===');
  console.time('parallel');
  
  const [user, posts] = await Promise.all([
    fetchUser(1),
    fetchPosts(1)
  ]);
  console.log('User:', user);
  console.log('Posts:', posts);
  
  console.timeEnd('parallel');
}

// Error handling
async function withErrorHandling() {
  console.log('\n=== Error Handling ===');
  
  try {
    const user = await fetchUser(1);
    console.log('User:', user);
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    console.log('Done');
  }
}

// Run all
async function main() {
  await sequential();
  await parallel();
  await withErrorHandling();
}

main();
```

### 5.2 Chạy Script

```bash
node async-await.js
```

---

## 🔧 Bước 6: Practical Example - Data Processing

### 6.1 Tạo File `data-processing.js`

```javascript
// Simulate database operations
async function getUsers() {
  return new Promise(resolve => {
    setTimeout(() => {
      resolve([
        { id: 1, name: 'John', role: 'admin' },
        { id: 2, name: 'Jane', role: 'user' },
        { id: 3, name: 'Bob', role: 'user' }
      ]);
    }, 500);
  });
}

async function getUserPosts(userId) {
  return new Promise(resolve => {
    setTimeout(() => {
      resolve([
        { id: 1, userId, title: 'Post 1', likes: 10 },
        { id: 2, userId, title: 'Post 2', likes: 20 }
      ]);
    }, 300);
  });
}

// Process data
async function processUserData() {
  try {
    // Get all users
    const users = await getUsers();
    console.log('Users:', users);

    // Get posts for each user (parallel)
    const userPostsPromises = users.map(user => 
      getUserPosts(user.id).then(posts => ({
        user,
        posts
      }))
    );
    
    const userPosts = await Promise.all(userPostsPromises);
    console.log('\nUser Posts:');
    userPosts.forEach(({ user, posts }) => {
      console.log(`\n${user.name} (${user.role}):`);
      posts.forEach(post => {
        console.log(`  - ${post.title} (${post.likes} likes)`);
      });
    });

    // Calculate statistics
    const totalPosts = userPosts.reduce((sum, up) => sum + up.posts.length, 0);
    const totalLikes = userPosts.reduce((sum, up) => 
      sum + up.posts.reduce((s, p) => s + p.likes, 0), 0
    );
    
    console.log(`\nStatistics:`);
    console.log(`Total posts: ${totalPosts}`);
    console.log(`Total likes: ${totalLikes}`);

  } catch (error) {
    console.error('Error:', error.message);
  }
}

processUserData();
```

### 6.2 Chạy Script

```bash
node data-processing.js
```

---

## ✅ Checklist Thực Hành

- [ ] Thực hành arrow functions
- [ ] Thực hành destructuring (arrays & objects)
- [ ] Thực hành spread operator
- [ ] Thực hành promises
- [ ] Thực hành async/await
- [ ] Thực hành data processing

---

## 💡 Key Takeaways

✅ Arrow functions: Ngắn gọn, lexical `this`  
✅ Destructuring: Trích xuất values dễ dàng  
✅ Spread operator: Mở rộng arrays/objects  
✅ Promises: Xử lý async operations  
✅ Async/await: Viết async code giống synchronous  
✅ Parallel execution: Nhanh hơn sequential  

---

**Bạn đã thực hành thành công! Hãy tiếp tục với bài tập. 🚀**

