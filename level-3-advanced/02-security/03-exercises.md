# Module 3.2: Security - Exercises

## 📚 Hướng Dẫn

Hoàn thành các bài tập sau để thực hành MongoDB security. Mỗi bài tập có:
- ✅ Yêu cầu
- 💡 Gợi ý
- ✔️ Đáp án

---

## Exercise 1: Setup Secure MongoDB (⭐)

### Yêu cầu

Setup MongoDB với authentication enabled và tạo admin user.

### Gợi ý

```javascript
// 1. Start without auth
// 2. Create admin user
// 3. Restart with --auth
```

### Đáp án

<details>
<summary>Xem đáp án</summary>

```bash
# 1. Start MongoDB without auth
mongod --dbpath data/db --port 27017

# 2. Create admin user
mongosh --port 27017
```

```javascript
use admin

db.createUser({
  user: "admin",
  pwd: "SecureAdmin@2025",
  roles: [
    { role: "root", db: "admin" }
  ]
})

// Verify
db.getUsers()

exit
```

```bash
# 3. Stop MongoDB
mongosh --port 27017 --eval "db.adminCommand({ shutdown: 1 })"

# 4. Start with authentication
mongod --dbpath data/db --port 27017 --auth

# 5. Test connection
mongosh -u admin -p SecureAdmin@2025 --authenticationDatabase admin
```

</details>

---

## Exercise 2: Create Users with Different Roles (⭐⭐)

### Yêu cầu

Tạo các users sau cho database `ecommerce`:

1. **reader_user**: Chỉ có quyền đọc
2. **writer_user**: Có quyền đọc và ghi
3. **admin_user**: Có quyền quản lý database (indexes, stats)
4. **backup_user**: Chỉ có quyền backup

### Gợi ý

```javascript
// Built-in roles:
// - read
// - readWrite
// - dbAdmin
// - backup (cluster level)
```

### Đáp án

<details>
<summary>Xem đáp án</summary>

```javascript
// Connect as admin
mongosh -u admin -p SecureAdmin@2025 --authenticationDatabase admin

use ecommerce

// 1. Reader user
db.createUser({
  user: "reader_user",
  pwd: "Reader@123",
  roles: [
    { role: "read", db: "ecommerce" }
  ]
})

// 2. Writer user
db.createUser({
  user: "writer_user",
  pwd: "Writer@123",
  roles: [
    { role: "readWrite", db: "ecommerce" }
  ]
})

// 3. Admin user
db.createUser({
  user: "admin_user",
  pwd: "DbAdmin@123",
  roles: [
    { role: "dbAdmin", db: "ecommerce" },
    { role: "readWrite", db: "ecommerce" }
  ]
})

// 4. Backup user (cluster level)
use admin
db.createUser({
  user: "backup_user",
  pwd: "Backup@123",
  roles: [
    { role: "backup", db: "admin" }
  ]
})

// Verify all users
use ecommerce
db.getUsers()

use admin
db.getUsers()
```

**Test users:**

```javascript
// Test reader (can read, cannot write)
exit
mongosh -u reader_user -p Reader@123 --authenticationDatabase ecommerce
use ecommerce
db.products.find()  // ✅ Works
db.products.insertOne({ name: "Test" })  // ❌ Fails

// Test writer (can read and write)
exit
mongosh -u writer_user -p Writer@123 --authenticationDatabase ecommerce
use ecommerce
db.products.insertOne({ name: "Product 1", price: 100 })  // ✅ Works
db.products.find()  // ✅ Works
db.products.createIndex({ name: 1 })  // ❌ Fails (needs dbAdmin)

// Test admin (can manage database)
exit
mongosh -u admin_user -p DbAdmin@123 --authenticationDatabase ecommerce
use ecommerce
db.products.createIndex({ name: 1 })  // ✅ Works
db.stats()  // ✅ Works
```

</details>

---

## Exercise 3: Custom Role for API Backend (⭐⭐)

### Yêu cầu

Tạo custom role `apiBackend` cho application backend với permissions:

- **users collection**: find, insert, update (không có delete)
- **orders collection**: find, insert, update
- **products collection**: chỉ find
- **logs collection**: chỉ insert

Sau đó tạo user `api_user` với role này.

### Gợi ý

```javascript
db.createRole({
  role: "...",
  privileges: [
    {
      resource: { db: "...", collection: "..." },
      actions: [...]
    }
  ],
  roles: []
})
```

### Đáp án

<details>
<summary>Xem đáp án</summary>

