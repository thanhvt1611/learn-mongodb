# Module 3.2: Security - Practice

## 🎯 Mục Tiêu

Trong bài thực hành này, bạn sẽ:
- ✅ Enable authentication trên MongoDB
- ✅ Create users với different roles
- ✅ Implement RBAC
- ✅ Setup TLS/SSL
- ✅ Configure audit logging
- ✅ Test security measures

---

## 1. Setup Environment

### 1.1 Start MongoDB Without Auth

```bash
# Create data directory
mkdir -p data/db

# Start MongoDB without authentication
mongod --dbpath data/db --port 27017
```

---

## 2. Enable Authentication

### 2.1 Create Admin User

```javascript
// Connect to MongoDB
mongosh --port 27017

// Switch to admin database
use admin

// Create admin user
db.createUser({
  user: "admin",
  pwd: "Admin@123456",
  roles: [
    { role: "root", db: "admin" }
  ]
})

// Verify user created
db.getUsers()

// Exit
exit
```

**Output:**
```javascript
{
  users: [
    {
      _id: 'admin.admin',
      userId: UUID("..."),
      user: 'admin',
      db: 'admin',
      roles: [ { role: 'root', db: 'admin' } ]
    }
  ],
  ok: 1
}
```

### 2.2 Restart with Authentication

```bash
# Stop MongoDB
mongosh --port 27017 --eval "db.adminCommand({ shutdown: 1 })"

# Start with authentication enabled
mongod --dbpath data/db --port 27017 --auth
```

### 2.3 Connect with Authentication

```bash
# Method 1: Username and password
mongosh --port 27017 -u admin -p Admin@123456 --authenticationDatabase admin

# Method 2: Connection string
mongosh "mongodb://admin:Admin@123456@localhost:27017/?authSource=admin"

# Method 3: Connect then authenticate
mongosh --port 27017
use admin
db.auth("admin", "Admin@123456")
```

---

## 3. Create Users with Different Roles

### 3.1 Read-Only User

```javascript
// Connect as admin
mongosh -u admin -p Admin@123456 --authenticationDatabase admin

// Switch to target database
use myapp

// Create read-only user
db.createUser({
  user: "reader",
  pwd: "Reader@123",
  roles: [
    { role: "read", db: "myapp" }
  ]
})

// Test read-only user
exit

// Connect as reader
mongosh -u reader -p Reader@123 --authenticationDatabase myapp

use myapp

// Insert test data (as admin first)
// ... switch back to admin ...
db.products.insertOne({ name: "Product 1", price: 100 })

// Try to read (should work)
db.products.find()

// Try to write (should fail)
db.products.insertOne({ name: "Product 2", price: 200 })
// Error: not authorized
```

### 3.2 Read-Write User

```javascript
// Connect as admin
mongosh -u admin -p Admin@123456 --authenticationDatabase admin

use myapp

// Create read-write user
db.createUser({
  user: "writer",
  pwd: "Writer@123",
  roles: [
    { role: "readWrite", db: "myapp" }
  ]
})

// Test read-write user
exit

// Connect as writer
mongosh -u writer -p Writer@123 --authenticationDatabase myapp

use myapp

// Try to read (should work)
db.products.find()

// Try to write (should work)
db.products.insertOne({ name: "Product 2", price: 200 })

// Try to create index (should fail - needs dbAdmin)
db.products.createIndex({ name: 1 })
// Error: not authorized
```

### 3.3 Database Admin User

```javascript
// Connect as admin
mongosh -u admin -p Admin@123456 --authenticationDatabase admin

use myapp

// Create database admin user
db.createUser({
  user: "dbadmin",
  pwd: "DbAdmin@123",
  roles: [
    { role: "dbAdmin", db: "myapp" },
    { role: "readWrite", db: "myapp" }
  ]
})

// Test database admin user
exit

// Connect as dbadmin
mongosh -u dbadmin -p DbAdmin@123 --authenticationDatabase myapp

use myapp

// Create index (should work)
db.products.createIndex({ name: 1 })

// View stats (should work)
db.stats()

// Create user (should fail - needs userAdmin)
db.createUser({
  user: "test",
  pwd: "test123",
  roles: ["read"]
})
// Error: not authorized
```

### 3.4 Multi-Database User

