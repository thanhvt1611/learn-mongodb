# 📚 Setup Environment - Lý Thuyết

Hiểu các tùy chọn cài đặt MongoDB và cách chọn phù hợp với nhu cầu.

## 🎯 Mục Tiêu

Sau khi hoàn thành module này, bạn sẽ:
- Hiểu các tùy chọn cài đặt MongoDB
- Biết ưu nhược điểm của mỗi tùy chọn
- Chọn được tùy chọn phù hợp cho use case của bạn
- Cài đặt MongoDB thành công

---

## 📖 1. MongoDB Installation Options

### 1.1 Local Installation

**Định nghĩa:** Cài đặt MongoDB trực tiếp trên máy tính của bạn.

**Ưu điểm:**
✅ Full control  
✅ Không cần internet  
✅ Tốt cho development  
✅ Dễ debug  

**Nhược điểm:**
❌ Chiếm dung lượng disk  
❌ Cần quản lý process  
❌ Khó backup  
❌ Không scalable  

**Khi nào sử dụng:**
- Development environment
- Learning MongoDB
- Testing locally
- Offline work

**Yêu cầu hệ thống:**
- RAM: 2GB minimum (4GB recommended)
- Disk: 5GB free space
- OS: Windows, macOS, Linux

---

### 1.2 Docker

**Định nghĩa:** Chạy MongoDB trong Docker container.

**Ưu điểm:**
✅ Isolated environment  
✅ Dễ setup  
✅ Dễ cleanup  
✅ Consistent across machines  
✅ Tốt cho development  

**Nhược điểm:**
❌ Cần Docker installed  
❌ Slight performance overhead  
❌ Cần hiểu Docker  

**Khi nào sử dụng:**
- Development environment
- Testing
- CI/CD pipelines
- Microservices

**Yêu cầu:**
- Docker installed
- Docker Desktop (Windows/macOS)
- Docker Engine (Linux)

**Docker Image:**
```
mongo:latest          # Latest version
mongo:6.0             # Specific version
mongo:6.0-alpine      # Lightweight
```

---

### 1.3 MongoDB Atlas (Cloud)

**Định nghĩa:** MongoDB managed service trên cloud.

**Ưu điểm:**
✅ No installation needed  
✅ Fully managed  
✅ Automatic backups  
✅ High availability  
✅ Scalable  
✅ Free tier available  

**Nhược điểm:**
❌ Cần internet  
❌ Latency  
❌ Limited free tier  
❌ Vendor lock-in  

**Khi nào sử dụng:**
- Production environment
- Cloud-native applications
- Scalable applications
- No ops preference

**Tiers:**
- **Free Tier:** 512MB storage, shared cluster
- **Dedicated Tier:** Dedicated resources, auto-scaling
- **Enterprise:** Custom SLA, support

---

## 🔍 2. So Sánh Các Tùy Chọn

| Tiêu Chí | Local | Docker | Atlas |
|----------|-------|--------|-------|
| **Setup** | Medium | Easy | Very Easy |
| **Cost** | Free | Free | Free/Paid |
| **Performance** | Best | Good | Good |
| **Scalability** | Limited | Limited | Excellent |
| **Backup** | Manual | Manual | Automatic |
| **HA** | No | No | Yes |
| **Use Case** | Dev | Dev/Test | Prod |
| **Internet** | No | No | Yes |

---

## 🛠️ 3. Local Installation Requirements

### 3.1 System Requirements

**Windows:**
- Windows 7 or later
- 2GB RAM minimum
- 5GB disk space
- Administrator access

**macOS:**
- macOS 10.12 or later
- 2GB RAM minimum
- 5GB disk space
- Homebrew (optional)

**Linux:**
- Ubuntu 16.04+, Debian 9+, RHEL 7+, CentOS 7+
- 2GB RAM minimum
- 5GB disk space
- sudo access

### 3.2 Installation Methods

**Windows:**
- Download MSI installer
- Run installer
- Choose installation path
- Configure as service

**macOS:**
- Homebrew: `brew install mongodb-community`
- Manual: Download and extract
- Configure PATH

**Linux:**
- Package manager: `apt-get`, `yum`
- Manual: Download and extract
- Configure systemd service

---

## 🐳 4. Docker Setup

### 4.1 Docker Basics

**Docker Image:** Template để tạo containers
**Docker Container:** Running instance của image
**Docker Compose:** Tool để manage multiple containers

### 4.2 MongoDB Docker Image

```dockerfile
# Dockerfile
FROM mongo:6.0

# Expose port
EXPOSE 27017

# Set environment
ENV MONGO_INITDB_ROOT_USERNAME=admin
ENV MONGO_INITDB_ROOT_PASSWORD=password
```

### 4.3 Docker Compose

```yaml
version: '3.8'
services:
  mongodb:
    image: mongo:6.0
    ports:
      - "27017:27017"
    environment:
      MONGO_INITDB_ROOT_USERNAME: admin
      MONGO_INITDB_ROOT_PASSWORD: password
    volumes:
      - mongodb_data:/data/db
volumes:
  mongodb_data:
```

---

## ☁️ 5. MongoDB Atlas Setup

### 5.1 Atlas Account

**Steps:**
1. Go to https://www.mongodb.com/cloud/atlas
2. Sign up with email or Google
3. Create organization
4. Create project
5. Create cluster

### 5.2 Cluster Configuration

**Cluster Tier:**
- **Free Tier:** M0 (512MB)
- **Shared Tier:** M2, M5 (2GB, 5GB)
- **Dedicated Tier:** M10+ (10GB+)

**Cloud Provider:**
- AWS
- Google Cloud
- Azure

**Region:**
- Choose closest to your location
- Affects latency

### 5.3 Connection String

```
mongodb+srv://username:password@cluster.mongodb.net/database?retryWrites=true&w=majority
```

**Components:**
- `username`: Database user
- `password`: User password
- `cluster`: Cluster name
- `database`: Database name

---

## 🔐 6. Security Considerations

### 6.1 Local Installation

- Enable authentication
- Use strong passwords
- Restrict network access
- Regular backups

### 6.2 Docker

- Use environment variables for secrets
- Don't commit passwords to git
- Use Docker secrets for production
- Network isolation

### 6.3 Atlas

- Enable IP whitelist
- Use strong passwords
- Enable MFA
- Use VPC peering for production
- Enable encryption

---

## 📊 7. Choosing the Right Option

### Development Environment
```
Recommendation: Docker or Local
Reason: Easy setup, no cost, full control
```

### Testing Environment
```
Recommendation: Docker
Reason: Isolated, reproducible, easy cleanup
```

### Production Environment
```
Recommendation: MongoDB Atlas
Reason: Managed, scalable, HA, backups
```

### Learning MongoDB
```
Recommendation: Local or Docker
Reason: Full control, understand internals
```

---

## 🎓 Tóm Tắt

| Option | Best For | Setup | Cost |
|--------|----------|-------|------|
| **Local** | Learning, Dev | Medium | Free |
| **Docker** | Dev, Testing | Easy | Free |
| **Atlas** | Production | Very Easy | Free/Paid |

---

## 📚 Tài Liệu Tham Khảo

- [MongoDB Installation](https://docs.mongodb.com/manual/installation/)
- [MongoDB Docker](https://hub.docker.com/_/mongo)
- [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
- [Docker Documentation](https://docs.docker.com/)

---

**Bạn đã hiểu các tùy chọn! Hãy tiếp tục với phần thực hành. 🚀**

