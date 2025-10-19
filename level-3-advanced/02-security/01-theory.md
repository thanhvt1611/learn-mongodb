# Module 3.2: Security - Theory

## 📚 Mục Tiêu Học Tập

Sau khi hoàn thành module này, bạn sẽ:
- ✅ Hiểu các security threats trong MongoDB
- ✅ Implement authentication mechanisms
- ✅ Sử dụng Role-Based Access Control (RBAC)
- ✅ Enable encryption (at-rest và in-transit)
- ✅ Setup audit logging
- ✅ Apply security best practices

---

## 1. Security Overview

### 1.1 Security Threats

```
Common Threats:
❌ Unauthorized access
❌ Data breaches
❌ Man-in-the-middle attacks
❌ Injection attacks
❌ Privilege escalation
❌ Data tampering
```

### 1.2 Security Layers

```
┌─────────────────────────────────────┐
│  Network Security                   │
│  - Firewall, IP whitelisting        │
└─────────────────────────────────────┘
           ▼
┌─────────────────────────────────────┐
│  Authentication                     │
│  - SCRAM, x.509, LDAP, Kerberos    │
└─────────────────────────────────────┘
           ▼
┌─────────────────────────────────────┐
│  Authorization (RBAC)               │
│  - Roles, Privileges                │
└─────────────────────────────────────┘
           ▼
┌─────────────────────────────────────┐
│  Encryption                         │
│  - TLS/SSL, Encryption at-rest     │
└─────────────────────────────────────┘
           ▼
┌─────────────────────────────────────┐
│  Auditing                           │
│  - Audit logs, Monitoring           │
└─────────────────────────────────────┘
```

---

## 2. Authentication

### 2.1 Authentication Mechanisms

#### SCRAM (Default)

**SCRAM-SHA-256** (Salted Challenge Response Authentication Mechanism):

```javascript
// Create user with SCRAM
db.createUser({
  user: "admin",
  pwd: "securePassword123",
  roles: ["root"]
})

// Connect with authentication
mongosh -u admin -p securePassword123 --authenticationDatabase admin
```

**Ưu điểm:**
- ✅ Secure password hashing
- ✅ Salt + iterations
- ✅ Default mechanism

#### x.509 Certificate

```javascript
// Create user with x.509
db.getSiblingDB("$external").createUser({
  user: "CN=myClient,OU=IT,O=MyCompany,L=HCM,ST=HCM,C=VN",
  roles: [
    { role: "readWrite", db: "mydb" }
  ]
})

// Connect with certificate
mongosh --tls \
  --tlsCAFile ca.pem \
  --tlsCertificateKeyFile client.pem \
  --authenticationDatabase '$external' \
  --authenticationMechanism MONGODB-X509
```

**Ưu điểm:**
- ✅ No password transmission
- ✅ Certificate-based trust
- ✅ Suitable for automation

#### LDAP

```javascript
// Configure LDAP
security:
  authorization: enabled
  ldap:
    servers: "ldap.example.com"
    bind:
      queryUser: "cn=admin,dc=example,dc=com"
      queryPassword: "password"
    userToDNMapping:
      '[
        {
          match: "(.+)",
          substitution: "cn={0},ou=users,dc=example,dc=com"
        }
      ]'
```

**Ưu điểm:**
- ✅ Centralized user management
- ✅ Integration với enterprise systems
- ✅ Single sign-on

### 2.2 Enable Authentication

```bash
# 1. Start MongoDB without auth
mongod --dbpath /data/db

# 2. Create admin user
mongosh
use admin
db.createUser({
  user: "admin",
  pwd: "securePassword123",
  roles: ["root"]
})

# 3. Restart with auth enabled
mongod --dbpath /data/db --auth

# 4. Connect with authentication
mongosh -u admin -p securePassword123 --authenticationDatabase admin
```

---

## 3. Authorization (RBAC)

### 3.1 Built-in Roles

#### Database Roles

```javascript
// Read role
{ role: "read", db: "mydb" }
// - find, aggregate, count, distinct

// ReadWrite role
{ role: "readWrite", db: "mydb" }
// - read + insert, update, delete, createIndex

// dbAdmin role
{ role: "dbAdmin", db: "mydb" }
// - Manage database (indexes, stats, profiling)

// dbOwner role
{ role: "dbOwner", db: "mydb" }
// - readWrite + dbAdmin + userAdmin
```

#### Cluster Roles

```javascript
// clusterAdmin
{ role: "clusterAdmin", db: "admin" }
// - Manage cluster (sharding, replication)

// clusterMonitor
{ role: "clusterMonitor", db: "admin" }
// - Read cluster stats

// hostManager
{ role: "hostManager", db: "admin" }
// - Monitor and manage servers
```

#### Backup/Restore Roles

