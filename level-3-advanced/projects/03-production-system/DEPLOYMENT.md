# Deployment Guide - Production-Ready E-Commerce System

## 📋 Table of Contents

1. [Prerequisites](#prerequisites)
2. [Local Development Setup](#local-development-setup)
3. [Docker Deployment](#docker-deployment)
4. [Production Deployment](#production-deployment)
5. [Monitoring Setup](#monitoring-setup)
6. [Backup Configuration](#backup-configuration)
7. [Troubleshooting](#troubleshooting)

## Prerequisites

### System Requirements

**Minimum:**
- CPU: 4 cores
- RAM: 8 GB
- Disk: 50 GB SSD
- OS: Linux (Ubuntu 20.04+), macOS, Windows with WSL2

**Recommended (Production):**
- CPU: 8+ cores
- RAM: 16+ GB
- Disk: 100+ GB SSD
- OS: Linux (Ubuntu 22.04 LTS)

### Software Requirements

- **Node.js:** v18.0.0 or higher
- **MongoDB:** v7.0 or higher
- **Redis:** v7.0 or higher
- **Docker:** v24.0+ (optional)
- **Docker Compose:** v2.20+ (optional)
- **PM2:** v5.3+ (for production)
- **Git:** v2.30+

## Local Development Setup

### 1. Clone Repository

```bash
git clone <repository-url>
cd 03-production-system
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Environment Configuration

```bash
cp .env.example .env
```

Edit `.env` file với configuration của bạn:

```env
NODE_ENV=development
PORT=3000
MONGODB_URI=mongodb://localhost:27017/ecommerce
REDIS_HOST=localhost
REDIS_PORT=6379
JWT_SECRET=your-secret-key
```

### 4. Setup MongoDB Cluster

**Option A: Using Script (Linux/Mac)**

```bash
chmod +x scripts/setup-cluster.sh
./scripts/setup-cluster.sh
```

**Option B: Manual Setup**

```bash
# Start config servers
mongod --configsvr --replSet configReplSet --port 27019 --dbpath ./data/config1 --fork --logpath ./logs/config1.log

# Start shard servers
mongod --shardsvr --replSet shard1 --port 27022 --dbpath ./data/shard1 --fork --logpath ./logs/shard1.log

# Start mongos router
mongos --configdb configReplSet/localhost:27019 --port 27017 --fork --logpath ./logs/mongos.log
```

### 5. Initialize Database

```bash
node scripts/init-database.js
```

### 6. Seed Sample Data (Optional)

```bash
node scripts/seed-data.js
```

### 7. Start Application

```bash
# Development mode
npm run dev

# Production mode
npm start
```

### 8. Verify Installation

```bash
# Health check
curl http://localhost:3000/health

# API info
curl http://localhost:3000/api
```

## Docker Deployment

### 1. Using Docker Compose

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

### 2. Initialize Database (Docker)

```bash
# Wait for services to be ready
sleep 30

# Initialize database
docker-compose exec api node scripts/init-database.js

# Seed data
docker-compose exec api node scripts/seed-data.js
```

### 3. Access Services

- **API:** http://localhost:3000
- **Grafana:** http://localhost:3001 (admin/admin)
- **Prometheus:** http://localhost:9090

## Production Deployment

### 1. Server Preparation

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install MongoDB
wget -qO - https://www.mongodb.org/static/pgp/server-7.0.asc | sudo apt-key add -
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu jammy/mongodb-org/7.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-7.0.list
sudo apt update
sudo apt install -y mongodb-org

# Install Redis
sudo apt install -y redis-server

# Install PM2
sudo npm install -g pm2
```

### 2. Application Deployment

```bash
# Clone repository
git clone <repository-url> /var/www/ecommerce
cd /var/www/ecommerce

# Install dependencies
npm ci --only=production

# Setup environment
cp .env.example .env
nano .env  # Edit configuration

# Setup MongoDB cluster
./scripts/setup-cluster.sh

# Initialize database
node scripts/init-database.js
```

### 3. PM2 Configuration

```bash
# Start with PM2
pm2 start ecosystem.config.js --env production

# Save PM2 configuration
pm2 save

# Setup PM2 startup
pm2 startup
```

### 4. Nginx Configuration

```nginx
# /etc/nginx/sites-available/ecommerce
upstream api_servers {
    least_conn;
    server localhost:3000;
    server localhost:3001;
    server localhost:3002;
    server localhost:3003;
}

server {
    listen 80;
    server_name api.yourdomain.com;

    # Redirect to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name api.yourdomain.com;

    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;

    # Rate limiting
    limit_req_zone $binary_remote_addr zone=api_limit:10m rate=10r/s;
    limit_req zone=api_limit burst=20 nodelay;

    location / {
        proxy_pass http://api_servers;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Health check endpoint
    location /health {
        proxy_pass http://api_servers/health;
        access_log off;
    }
}
```

Enable site:

```bash
sudo ln -s /etc/nginx/sites-available/ecommerce /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

### 5. SSL Certificate (Let's Encrypt)

```bash
# Install Certbot
sudo apt install -y certbot python3-certbot-nginx

# Obtain certificate
sudo certbot --nginx -d api.yourdomain.com

# Auto-renewal
sudo certbot renew --dry-run
```

### 6. Firewall Configuration

```bash
# UFW firewall
sudo ufw allow 22/tcp    # SSH
sudo ufw allow 80/tcp    # HTTP
sudo ufw allow 443/tcp   # HTTPS
sudo ufw enable
```

## Monitoring Setup

### 1. Prometheus Configuration

Create `monitoring/prometheus.yml`:

```yaml
global:
  scrape_interval: 15s
  evaluation_interval: 15s

scrape_configs:
  - job_name: 'ecommerce-api'
    static_configs:
      - targets: ['localhost:3000']
    metrics_path: '/metrics'
```

### 2. Grafana Setup

```bash
# Start Grafana
docker run -d -p 3001:3000 --name=grafana grafana/grafana

# Access: http://localhost:3001
# Default credentials: admin/admin
```

Import dashboards:
- Node.js Application Metrics
- MongoDB Metrics
- Redis Metrics

### 3. Alert Configuration

Create `monitoring/alerts.yml`:

```yaml
groups:
  - name: api_alerts
    interval: 30s
    rules:
      - alert: HighErrorRate
        expr: rate(http_requests_total{status_code=~"5.."}[5m]) > 0.05
        for: 5m
        annotations:
          summary: "High error rate detected"
          
      - alert: HighResponseTime
        expr: http_request_duration_ms_p95 > 1000
        for: 5m
        annotations:
          summary: "High response time detected"
```

## Backup Configuration

### 1. Automated Backup Script

Create `scripts/backup.sh`:

```bash
#!/bin/bash
BACKUP_DIR="/var/backups/mongodb"
DATE=$(date +%Y%m%d_%H%M%S)
mongodump --uri="mongodb://localhost:27017" --out="$BACKUP_DIR/$DATE"
```

### 2. Cron Job

```bash
# Edit crontab
crontab -e

# Add daily backup at 2 AM
0 2 * * * /var/www/ecommerce/scripts/backup.sh
```

### 3. S3 Backup (Optional)

```bash
# Install AWS CLI
sudo apt install -y awscli

# Configure AWS
aws configure

# Upload to S3
aws s3 sync /var/backups/mongodb s3://your-bucket/mongodb-backups/
```

## Troubleshooting

### Common Issues

#### 1. MongoDB Connection Failed

```bash
# Check MongoDB status
sudo systemctl status mongod

# Check logs
tail -f /var/log/mongodb/mongod.log

# Restart MongoDB
sudo systemctl restart mongod
```

#### 2. Redis Connection Failed

```bash
# Check Redis status
sudo systemctl status redis

# Test connection
redis-cli ping

# Restart Redis
sudo systemctl restart redis
```

#### 3. High Memory Usage

```bash
# Check memory
free -h

# Check PM2 processes
pm2 list
pm2 monit

# Restart application
pm2 restart all
```

#### 4. Slow Queries

```bash
# Enable profiling
mongosh --eval "db.setProfilingLevel(2)"

# Check slow queries
mongosh --eval "db.system.profile.find().sort({ts:-1}).limit(10)"
```

### Health Checks

```bash
# Application health
curl http://localhost:3000/health

# Database health
mongosh --eval "db.adminCommand('ping')"

# Redis health
redis-cli ping

# PM2 status
pm2 status
```

### Log Locations

- **Application logs:** `./logs/`
- **MongoDB logs:** `/var/log/mongodb/`
- **Redis logs:** `/var/log/redis/`
- **Nginx logs:** `/var/log/nginx/`
- **PM2 logs:** `~/.pm2/logs/`

## Performance Tuning

### MongoDB Optimization

```javascript
// Connection pooling
maxPoolSize: 100
minPoolSize: 10

// Read preference
readPreference: 'primaryPreferred'

// Write concern
w: 'majority'
```

### Redis Optimization

```conf
# /etc/redis/redis.conf
maxmemory 2gb
maxmemory-policy allkeys-lru
```

### Node.js Optimization

```bash
# Increase memory limit
NODE_OPTIONS="--max-old-space-size=4096"

# Enable cluster mode
PM2_INSTANCES=4
```

## Security Checklist

- [ ] Change default passwords
- [ ] Enable MongoDB authentication
- [ ] Configure firewall rules
- [ ] Setup SSL/TLS certificates
- [ ] Enable rate limiting
- [ ] Configure CORS properly
- [ ] Setup backup encryption
- [ ] Enable audit logging
- [ ] Regular security updates
- [ ] Monitor security alerts

## Maintenance

### Regular Tasks

**Daily:**
- Check application logs
- Monitor error rates
- Verify backups

**Weekly:**
- Review performance metrics
- Check disk space
- Update dependencies

**Monthly:**
- Security updates
- Database optimization
- Backup testing
- Performance review

## Support

For issues and questions:
- GitHub Issues: <repository-url>/issues
- Documentation: ./docs/
- Email: support@yourdomain.com