```javascript
// Connect as admin
mongosh -u admin -p SecureAdmin@2025 --authenticationDatabase admin

use ecommerce

// Create custom role
db.createRole({
  role: "apiBackend",
  privileges: [
    {
      resource: { db: "ecommerce", collection: "users" },
      actions: ["find", "insert", "update"]
    },
    {
      resource: { db: "ecommerce", collection: "orders" },
      actions: ["find", "insert", "update"]
    },
    {
      resource: { db: "ecommerce", collection: "products" },
      actions: ["find"]
    },
    {
      resource: { db: "ecommerce", collection: "logs" },
      actions: ["insert"]
    }
  ],
  roles: []
})

// View role details
db.getRole("apiBackend", { showPrivileges: true })

// Create user with custom role
db.createUser({
  user: "api_user",
  pwd: "ApiUser@123",
  roles: ["apiBackend"]
})

// Test the role
exit

mongosh -u api_user -p ApiUser@123 --authenticationDatabase ecommerce

use ecommerce

// Test users collection
db.users.insertOne({ name: "John", email: "john@example.com" })  // ✅ Works
db.users.find()  // ✅ Works
db.users.updateOne({ name: "John" }, { $set: { email: "newemail@example.com" } })  // ✅ Works
db.users.deleteOne({ name: "John" })  // ❌ Fails

// Test orders collection
db.orders.insertOne({ userId: 1, total: 100 })  // ✅ Works
db.orders.find()  // ✅ Works

// Test products collection
db.products.find()  // ✅ Works
db.products.insertOne({ name: "Product" })  // ❌ Fails

// Test logs collection
db.logs.insertOne({ message: "API called", timestamp: new Date() })  // ✅ Works
db.logs.find()  // ❌ Fails
```

</details>

---

## Exercise 4: Multi-Database Access (⭐⭐)

### Yêu cầu

Tạo user `analyst` có quyền:
- **ecommerce** database: readWrite
- **analytics** database: readWrite
- **logs** database: read only
- **admin** database: clusterMonitor (để xem cluster stats)

### Đáp án

<details>
<summary>Xem đáp án</summary>

```javascript
// Connect as admin
mongosh -u admin -p SecureAdmin@2025 --authenticationDatabase admin

use admin

// Create multi-database user
db.createUser({
  user: "analyst",
  pwd: "Analyst@123",
  roles: [
    { role: "readWrite", db: "ecommerce" },
    { role: "readWrite", db: "analytics" },
    { role: "read", db: "logs" },
    { role: "clusterMonitor", db: "admin" }
  ]
})

// Test the user
exit

mongosh -u analyst -p Analyst@123 --authenticationDatabase admin

// Test ecommerce (readWrite)
use ecommerce
db.products.insertOne({ name: "Test" })  // ✅ Works
db.products.find()  // ✅ Works

// Test analytics (readWrite)
use analytics
db.reports.insertOne({ date: new Date() })  // ✅ Works

// Test logs (read only)
use logs
db.events.find()  // ✅ Works
db.events.insertOne({ event: "test" })  // ❌ Fails

// Test cluster monitoring
use admin
db.adminCommand({ serverStatus: 1 })  // ✅ Works
db.createUser({ user: "test", pwd: "test", roles: [] })  // ❌ Fails
```

</details>

---

## Exercise 5: Setup TLS/SSL (⭐⭐⭐)

### Yêu cầu

1. Generate self-signed certificate
2. Configure MongoDB to use TLS
3. Connect với TLS enabled
4. Verify TLS connection

### Gợi ý

```bash
# Generate certificate
openssl req -newkey rsa:2048 -nodes -keyout mongodb.key -x509 -days 365 -out mongodb.crt

# Combine
cat mongodb.key mongodb.crt > mongodb.pem
```

### Đáp án

<details>
<summary>Xem đáp án</summary>

```bash
# 1. Generate self-signed certificate
openssl req -newkey rsa:2048 -nodes -keyout mongodb.key -x509 -days 365 -out mongodb.crt \
  -subj "/C=VN/ST=HCM/L=HCM/O=MyCompany/OU=IT/CN=localhost"

# 2. Combine key and certificate
cat mongodb.key mongodb.crt > mongodb.pem

# 3. Set permissions
chmod 600 mongodb.pem

# 4. Stop current MongoDB
mongosh -u admin -p SecureAdmin@2025 --authenticationDatabase admin \
  --eval "db.adminCommand({ shutdown: 1 })"

# 5. Start with TLS
mongod --dbpath data/db \
       --port 27017 \
       --auth \
       --tlsMode requireTLS \
       --tlsCertificateKeyFile mongodb.pem

# 6. Connect with TLS
mongosh --tls \
        --tlsCAFile mongodb.pem \
        --tlsCertificateKeyFile mongodb.pem \
        -u admin -p SecureAdmin@2025 \
        --authenticationDatabase admin

# 7. Verify TLS connection
db.adminCommand({ connectionStatus: 1 })

# Look for TLS info in output
```