```javascript
// backup
{ role: "backup", db: "admin" }
// - Backup database

// restore
{ role: "restore", db: "admin" }
// - Restore database
```

#### Superuser Roles

```javascript
// root
{ role: "root", db: "admin" }
// - All privileges on all databases
```

### 3.2 Create Users with Roles

```javascript
// Read-only user
db.createUser({
  user: "reader",
  pwd: "readerPass123",
  roles: [
    { role: "read", db: "mydb" }
  ]
})

// Read-write user
db.createUser({
  user: "writer",
  pwd: "writerPass123",
  roles: [
    { role: "readWrite", db: "mydb" }
  ]
})

// Admin user
db.createUser({
  user: "admin",
  pwd: "adminPass123",
  roles: [
    { role: "dbOwner", db: "mydb" },
    { role: "clusterMonitor", db: "admin" }
  ]
})

// Multiple databases
db.createUser({
  user: "multidb",
  pwd: "multiPass123",
  roles: [
    { role: "readWrite", db: "db1" },
    { role: "read", db: "db2" },
    { role: "dbAdmin", db: "db3" }
  ]
})
```

### 3.3 Custom Roles

```javascript
// Create custom role
db.createRole({
  role: "customAnalyst",
  privileges: [
    {
      resource: { db: "analytics", collection: "" },
      actions: ["find", "aggregate"]
    },
    {
      resource: { db: "analytics", collection: "reports" },
      actions: ["find", "aggregate", "insert"]
    }
  ],
  roles: []
})

// Assign custom role to user
db.createUser({
  user: "analyst",
  pwd: "analystPass123",
  roles: ["customAnalyst"]
})
```

### 3.4 Manage Users and Roles

```javascript
// View users
db.getUsers()

// View user info
db.getUser("username")

// Grant role to user
db.grantRolesToUser("username", [
  { role: "readWrite", db: "newdb" }
])

// Revoke role from user
db.revokeRolesFromUser("username", [
  { role: "read", db: "olddb" }
])

// Update user password
db.updateUser("username", {
  pwd: "newPassword123"
})

// Drop user
db.dropUser("username")

// View roles
db.getRoles()

// View role privileges
db.getRole("roleName", { showPrivileges: true })
```

---

## 4. Encryption

### 4.1 Encryption In-Transit (TLS/SSL)

**Setup TLS:**

```bash
# 1. Generate certificates
openssl req -newkey rsa:2048 -nodes -keyout mongodb.key -x509 -days 365 -out mongodb.crt

# Combine key and cert
cat mongodb.key mongodb.crt > mongodb.pem

# 2. Start MongoDB with TLS
mongod --tlsMode requireTLS \
       --tlsCertificateKeyFile mongodb.pem \
       --dbpath /data/db

# 3. Connect with TLS
mongosh --tls \
        --tlsCAFile mongodb.pem \
        --host localhost
```

**TLS Modes:**

```yaml
# mongod.conf
net:
  tls:
    mode: requireTLS        # Require TLS for all connections
    # mode: preferTLS       # Prefer TLS but allow non-TLS
    # mode: allowTLS        # Allow both TLS and non-TLS
    certificateKeyFile: /path/to/mongodb.pem
    CAFile: /path/to/ca.pem
```

### 4.2 Encryption At-Rest

**MongoDB Enterprise Feature:**

```yaml
# mongod.conf
security:
  enableEncryption: true
  encryptionKeyFile: /path/to/keyfile
  encryptionCipherMode: AES256-CBC
```

**Key Management:**

```javascript
// Using KMIP (Key Management Interoperability Protocol)
security:
  enableEncryption: true
  kmip:
    serverName: kmip.example.com
    port: 5696
    clientCertificateFile: /path/to/client.pem
```

### 4.3 Client-Side Field Level Encryption (CSFLE)

```javascript
const { MongoClient, ClientEncryption } = require('mongodb')

// Setup encryption
const client = new MongoClient(uri, {
  autoEncryption: {
    keyVaultNamespace: 'encryption.__keyVault',
    kmsProviders: {
      local: {
        key: Buffer.from('...') // 96-byte master key
      }
    }
  }
})

// Create encrypted collection
await db.createCollection('users', {
  validator: {
    $jsonSchema: {
      properties: {
        ssn: {
          encrypt: {
            keyId: [dataKeyId],
            bsonType: 'string',
            algorithm: 'AEAD_AES_256_CBC_HMAC_SHA_512-Deterministic'
          }
        }
      }
    }
  }
})

// Insert with automatic encryption
await db.users.insertOne({
  name: 'John Doe',
  ssn: '123-45-6789'  // Automatically encrypted
})
```

---

## 5. Network Security

### 5.1 IP Whitelisting

```yaml
# mongod.conf
net:
  bindIp: 127.0.0.1,192.168.1.100
  # Only allow connections from these IPs
```