```javascript
// Connect as admin
mongosh -u admin -p Admin@123456 --authenticationDatabase admin

use admin

// Create user with access to multiple databases
db.createUser({
  user: "multidb",
  pwd: "MultiDb@123",
  roles: [
    { role: "readWrite", db: "app1" },
    { role: "read", db: "app2" },
    { role: "dbAdmin", db: "app3" }
  ]
})

// Test multi-database user
exit

// Connect as multidb
mongosh -u multidb -p MultiDb@123 --authenticationDatabase admin

// Test app1 (readWrite)
use app1
db.data.insertOne({ test: 1 })  // Should work
db.data.find()                   // Should work

// Test app2 (read only)
use app2
db.data.find()                   // Should work
db.data.insertOne({ test: 1 })  // Should fail

// Test app3 (dbAdmin + readWrite from previous)
use app3
db.data.createIndex({ field: 1 })  // Should work
```

---

## 4. Custom Roles

### 4.1 Create Custom Role

```javascript
// Connect as admin
mongosh -u admin -p Admin@123456 --authenticationDatabase admin

use myapp

// Create custom analyst role
db.createRole({
  role: "dataAnalyst",
  privileges: [
    {
      resource: { db: "myapp", collection: "" },
      actions: ["find", "aggregate"]
    },
    {
      resource: { db: "myapp", collection: "reports" },
      actions: ["find", "aggregate", "insert", "update"]
    }
  ],
  roles: []
})

// View role details
db.getRole("dataAnalyst", { showPrivileges: true })

// Create user with custom role
db.createUser({
  user: "analyst",
  pwd: "Analyst@123",
  roles: ["dataAnalyst"]
})

// Test custom role
exit

// Connect as analyst
mongosh -u analyst -p Analyst@123 --authenticationDatabase myapp

use myapp

// Can read all collections
db.products.find()
db.orders.find()

// Can aggregate
db.products.aggregate([
  { $group: { _id: "$category", total: { $sum: 1 } } }
])

// Can write to reports
db.reports.insertOne({ 
  reportDate: new Date(), 
  summary: "Daily sales" 
})

// Cannot write to other collections
db.products.insertOne({ name: "Test" })
// Error: not authorized
```

### 4.2 Create Application Role

```javascript
// Connect as admin
mongosh -u admin -p Admin@123456 --authenticationDatabase admin

use myapp

// Create application role with specific permissions
db.createRole({
  role: "appBackend",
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
      resource: { db: "myapp", collection: "logs" },
      actions: ["insert"]
    }
  ],
  roles: []
})

// Create application user
db.createUser({
  user: "appuser",
  pwd: "AppUser@123",
  roles: ["appBackend"]
})
```

---

## 5. Setup TLS/SSL

### 5.1 Generate Self-Signed Certificate

```bash
# Generate private key and certificate
openssl req -newkey rsa:2048 -nodes -keyout mongodb.key -x509 -days 365 -out mongodb.crt \
  -subj "/C=VN/ST=HCM/L=HCM/O=MyCompany/OU=IT/CN=localhost"

# Combine key and certificate
cat mongodb.key mongodb.crt > mongodb.pem

# Set permissions
chmod 600 mongodb.pem
```

### 5.2 Start MongoDB with TLS

```bash
# Stop current MongoDB
mongosh -u admin -p Admin@123456 --authenticationDatabase admin \
  --eval "db.adminCommand({ shutdown: 1 })"

# Start with TLS
mongod --dbpath data/db \
       --port 27017 \
       --auth \
       --tlsMode requireTLS \
       --tlsCertificateKeyFile mongodb.pem
```

### 5.3 Connect with TLS

```bash
# Connect with TLS
mongosh --tls \
        --tlsCAFile mongodb.pem \
        --tlsCertificateKeyFile mongodb.pem \
        -u admin -p Admin@123456 \
        --authenticationDatabase admin

# Or with connection string
mongosh "mongodb://admin:Admin@123456@localhost:27017/?authSource=admin&tls=true&tlsCAFile=mongodb.pem"
```

### 5.4 Verify TLS Connection

```javascript
// Check connection status
db.adminCommand({ connectionStatus: 1 })

// Look for TLS info in output
// Should show: "authenticatedUsersSaslSupportedMechs" with TLS info
```

---

## 6. Role Management