**Create config file for easier management:**

```yaml
# mongod.conf
storage:
  dbPath: data/db

net:
  port: 27017
  tls:
    mode: requireTLS
    certificateKeyFile: mongodb.pem

security:
  authorization: enabled
```

```bash
# Start with config file
mongod --config mongod.conf
```

</details>

---

## Exercise 6: Role Management (⭐⭐)

### Yêu cầu

1. Create user `developer` với role `readWrite` trên database `testdb`
2. Grant thêm role `dbAdmin` cho user này
3. Revoke role `dbAdmin`
4. Update password của user
5. Drop user

### Đáp án

<details>
<summary>Xem đáp án</summary>

```javascript
// Connect as admin
mongosh --tls --tlsCAFile mongodb.pem \
  -u admin -p SecureAdmin@2025 --authenticationDatabase admin

use testdb

// 1. Create user
db.createUser({
  user: "developer",
  pwd: "Dev@123",
  roles: [
    { role: "readWrite", db: "testdb" }
  ]
})

// Verify
db.getUser("developer")

// 2. Grant additional role
db.grantRolesToUser("developer", [
  { role: "dbAdmin", db: "testdb" }
])

// Verify
db.getUser("developer")
// Should show both readWrite and dbAdmin roles

// 3. Revoke role
db.revokeRolesFromUser("developer", [
  { role: "dbAdmin", db: "testdb" }
])

// Verify
db.getUser("developer")
// Should only show readWrite role

// 4. Update password
db.updateUser("developer", {
  pwd: "NewDev@456"
})

// Test new password
exit

mongosh --tls --tlsCAFile mongodb.pem \
  -u developer -p NewDev@456 --authenticationDatabase testdb
// Should connect successfully

exit

// 5. Drop user
mongosh --tls --tlsCAFile mongodb.pem \
  -u admin -p SecureAdmin@2025 --authenticationDatabase admin

use testdb
db.dropUser("developer")

// Verify
db.getUsers()
// developer should not be in the list
```

</details>

---

## Exercise 7: Security Audit (⭐⭐⭐)

### Yêu cầu

Tạo script để audit security của MongoDB cluster:

1. List tất cả users và roles của họ
2. Identify users với root/superuser privileges
3. Find users không có password expiry
4. List custom roles
5. Check authentication status

### Đáp án

<details>
<summary>Xem đáp án</summary>

```javascript
// security-audit.js

function auditSecurity() {
  print("\n=== MONGODB SECURITY AUDIT ===\n")
  
  // 1. List all users
  print("1. ALL USERS:")
  print("=" .repeat(50))
  
  const databases = db.adminCommand({ listDatabases: 1 }).databases
  
  databases.forEach(dbInfo => {
    const dbName = dbInfo.name
    const users = db.getSiblingDB(dbName).getUsers()
    
    if (users.users.length > 0) {
      print(`\nDatabase: ${dbName}`)
      users.users.forEach(user => {
        print(`  User: ${user.user}`)
        print(`  Roles: ${JSON.stringify(user.roles)}`)
      })
    }
  })
  
  // 2. Identify superusers
  print("\n\n2. SUPERUSER ACCOUNTS:")
  print("=" .repeat(50))
  
  const adminUsers = db.getSiblingDB("admin").system.users.find({
    "roles.role": { $in: ["root", "__system"] }
  }).toArray()
  
  if (adminUsers.length > 0) {
    adminUsers.forEach(user => {
      print(`  ⚠️  User: ${user.user} (Database: ${user.db})`)
      print(`     Roles: ${JSON.stringify(user.roles)}`)
    })
  } else {
    print("  ✅ No superuser accounts found")
  }
  
  // 3. List custom roles
  print("\n\n3. CUSTOM ROLES:")
  print("=" .repeat(50))
  
  databases.forEach(dbInfo => {
    const dbName = dbInfo.name
    const roles = db.getSiblingDB(dbName).getRoles({ showBuiltinRoles: false })
    
    if (roles.length > 0) {
      print(`\nDatabase: ${dbName}`)
      roles.forEach(role => {
        print(`  Role: ${role.role}`)
        print(`  Inherited Roles: ${JSON.stringify(role.roles)}`)
      })
    }
  })
  
  // 4. Check authentication status
  print("\n\n4. AUTHENTICATION STATUS:")
  print("=" .repeat(50))
  
  const connStatus = db.adminCommand({ connectionStatus: 1 })
  
  if (connStatus.authInfo.authenticatedUsers.length > 0) {
    print("  ✅ Authentication is enabled")
    print(`  Current user: ${JSON.stringify(connStatus.authInfo.authenticatedUsers)}`)
  } else {
    print("  ⚠️  WARNING: No authentication detected!")
  }
  
  // 5. Security recommendations
  print("\n\n5. SECURITY RECOMMENDATIONS:")
  print("=" .repeat(50))
  
  const recommendations = []
  
  if (adminUsers.length > 3) {
    recommendations.push("⚠️  Too many superuser accounts. Review and remove unnecessary ones.")
  }
  
  // Check for users with simple passwords (if audit log available)
  recommendations.push("✅ Enforce strong password policy")
  recommendations.push("✅ Enable TLS/SSL for all connections")
  recommendations.push("✅ Enable audit logging (Enterprise)")
  recommendations.push("✅ Regular security audits")
  recommendations.push("✅ Implement IP whitelisting")
  
  recommendations.forEach(rec => print(`  ${rec}`))
  
  print("\n" + "=" .repeat(50))
  print("Audit completed at: " + new Date())
}

// Run audit
auditSecurity()
```