### 5.2 Firewall Rules

```bash
# Allow MongoDB port only from specific IP
sudo ufw allow from 192.168.1.0/24 to any port 27017

# Block all other connections
sudo ufw deny 27017
```

### 5.3 VPC and Security Groups (Cloud)

```
AWS Security Group:
- Inbound: Port 27017 from application servers only
- Outbound: All traffic

VPC:
- Private subnet for MongoDB
- No public IP
- Access via VPN or bastion host
```

---

## 6. Audit Logging

### 6.1 Enable Auditing (Enterprise)

```yaml
# mongod.conf
auditLog:
  destination: file
  format: JSON
  path: /var/log/mongodb/audit.json
  filter: '{ atype: { $in: ["authenticate", "createUser", "dropUser"] } }'
```

### 6.2 Audit Events

```javascript
// Authentication events
{ atype: "authenticate", result: 0 }  // Success
{ atype: "authenticate", result: 18 } // Failed

// Authorization events
{ atype: "authCheck", result: 0 }     // Allowed
{ atype: "authCheck", result: 13 }    // Denied

// User management
{ atype: "createUser" }
{ atype: "dropUser" }
{ atype: "updateUser" }

// Database operations
{ atype: "createCollection" }
{ atype: "dropCollection" }
{ atype: "dropDatabase" }
```

### 6.3 Audit Filter Examples

```javascript
// Audit all authentication failures
{
  atype: "authenticate",
  result: { $ne: 0 }
}

// Audit specific user actions
{
  "param.user": "admin"
}

// Audit specific database operations
{
  atype: { $in: ["dropDatabase", "dropCollection"] }
}

// Audit write operations on specific collection
{
  atype: "authCheck",
  "param.ns": "mydb.sensitiveCollection",
  "param.command": { $in: ["insert", "update", "delete"] }
}
```

---

## 7. Security Best Practices

### 7.1 Authentication

```
✅ Always enable authentication
✅ Use strong passwords (min 12 chars, mixed case, numbers, symbols)
✅ Rotate passwords regularly
✅ Use x.509 for service accounts
✅ Implement MFA where possible
✅ Disable anonymous access
```

### 7.2 Authorization

```
✅ Principle of least privilege
✅ Create specific roles for each use case
✅ Avoid using root role
✅ Regular audit of user permissions
✅ Remove unused users
```

### 7.3 Network

```
✅ Use TLS/SSL for all connections
✅ Bind to specific IPs only
✅ Use firewall rules
✅ Deploy in private network
✅ Use VPN for remote access
```

### 7.4 Encryption

```
✅ Enable encryption in-transit (TLS)
✅ Enable encryption at-rest (Enterprise)
✅ Use CSFLE for sensitive fields
✅ Secure key management
✅ Rotate encryption keys
```

### 7.5 Monitoring

```
✅ Enable audit logging
✅ Monitor failed authentication attempts
✅ Alert on suspicious activities
✅ Regular security audits
✅ Keep MongoDB updated
```

---

## 8. Security Checklist

### Production Deployment

```
□ Authentication enabled
□ TLS/SSL configured
□ Firewall rules configured
□ IP whitelisting enabled
□ Strong passwords enforced
□ Least privilege roles assigned
□ Audit logging enabled
□ Encryption at-rest enabled (if Enterprise)
□ Regular backups configured
□ Monitoring and alerting setup
□ Security patches applied
□ Network isolated (VPC/private subnet)
□ No default ports exposed publicly
□ Admin access restricted
□ Regular security audits scheduled
```

---

## 📝 Tóm Tắt

### Security Layers

1. **Network**: Firewall, IP whitelisting, VPC
2. **Authentication**: SCRAM, x.509, LDAP
3. **Authorization**: RBAC, custom roles
4. **Encryption**: TLS (in-transit), at-rest, CSFLE
5. **Auditing**: Audit logs, monitoring

### Key Commands

```javascript
// Enable auth
db.createUser({ user: "...", pwd: "...", roles: [...] })

// Grant roles
db.grantRolesToUser("user", [{ role: "...", db: "..." }])

// Custom role
db.createRole({ role: "...", privileges: [...], roles: [] })
```

### Best Practices

```
Defense in Depth = Multiple security layers
Least Privilege = Minimum necessary permissions
Regular Audits = Continuous monitoring and review
```

---

## 🎯 Câu Hỏi Ôn Tập

1. Sự khác biệt giữa authentication và authorization?
2. Khi nào nên sử dụng x.509 thay vì SCRAM?
3. Built-in role nào phù hợp cho read-only analyst?
4. TLS/SSL bảo vệ khỏi threat nào?
5. Audit logging giúp gì trong security?

---

**Next:** [02-practice.md](./02-practice.md) - Implement security measures