### 6.1 Grant Additional Roles

```javascript
// Connect as admin
mongosh --tls --tlsCAFile mongodb.pem \
  -u admin -p Admin@123456 --authenticationDatabase admin

use myapp

// Grant additional role to existing user
db.grantRolesToUser("writer", [
  { role: "dbAdmin", db: "myapp" }
])

// Verify
db.getUser("writer")
```

### 6.2 Revoke Roles

```javascript
// Revoke role from user
db.revokeRolesFromUser("writer", [
  { role: "dbAdmin", db: "myapp" }
])

// Verify
db.getUser("writer")
```

### 6.3 Update User Password

```javascript
// Update password
db.updateUser("writer", {
  pwd: "NewWriter@123"
})

// Test new password
exit

mongosh --tls --tlsCAFile mongodb.pem \
  -u writer -p NewWriter@123 --authenticationDatabase myapp
```

### 6.4 Drop User

```javascript
// Connect as admin
mongosh --tls --tlsCAFile mongodb.pem \
  -u admin -p Admin@123456 --authenticationDatabase admin

use myapp

// Drop user
db.dropUser("analyst")

// Verify
db.getUsers()
```

---

## 7. Audit Logging (Enterprise Only)

### 7.1 Enable Audit Logging

```yaml
# Create mongod.conf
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

auditLog:
  destination: file
  format: JSON
  path: logs/audit.json
```

```bash
# Start with config file
mongod --config mongod.conf
```

### 7.2 Audit Filter Examples

```yaml
# Audit authentication events only
auditLog:
  destination: file
  format: JSON
  path: logs/audit.json
  filter: '{ atype: "authenticate" }'
```

```yaml
# Audit failed authentication
auditLog:
  destination: file
  format: JSON
  path: logs/audit.json
  filter: '{ atype: "authenticate", result: { $ne: 0 } }'
```

```yaml
# Audit specific user actions
auditLog:
  destination: file
  format: JSON
  path: logs/audit.json
  filter: '{ "param.user": "admin" }'
```

### 7.3 View Audit Logs

```bash
# View audit log
tail -f logs/audit.json

# Pretty print
cat logs/audit.json | jq '.'
```

**Sample audit log entry:**
```json
{
  "atype": "authenticate",
  "ts": { "$date": "2025-01-15T10:30:00.000Z" },
  "local": { "ip": "127.0.0.1", "port": 27017 },
  "remote": { "ip": "127.0.0.1", "port": 54321 },
  "users": [{ "user": "admin", "db": "admin" }],
  "roles": [{ "role": "root", "db": "admin" }],
  "param": {
    "user": "admin",
    "db": "admin",
    "mechanism": "SCRAM-SHA-256"
  },
  "result": 0
}
```

---

## 8. Security Testing

### 8.1 Test Authentication

```javascript
// Test valid credentials
mongosh --tls --tlsCAFile mongodb.pem \
  -u admin -p Admin@123456 --authenticationDatabase admin
// Should connect successfully

// Test invalid credentials
mongosh --tls --tlsCAFile mongodb.pem \
  -u admin -p WrongPassword --authenticationDatabase admin
// Should fail with authentication error
```

### 8.2 Test Authorization

```javascript
// Connect as reader
mongosh --tls --tlsCAFile mongodb.pem \
  -u reader -p Reader@123 --authenticationDatabase myapp

use myapp

// Test read (should work)
db.products.find()

// Test write (should fail)
db.products.insertOne({ name: "Test" })
// Error: not authorized on myapp to execute command

// Test admin operation (should fail)
db.createUser({ user: "test", pwd: "test", roles: ["read"] })
// Error: not authorized
```

### 8.3 Test Role Inheritance

```javascript
// Connect as admin
mongosh --tls --tlsCAFile mongodb.pem \
  -u admin -p Admin@123456 --authenticationDatabase admin

use myapp

// Create role that inherits from another
db.createRole({
  role: "seniorAnalyst",
  privileges: [
    {
      resource: { db: "myapp", collection: "reports" },
      actions: ["remove"]
    }
  ],
  roles: ["dataAnalyst"]  // Inherits from dataAnalyst
})

// Create user with inherited role
db.createUser({
  user: "senior",
  pwd: "Senior@123",
  roles: ["seniorAnalyst"]
})

// Test inherited permissions
exit

mongosh --tls --tlsCAFile mongodb.pem \
  -u senior -p Senior@123 --authenticationDatabase myapp

use myapp

// Can do everything dataAnalyst can do
db.products.find()
db.reports.insertOne({ test: 1 })

// Plus additional permissions
db.reports.deleteOne({ test: 1 })
```

