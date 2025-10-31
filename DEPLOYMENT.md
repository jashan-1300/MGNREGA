# MGNREGA Web App - Deployment Guide

## Table of Contents
1. Local Development Setup
2. Production Deployment on AWS/DigitalOcean
3. Docker Containerization
4. Nginx Configuration
5. SSL/HTTPS Setup
6. Monitoring & Maintenance

---

## 1. Local Development Setup

### Prerequisites
- Node.js 20 LTS
- PostgreSQL 15
- Redis 7
- Git

### Installation

```bash
# Install Node.js
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
nvm install 20
nvm use 20

# Install PostgreSQL
sudo apt-get update
sudo apt-get install -y postgresql postgresql-contrib postgis

# Install Redis
sudo apt-get install -y redis-server

# Create database
sudo -u postgres createdb mgnrega_db
sudo -u postgres psql mgnrega_db -c "CREATE EXTENSION postgis;"
sudo -u postgres psql -c "ALTER USER postgres WITH PASSWORD 'mgnrega_password';"

# Start services
sudo systemctl start postgresql
sudo systemctl start redis-server
```

### Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env with your credentials

# Setup database
npx prisma migrate dev --name init

# Start development server
npm run dev
```

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

Visit `http://localhost:3000`

---

## 2. Production Deployment

### Option A: AWS EC2

#### Step 1: Launch EC2 Instance

```bash
# Instance specs
- OS: Ubuntu 22.04 LTS
- Instance Type: t3.medium (2 vCPU, 4 GB RAM)
- Storage: 30 GB EBS
- Security Group: Allow ports 22, 80, 443, 5000
```

#### Step 2: Connect and Setup

```bash
# SSH into instance
ssh -i your-key.pem ubuntu@your-instance-ip

# Update system
sudo apt-get update && sudo apt-get upgrade -y

# Install Node.js
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
nvm install 20

# Install PostgreSQL
sudo apt-get install -y postgresql postgresql-contrib postgis

# Install Redis
sudo apt-get install -y redis-server

# Install PM2 globally
npm install -g pm2

# Install Nginx
sudo apt-get install -y nginx
```

#### Step 3: Setup Application

```bash
# Create app directory
sudo mkdir -p /var/www/mgnrega
sudo chown ubuntu:ubuntu /var/www/mgnrega
cd /var/www/mgnrega

# Clone repository
git clone https://github.com/your-repo/mgnrega-webapp.git .

# Setup backend
cd backend
npm install
npm run build

# Create .env file
cat > .env << 'EOF'
DATABASE_URL="postgresql://postgres:password@localhost:5432/mgnrega_db"
REDIS_URL="redis://localhost:6379"
MGNREGA_API_KEY="your-api-key"
NODE_ENV="production"
PORT=5000
NEXT_PUBLIC_API_URL="https://your-domain.com/api/v1"
EOF

# Setup database
npx prisma migrate deploy

# Setup frontend
cd ../frontend
npm install
npm run build

# Start applications with PM2
pm2 start /var/www/mgnrega/backend/dist/server.js --name "mgnrega-api"
pm2 start npm --name "mgnrega-web" -- start --cwd /var/www/mgnrega/frontend
pm2 save
pm2 startup
```

#### Step 4: Configure Nginx

```bash
# Create Nginx config
sudo tee /etc/nginx/sites-available/mgnrega << 'EOF'
upstream backend {
    server 127.0.0.1:5000;
}

upstream frontend {
    server 127.0.0.1:3000;
}

server {
    listen 80;
    server_name _;
    
    client_max_body_size 10M;
    
    # API routes
    location /api {
        proxy_pass http://backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    # Frontend
    location / {
        proxy_pass http://frontend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
    
    # Gzip compression
    gzip on;
    gzip_types text/plain text/css text/xml text/javascript 
               application/x-javascript application/xml+rss 
               application/json application/javascript;
}
EOF

# Enable site
sudo ln -s /etc/nginx/sites-available/mgnrega /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default

# Test and reload
sudo nginx -t
sudo systemctl reload nginx
```

---

### Option B: DigitalOcean

#### Step 1: Create Droplet

```bash
- Size: 4GB RAM / 2 vCPU
- OS: Ubuntu 22.04
- Region: Choose closest to India
```

#### Step 2: Setup (Same as AWS steps 2-4)

---

## 3. Docker Containerization

### Dockerfile (Backend)

```dockerfile
FROM node:20-alpine

WORKDIR /app

# Install dependencies
COPY backend/package*.json ./
RUN npm install --production

# Copy source
COPY backend/src ./src
COPY backend/prisma ./prisma

# Build
RUN npm run build

EXPOSE 5000

CMD ["npm", "start"]
```