**Usage:**
```bash
mongosh --tls --tlsCAFile mongodb.pem \
  -u admin -p SecureAdmin@2025 --authenticationDatabase admin \
  security-audit.js
```

</details>

---

## Exercise 8: Implement Security Best Practices (⭐⭐⭐)

### Yêu cầu

Implement các security best practices sau:

1. Create production-ready user structure:
   - Application user với least privilege
   - Monitoring user
   - Backup user
   - Emergency admin user

2. Setup network security:
   - Bind to specific IP
   - Configure firewall rules (document only)

3. Create security checklist script

### Đáp án

<details>
<summary>Xem đáp án</summary>

```javascript
// Connect as admin
mongosh --tls --tlsCAFile mongodb.pem \
  -u admin -p SecureAdmin@2025 --authenticationDatabase admin

// 1. Create production users

// Application user (least privilege)
use myapp
db.createRole({
  role: "appRole",
  privileges: [
    {
      resource: { db: "myapp", collection: "users" },
      actions: ["find", "insert", "update"]
    },
    {
      resource: { db: "myapp", collection: "sessions" },
      actions: ["find", "insert", "update", "remove"]
    },
    {
      resource: { db: "myapp", collection: "data" },
      actions: ["find", "insert", "update"]
    }
  ],
  roles: []
})

db.createUser({
  user: "app_prod",
  pwd: "AppPr0d@Secur3!2025",
  roles: ["appRole"]
})

// Monitoring user
use admin
db.createUser({
  user: "monitor_user",
  pwd: "M0nit0r@Secur3!2025",
  roles: [
    { role: "clusterMonitor", db: "admin" },
    { role: "read", db: "local" }
  ]
})

// Backup user
db.createUser({
  user: "backup_user",
  pwd: "Backup@Secur3!2025",
  roles: [
    { role: "backup", db: "admin" },
    { role: "restore", db: "admin" }
  ]
})

// Emergency admin (use sparingly)
db.createUser({
  user: "emergency_admin",
  pwd: "Em3rg3ncy@Adm1n!2025",
  roles: [
    { role: "root", db: "admin" }
  ]
})

// 2. Network security configuration

// Create mongod.conf with security settings
```

```yaml
# mongod-production.conf
storage:
  dbPath: /var/lib/mongodb

systemLog:
  destination: file
  path: /var/log/mongodb/mongod.log
  logAppend: true

net:
  port: 27017
  bindIp: 127.0.0.1,10.0.1.5  # Localhost + private IP only
  tls:
    mode: requireTLS
    certificateKeyFile: /etc/ssl/mongodb.pem
    CAFile: /etc/ssl/ca.pem

security:
  authorization: enabled
  
processManagement:
  fork: true
  pidFilePath: /var/run/mongodb/mongod.pid
```