---

## 9. Security Best Practices Implementation

### 9.1 Password Policy

```javascript
// Connect as admin
mongosh --tls --tlsCAFile mongodb.pem \
  -u admin -p Admin@123456 --authenticationDatabase admin

// Create user with strong password
db.createUser({
  user: "secureuser",
  pwd: "Str0ng!P@ssw0rd#2025",  // Min 12 chars, mixed case, numbers, symbols
  roles: [{ role: "readWrite", db: "myapp" }]
})
```

### 9.2 Least Privilege Principle

```javascript
// ❌ BAD: Giving root access
db.createUser({
  user: "appuser",
  pwd: "password",
  roles: [{ role: "root", db: "admin" }]
})

// ✅ GOOD: Specific permissions only
db.createUser({
  user: "appuser",
  pwd: "password",
  roles: [
    { role: "readWrite", db: "myapp" }
  ]
})
```

### 9.3 Regular User Audit

```javascript
// List all users
use admin
db.system.users.find({}, { user: 1, db: 1, roles: 1 }).pretty()

// Find users with root role
db.system.users.find({
  "roles.role": "root"
}).pretty()

// Find inactive users (implement custom logic)
// Remove users that haven't logged in for 90 days
```

---

## 10. Monitoring Security

### 10.1 Monitor Failed Logins

```javascript
// Check audit log for failed authentication
// In audit.json, look for:
// { "atype": "authenticate", "result": 18 }  // AuthenticationFailed
```

### 10.2 Monitor Privilege Escalation

```javascript
// Check audit log for role changes
// { "atype": "grantRolesToUser" }
// { "atype": "revokeRolesFromUser" }
```

### 10.3 Create Monitoring Script

```javascript
// monitor-security.js
const fs = require('fs')
const readline = require('readline')

async function monitorAuditLog() {
  const fileStream = fs.createReadStream('logs/audit.json')
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  })

  let failedLogins = 0
  let privilegeChanges = 0

  for await (const line of rl) {
    const entry = JSON.parse(line)
    
    // Count failed logins
    if (entry.atype === 'authenticate' && entry.result !== 0) {
      failedLogins++
      console.log(`Failed login: ${entry.param.user} from ${entry.remote.ip}`)
    }
    
    // Count privilege changes
    if (entry.atype === 'grantRolesToUser' || entry.atype === 'revokeRolesFromUser') {
      privilegeChanges++
      console.log(`Privilege change: ${entry.atype} for ${entry.param.user}`)
    }
  }

  console.log(`\nSummary:`)
  console.log(`Failed logins: ${failedLogins}`)
  console.log(`Privilege changes: ${privilegeChanges}`)
}

monitorAuditLog()
```

---

## 11. Cleanup

```bash
# Stop MongoDB
mongosh --tls --tlsCAFile mongodb.pem \
  -u admin -p Admin@123456 --authenticationDatabase admin \
  --eval "db.adminCommand({ shutdown: 1 })"

# Optional: Remove data
rm -rf data/
rm -rf logs/
rm mongodb.pem mongodb.key mongodb.crt
```

---

## 📝 Tóm Tắt

### Setup Steps

1. Create admin user
2. Restart with --auth
3. Create users with appropriate roles
4. Setup TLS/SSL
5. Enable audit logging (Enterprise)
6. Test security measures

### Key Commands

```javascript
// Create user
db.createUser({ user: "...", pwd: "...", roles: [...] })

// Grant roles
db.grantRolesToUser("user", [{ role: "...", db: "..." }])

// Create custom role
db.createRole({ role: "...", privileges: [...], roles: [] })

// Update password
db.updateUser("user", { pwd: "..." })
```

### Security Checklist

```
✅ Authentication enabled
✅ Strong passwords enforced
✅ Least privilege roles assigned
✅ TLS/SSL configured
✅ Audit logging enabled
✅ Regular security audits
```

---

**Next:** [03-exercises.md](./03-exercises.md) - Security exercises

