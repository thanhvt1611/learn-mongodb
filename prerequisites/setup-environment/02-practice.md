# 🛠️ Setup Environment - Thực Hành

Thực hành cài đặt MongoDB bằng các phương pháp khác nhau.

---

## 🔧 Option 1: Local Installation

### Windows

**Bước 1: Download Installer**
1. Truy cập https://www.mongodb.com/try/download/community
2. Chọn Windows
3. Download MSI installer

**Bước 2: Run Installer**
1. Double-click MSI file
2. Accept license agreement
3. Choose installation path (default: `C:\Program Files\MongoDB`)
4. Choose "Install MongoDB as a Service"
5. Click Install

**Bước 3: Verify Installation**
```bash
mongod --version
```

**Bước 4: Start MongoDB**
```bash
# MongoDB should start automatically as service
# Or manually:
mongod
```

**Bước 5: Connect**
```bash
mongosh
```

---

### macOS (Homebrew)

**Bước 1: Install Homebrew**
```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

**Bước 2: Add MongoDB Tap**
```bash
brew tap mongodb/brew
```

**Bước 3: Install MongoDB**
```bash
brew install mongodb-community
```

**Bước 4: Start MongoDB**
```bash
brew services start mongodb-community
```

**Bước 5: Verify**
```bash
mongosh
```

---

### Linux (Ubuntu/Debian)

**Bước 1: Import GPG Key**
```bash
curl -fsSL https://www.mongodb.org/static/pgp/server-6.0.asc | sudo apt-key add -
```

**Bước 2: Add Repository**
```bash
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/6.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-6.0.list
```

**Bước 3: Update Package List**
```bash
sudo apt-get update
```

**Bước 4: Install MongoDB**
```bash
sudo apt-get install -y mongodb-org
```

**Bước 5: Start MongoDB**
```bash
sudo systemctl start mongod
```

**Bước 6: Verify**
```bash
mongosh
```

---

## 🐳 Option 2: Docker Installation

### Bước 1: Install Docker

**Windows/macOS:**
1. Download Docker Desktop from https://www.docker.com/products/docker-desktop
2. Run installer
3. Follow setup wizard

**Linux:**
```bash
sudo apt-get install docker.io
sudo usermod -aG docker $USER
```

### Bước 2: Pull MongoDB Image

```bash
docker pull mongo:latest
```

### Bước 3: Run MongoDB Container

```bash
docker run -d \
  --name mongodb \
  -p 27017:27017 \
  -e MONGO_INITDB_ROOT_USERNAME=admin \
  -e MONGO_INITDB_ROOT_PASSWORD=password \
  mongo:latest
```

### Bước 4: Verify Container

```bash
docker ps
```

**Output:**
```
CONTAINER ID   IMAGE          COMMAND                  PORTS
abc123...      mongo:latest   "docker-entrypoint..."   0.0.0.0:27017->27017/tcp
```

### Bước 5: Connect to MongoDB

```bash
docker exec -it mongodb mongosh -u admin -p password
```

### Bước 6: Stop Container

```bash
docker stop mongodb
```

### Bước 7: Remove Container

```bash
docker rm mongodb
```

---

## 🐳 Option 2B: Docker Compose

### Bước 1: Create docker-compose.yml

```yaml
version: '3.8'

services:
  mongodb:
    image: mongo:6.0
    container_name: mongodb
    ports:
      - "27017:27017"
    environment:
      MONGO_INITDB_ROOT_USERNAME: admin
      MONGO_INITDB_ROOT_PASSWORD: password
    volumes:
      - mongodb_data:/data/db
    restart: unless-stopped

volumes:
  mongodb_data:
```

### Bước 2: Start Services

```bash
docker-compose up -d
```

### Bước 3: Verify

```bash
docker-compose ps
```

### Bước 4: Connect

```bash
docker-compose exec mongodb mongosh -u admin -p password
```

### Bước 5: Stop Services

```bash
docker-compose down
```

---

## ☁️ Option 3: MongoDB Atlas

### Bước 1: Create Account

1. Go to https://www.mongodb.com/cloud/atlas
2. Click "Sign Up"
3. Enter email and password
4. Verify email

### Bước 2: Create Organization

1. Enter organization name
2. Select "Create Organization"

### Bước 3: Create Project

1. Click "New Project"
2. Enter project name
3. Click "Create Project"

### Bước 4: Create Cluster

1. Click "Build a Database"
2. Choose "Free" tier (M0)
3. Select cloud provider (AWS, Google Cloud, Azure)
4. Select region (closest to you)
5. Click "Create Cluster"

### Bước 5: Create Database User

1. Go to "Database Access"
2. Click "Add New Database User"
3. Enter username and password
4. Click "Add User"

### Bước 6: Whitelist IP

1. Go to "Network Access"
2. Click "Add IP Address"
3. Choose "Allow Access from Anywhere" (for development)
4. Click "Confirm"

### Bước 7: Get Connection String

1. Go to "Clusters"
2. Click "Connect"
3. Choose "Connect with MongoDB Shell"
4. Copy connection string

### Bước 8: Connect

```bash
mongosh "mongodb+srv://username:password@cluster.mongodb.net/database"
```

---

## ✅ Verification Steps

### Test Local Connection

```bash
# Start MongoDB
mongod

# In another terminal
mongosh

# In mongosh shell
> db.version()
> db.adminCommand('ping')
```

### Test Docker Connection

```bash
docker exec -it mongodb mongosh -u admin -p password

# In mongosh shell
> db.version()
> db.adminCommand('ping')
```

### Test Atlas Connection

```bash
mongosh "mongodb+srv://username:password@cluster.mongodb.net/database"

# In mongosh shell
> db.version()
> db.adminCommand('ping')
```

---

## 🔧 Troubleshooting

### Port Already in Use

```bash
# Find process using port 27017
lsof -i :27017

# Kill process
kill -9 <PID>

# Or use different port
mongod --port 27018
```

### Connection Refused

```bash
# Check if MongoDB is running
ps aux | grep mongod

# Start MongoDB
mongod

# Or check Docker
docker ps
```

### Authentication Failed

```bash
# Check credentials
# Make sure username and password are correct

# For Atlas, check IP whitelist
# Go to Network Access and verify your IP
```

---

## 📊 Comparison

| Aspect | Local | Docker | Atlas |
|--------|-------|--------|-------|
| **Setup Time** | 10-15 min | 5 min | 5 min |
| **Disk Space** | 500MB | 300MB | 0 |
| **Internet** | No | No | Yes |
| **Backup** | Manual | Manual | Auto |
| **Cost** | Free | Free | Free/Paid |

---

## ✅ Checklist

- [ ] Choose installation method
- [ ] Install MongoDB
- [ ] Verify installation
- [ ] Connect to MongoDB
- [ ] Test basic commands

---

**Bạn đã setup thành công! Hãy tiếp tục với bài tập. 🚀**

