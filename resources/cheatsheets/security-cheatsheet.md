# MongoDB Security Cheatsheet

## 📋 Table of Contents
- [Authentication](#authentication)
- [Authorization (RBAC)](#authorization-rbac)
- [Encryption](#encryption)
- [Network Security](#network-security)
- [Auditing](#auditing)
- [Best Practices](#best-practices)

---

## Authentication

### Enable Authentication
```javascript
// Start MongoDB with authentication
mongod --auth --port 27017 --dbpath /data/db

// Or in config file (mongod.conf)
security:
  authorization: enabled
```

### Create Admin User
```javascript
// Connect without auth first
mongosh

// Switch to admin database
use admin

// Create admin user
db.createUser({
  user: "admin",
  pwd: "securePassword123",
  roles: [
    { role: "userAdminAnyDatabase", db: "admin" },
    { role: "readWriteAnyDatabase", db: "admin" },
    { role: "dbAdminAnyDatabase", db: "admin" }
  ]
})
```

### Create Database User
```javascript
// Connect as admin
mongosh -u admin -p securePassword123 --authenticationDatabase admin

// Switch to target database
use myapp

// Create user
db.createUser({
  user: "appUser",
  pwd: "appPassword123",
  roles: [
    { role: "readWrite", db: "myapp" }
  ]
})
```

### Authentication Methods

#### SCRAM (Default)
```javascript
// SCRAM-SHA-256 (recommended)
mongosh "mongodb://username:password@localhost:27017/database?authMechanism=SCRAM-SHA-256"

// SCRAM-SHA-1 (legacy)
mongosh "mongodb://username:password@localhost:27017/database?authMechanism=SCRAM-SHA-1"
```

#### X.509 Certificate
```javascript
// Start MongoDB with TLS
mongod --tlsMode requireTLS \
  --tlsCertificateKeyFile /path/to/server.pem \
  --tlsCAFile /path/to/ca.pem

// Connect with certificate
mongosh --tls \
  --tlsCertificateKeyFile /path/to/client.pem \
  --tlsCAFile /path/to/ca.pem \
  --authenticationDatabase '$external' \
  --authenticationMechanism MONGODB-X509
```

#### LDAP
```javascript
// Configure LDAP in mongod.conf
security:
  authorization: enabled
  ldap:
    servers: "ldap.example.com"
    bind:
      queryUser: "cn=admin,dc=example,dc=com"
      queryPassword: "password"
    userToDNMapping: '[{match: "(.+)", substitution: "cn={0},ou=users,dc=example,dc=com"}]'
```

---

## Authorization (RBAC)

### Built-in Roles

#### Database User Roles
```javascript
// Read only
{ role: "read", db: "myapp" }

// Read and write
{ role: "readWrite", db: "myapp" }
```

#### Database Admin Roles
```javascript
// Database admin
{ role: "dbAdmin", db: "myapp" }

// User admin
{ role: "userAdmin", db: "myapp" }

// Database owner (all privileges)
{ role: "dbOwner", db: "myapp" }
```

#### Cluster Admin Roles
```javascript
// Cluster admin
{ role: "clusterAdmin", db: "admin" }

// Cluster manager
{ role: "clusterManager", db: "admin" }

// Cluster monitor
{ role: "clusterMonitor", db: "admin" }

// Host manager
{ role: "hostManager", db: "admin" }
```

#### Backup/Restore Roles
```javascript
// Backup
{ role: "backup", db: "admin" }

// Restore
{ role: "restore", db: "admin" }
```

#### All-Database Roles
```javascript
// Read any database
{ role: "readAnyDatabase", db: "admin" }

// Read/write any database
{ role: "readWriteAnyDatabase", db: "admin" }

// User admin any database
{ role: "userAdminAnyDatabase", db: "admin" }

// DB admin any database
{ role: "dbAdminAnyDatabase", db: "admin" }
```

#### Superuser Roles
```javascript
// Root (all privileges)
{ role: "root", db: "admin" }
```

### Custom Roles

#### Create Custom Role
```javascript
use admin

db.createRole({
  role: "customAppRole",
  privileges: [
    {
      resource: { db: "myapp", collection: "users" },
      actions: ["find", "insert", "update"]
    },
    {
      resource: { db: "myapp", collection: "orders" },
      actions: ["find", "insert"]
    }
  ],
  roles: []
})
```

#### Grant Role to User
```javascript
db.grantRolesToUser("appUser", [
  { role: "customAppRole", db: "admin" }
])
```

#### Revoke Role from User
```javascript
db.revokeRolesFromUser("appUser", [
  { role: "customAppRole", db: "admin" }
])
```

### Privilege Actions

#### Read Actions
- `find` - Query documents
- `listCollections` - List collections
- `listIndexes` - List indexes

#### Write Actions
- `insert` - Insert documents
- `update` - Update documents
- `remove` - Delete documents

#### Database Management
- `createCollection` - Create collections
- `dropCollection` - Drop collections
- `createIndex` - Create indexes
- `dropIndex` - Drop indexes

#### User Management
- `createUser` - Create users
- `dropUser` - Drop users
- `grantRole` - Grant roles
- `revokeRole` - Revoke roles

---

## Encryption

### Encryption at Rest

#### Using LUKS (Linux)
```bash
# Create encrypted volume
cryptsetup luksFormat /dev/sdb
cryptsetup luksOpen /dev/sdb mongodb_data

# Format and mount
mkfs.ext4 /dev/mapper/mongodb_data
mount /dev/mapper/mongodb_data /data/db
```

#### MongoDB Enterprise Encryption
```yaml
# mongod.conf
security:
  enableEncryption: true
  encryptionKeyFile: /path/to/keyfile
```

### Encryption in Transit (TLS/SSL)

#### Generate Certificates
```bash
# Generate CA
openssl genrsa -out ca.key 4096
openssl req -new -x509 -days 3650 -key ca.key -out ca.crt

# Generate server certificate
openssl genrsa -out server.key 4096
openssl req -new -key server.key -out server.csr
openssl x509 -req -days 3650 -in server.csr -CA ca.crt -CAkey ca.key -set_serial 01 -out server.crt

# Combine for MongoDB
cat server.key server.crt > server.pem
```

#### Configure TLS
```yaml
# mongod.conf
net:
  tls:
    mode: requireTLS
    certificateKeyFile: /path/to/server.pem
    CAFile: /path/to/ca.crt
```

#### Connect with TLS
```javascript
mongosh "mongodb://localhost:27017" \
  --tls \
  --tlsCertificateKeyFile /path/to/client.pem \
  --tlsCAFile /path/to/ca.crt
```

### Field-Level Encryption

#### Client-Side Field Level Encryption (CSFLE)
```javascript
const { MongoClient, ClientEncryption } = require('mongodb')

// Key vault namespace
const keyVaultNamespace = 'encryption.__keyVault'

// KMS provider
const kmsProviders = {
  local: {
    key: Buffer.from('your-96-byte-master-key', 'base64')
  }
}

// Auto encryption options
const autoEncryptionOpts = {
  keyVaultNamespace,
  kmsProviders,
  schemaMap: {
    'myapp.users': {
      bsonType: 'object',
      properties: {
        ssn: {
          encrypt: {
            bsonType: 'string',
            algorithm: 'AEAD_AES_256_CBC_HMAC_SHA_512-Deterministic',
            keyId: [dataKeyId]
          }
        }
      }
    }
  }
}

// Create encrypted client
const client = new MongoClient(uri, { autoEncryption: autoEncryptionOpts })
```

---

## Network Security

### IP Whitelisting
```yaml
# mongod.conf
net:
  bindIp: 127.0.0.1,10.0.0.5
  port: 27017
```

### Firewall Rules
```bash
# UFW (Ubuntu)
sudo ufw allow from 10.0.0.0/24 to any port 27017
sudo ufw enable

# iptables
sudo iptables -A INPUT -p tcp -s 10.0.0.0/24 --dport 27017 -j ACCEPT
sudo iptables -A INPUT -p tcp --dport 27017 -j DROP
```

### VPN/SSH Tunnel
```bash
# SSH tunnel
ssh -L 27017:localhost:27017 user@mongodb-server

# Connect through tunnel
mongosh "mongodb://localhost:27017"
```

---

## Auditing

### Enable Auditing (Enterprise)
```yaml
# mongod.conf
auditLog:
  destination: file
  format: JSON
  path: /var/log/mongodb/audit.json
  filter: '{ atype: { $in: ["authenticate", "createUser", "dropUser"] } }'
```

### Audit Events
```javascript
// Authentication events
{ atype: "authenticate" }

// Authorization events
{ atype: "authCheck" }

// User management
{ atype: "createUser" }
{ atype: "dropUser" }
{ atype: "grantRolesToUser" }

// Database operations
{ atype: "createCollection" }
{ atype: "dropCollection" }
{ atype: "createIndex" }
```

### Query Audit Log
```bash
# View audit log
tail -f /var/log/mongodb/audit.json

# Filter specific events
grep "authenticate" /var/log/mongodb/audit.json | jq
```

---

## Best Practices

### Authentication & Authorization

✅ **Always enable authentication** in production  
✅ **Use strong passwords** (min 12 chars, mixed case, numbers, symbols)  
✅ **Follow principle of least privilege** (minimal required permissions)  
✅ **Create separate users** for each application  
✅ **Use custom roles** for fine-grained access control  
✅ **Regularly rotate passwords** and credentials  
✅ **Use X.509 certificates** for service-to-service auth  
✅ **Enable SCRAM-SHA-256** (default in MongoDB 4.0+)  

### Network Security

✅ **Use TLS/SSL** for all connections  
✅ **Bind to specific IPs** (not 0.0.0.0)  
✅ **Use firewall rules** to restrict access  
✅ **Use VPN** for remote access  
✅ **Change default port** (27017) if possible  
✅ **Disable HTTP interface** (deprecated)  
✅ **Use connection string with SSL** parameters  

### Encryption

✅ **Enable encryption at rest** for sensitive data  
✅ **Use TLS 1.2+** for encryption in transit  
✅ **Use CSFLE** for highly sensitive fields  
✅ **Rotate encryption keys** regularly  
✅ **Store keys securely** (KMS, vault)  
✅ **Encrypt backups**  

### Monitoring & Auditing

✅ **Enable auditing** for compliance  
✅ **Monitor failed login attempts**  
✅ **Log all admin operations**  
✅ **Set up alerts** for suspicious activity  
✅ **Regularly review audit logs**  
✅ **Monitor connection patterns**  

### General Security

✅ **Keep MongoDB updated** to latest stable version  
✅ **Run MongoDB as non-root user**  
✅ **Disable server-side JavaScript** if not needed  
✅ **Use read-only file system** for binaries  
✅ **Regular security audits**  
✅ **Backup encryption keys** separately  
✅ **Document security procedures**  
✅ **Train team on security practices**  

---

## Security Checklist

### Pre-Production
- [ ] Authentication enabled
- [ ] Strong passwords configured
- [ ] Custom roles created
- [ ] TLS/SSL configured
- [ ] Firewall rules set
- [ ] IP whitelisting configured
- [ ] Encryption at rest enabled
- [ ] Audit logging enabled

### Production
- [ ] Regular password rotation
- [ ] Monitor audit logs
- [ ] Review user permissions
- [ ] Update MongoDB regularly
- [ ] Backup encryption keys
- [ ] Test disaster recovery
- [ ] Security incident response plan
- [ ] Regular security audits

---

## Common Security Mistakes

❌ **Running without authentication**  
❌ **Using default passwords**  
❌ **Granting excessive permissions**  
❌ **Exposing MongoDB to internet**  
❌ **Not using TLS/SSL**  
❌ **Not encrypting backups**  
❌ **Not monitoring audit logs**  
❌ **Running as root user**  
❌ **Not updating MongoDB**  
❌ **Storing credentials in code**  

---

**Quick Links:**
- [CRUD Cheatsheet](./crud-cheatsheet.md)
- [Query Operators Cheatsheet](./query-operators-cheatsheet.md)
- [Aggregation Cheatsheet](./aggregation-cheatsheet.md)
- [Indexing Cheatsheet](./indexing-cheatsheet.md)