```bash
# Firewall rules (Ubuntu/Debian)
# Allow MongoDB only from application servers
sudo ufw allow from 10.0.1.0/24 to any port 27017
sudo ufw deny 27017

# Firewall rules (CentOS/RHEL)
sudo firewall-cmd --permanent --add-rich-rule='rule family="ipv4" source address="10.0.1.0/24" port protocol="tcp" port="27017" accept'
sudo firewall-cmd --reload
```

```javascript
// 3. Security checklist script
// security-checklist.js

function securityChecklist() {
  print("\n=== MONGODB SECURITY CHECKLIST ===\n")
  
  const checks = []
  
  // Check 1: Authentication enabled
  try {
    const connStatus = db.adminCommand({ connectionStatus: 1 })
    if (connStatus.authInfo.authenticatedUsers.length > 0) {
      checks.push({ name: "Authentication", status: "✅ PASS", message: "Authentication is enabled" })
    } else {
      checks.push({ name: "Authentication", status: "❌ FAIL", message: "Authentication is NOT enabled" })
    }
  } catch (e) {
    checks.push({ name: "Authentication", status: "❌ FAIL", message: e.message })
  }
  
  // Check 2: TLS enabled
  const serverStatus = db.adminCommand({ serverStatus: 1 })
  if (serverStatus.security && serverStatus.security.SSLServerSubjectName) {
    checks.push({ name: "TLS/SSL", status: "✅ PASS", message: "TLS is enabled" })
  } else {
    checks.push({ name: "TLS/SSL", status: "⚠️  WARN", message: "TLS may not be enabled" })
  }
  
  // Check 3: Superuser count
  const superusers = db.getSiblingDB("admin").system.users.find({
    "roles.role": "root"
  }).count()
  
  if (superusers <= 2) {
    checks.push({ name: "Superuser Count", status: "✅ PASS", message: `${superusers} superuser(s)` })
  } else {
    checks.push({ name: "Superuser Count", status: "⚠️  WARN", message: `${superusers} superuser(s) - consider reducing` })
  }
  
  // Check 4: Bind IP
  const cmdLineOpts = db.adminCommand({ getCmdLineOpts: 1 })
  const bindIp = cmdLineOpts.parsed.net?.bindIp || "0.0.0.0"
  
  if (bindIp !== "0.0.0.0" && bindIp !== "::") {
    checks.push({ name: "Bind IP", status: "✅ PASS", message: `Bound to: ${bindIp}` })
  } else {
    checks.push({ name: "Bind IP", status: "❌ FAIL", message: "Bound to all interfaces (0.0.0.0)" })
  }
  
  // Check 5: Authorization
  if (cmdLineOpts.parsed.security?.authorization === "enabled") {
    checks.push({ name: "Authorization", status: "✅ PASS", message: "Authorization is enabled" })
  } else {
    checks.push({ name: "Authorization", status: "❌ FAIL", message: "Authorization is NOT enabled" })
  }
  
  // Print results
  checks.forEach(check => {
    print(`${check.status} ${check.name}`)
    print(`   ${check.message}\n`)
  })
  
  // Summary
  const passed = checks.filter(c => c.status.includes("✅")).length
  const failed = checks.filter(c => c.status.includes("❌")).length
  const warnings = checks.filter(c => c.status.includes("⚠️")).length
  
  print("=" .repeat(50))
  print(`Summary: ${passed} passed, ${failed} failed, ${warnings} warnings`)
  print("=" .repeat(50))
}

securityChecklist()
```

**Usage:**
```bash
mongosh --tls --tlsCAFile mongodb.pem \
  -u admin -p SecureAdmin@2025 --authenticationDatabase admin \
  security-checklist.js
```

</details>

---

## 📝 Tóm Tắt

### Key Learnings

1. **Authentication**: Always enable, use strong passwords
2. **Authorization**: Least privilege principle, RBAC
3. **Encryption**: TLS for in-transit, at-rest for sensitive data
4. **Network**: Bind to specific IPs, firewall rules
5. **Monitoring**: Audit logs, regular security audits

### Security Checklist

```
✅ Authentication enabled
✅ Strong passwords enforced
✅ Least privilege roles
✅ TLS/SSL configured
✅ Bind to specific IPs
✅ Firewall rules configured
✅ Audit logging enabled
✅ Regular security audits
✅ No default credentials
✅ Monitoring and alerting
```

### Best Practices

```
✅ Never use root role for applications
✅ Create custom roles for specific use cases
✅ Rotate passwords regularly
✅ Monitor failed login attempts
✅ Keep MongoDB updated
✅ Regular security audits
✅ Document security procedures
```

---

**Hoàn thành!** Bạn đã nắm vững MongoDB security. 🎉