### Dockerfile (Frontend)

```dockerfile
FROM node:20-alpine AS builder

WORKDIR /app

COPY frontend/package*.json ./
RUN npm install

COPY frontend/ .
RUN npm run build

FROM node:20-alpine

WORKDIR /app

COPY --from=builder /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/public ./public

EXPOSE 3000

CMD ["npm", "start"]
```

### docker-compose.yml

```yaml
version: '3.8'

services:
  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_DB: mgnrega_db
      POSTGRES_PASSWORD: password
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

  backend:
    build: ./backend
    environment:
      DATABASE_URL: postgresql://postgres:password@postgres:5432/mgnrega_db
      REDIS_URL: redis://redis:6379
      NODE_ENV: production
    ports:
      - "5000:5000"
    depends_on:
      - postgres
      - redis

  frontend:
    build: ./frontend
    ports:
      - "3000:3000"
    depends_on:
      - backend

volumes:
  postgres_data:
```

### Deploy with Docker

```bash
docker-compose up -d

# View logs
docker-compose logs -f

# Stop
docker-compose down
```

---

## 4. SSL/HTTPS Setup

### Using Let's Encrypt (Certbot)

```bash
# Install Certbot
sudo apt-get install -y certbot python3-certbot-nginx

# Generate certificate
sudo certbot --nginx -d your-domain.com

# Auto-renewal (runs daily)
sudo systemctl enable certbot.timer
sudo systemctl start certbot.timer

# Test renewal
sudo certbot renew --dry-run
```

---

## 5. Monitoring & Maintenance

### PM2 Monitoring

```bash
# Real-time dashboard
pm2 monit

# Logs
pm2 logs mgnrega-api
pm2 logs mgnrega-web

# Restart on crash
pm2 restart mgnrega-api

# Daily restart at 3 AM
pm2 save
pm2 cron-restart "0 3 * * *"
```

### Database Backups

```bash
# Daily backup script
#!/bin/bash
BACKUP_DIR="/var/backups/mgnrega"
mkdir -p $BACKUP_DIR

pg_dump postgresql://postgres:password@localhost:5432/mgnrega_db | \
  gzip > $BACKUP_DIR/mgnrega_$(date +%Y%m%d_%H%M%S).sql.gz

# Keep only last 7 days
find $BACKUP_DIR -type f -mtime +7 -delete
```

### Monitoring with Cron

```bash
# Check if services are running
*/5 * * * * curl -f http://localhost:5000/api/v1/health || systemctl restart mgnrega-api
```

---

## 6. Performance Optimization

### Enable Caching Headers

```nginx
location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
    expires 1y;
    add_header Cache-Control "public, immutable";
}
```

### Database Connection Pooling

```javascript
// backend/server.js
const { Pool } = require('pg');
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30000,
});
```

### Redis Caching Strategy

```javascript
const redis = require('redis');
const client = redis.createClient({
  url: process.env.REDIS_URL,
  socket: {
    keepAlive: 60000,
    reconnectStrategy: (retries) => Math.min(retries * 50, 500)
  }
});
```

---

## 7. Troubleshooting

### Port Already in Use

```bash
# Find process using port
sudo lsof -i :5000

# Kill process
kill -9 <PID>
```

### Database Connection Error

```bash
# Check PostgreSQL status
sudo systemctl status postgresql

# Test connection
psql -h localhost -U postgres -d mgnrega_db
```

### Redis Connection Error

```bash
# Check Redis status
sudo systemctl status redis-server

# Test connection
redis-cli ping
```

### High Memory Usage

```bash
# Check PM2 memory
pm2 monit

# If high, restart
pm2 restart all

# Enable memory limits
pm2 start app.js --max-memory-restart 500M
```

---

## Scaling Considerations

### For 100k DAU:
- Add more app instances behind load balancer
- Use RDS for managed PostgreSQL
- Use ElastiCache for managed Redis
- Enable CloudFront CDN

### For 1M+ DAU:
- Kubernetes orchestration
- Database read replicas
- Separate API from web tier
- Global CDN (CloudFlare)
- Message queues (SQS/RabbitMQ)

---

## Security Checklist

- [ ] Change default PostgreSQL password
- [ ] Enable HTTPS/SSL
- [ ] Setup firewall rules
- [ ] Enable rate limiting
- [ ] Regular security updates
- [ ] Database backups enabled
- [ ] Error logging configured
- [ ] API keys secured
- [ ] CORS properly configured
- [ ] SQL injection prevention enabled