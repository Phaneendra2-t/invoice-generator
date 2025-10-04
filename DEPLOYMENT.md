# Deployment Guide

## Prerequisites

- Docker 20.10+
- Kubernetes 1.25+ (for K8s deployment)
- Node.js 18+ (for local development)
- Access to cloud provider (AWS/GCP/Azure)

## Local Development

### 1. Environment Setup

```bash
# Clone repository
git clone <repository-url>
cd invoice-automation-microservice

# Copy environment file
cp .env.example .env

# Edit .env with your configuration
nano .env
```

### 2. Start with Docker Compose

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

### 3. Manual Setup (without Docker)

```bash
# Install dependencies
npm install
cd client && npm install && cd ..

# Start MongoDB
mongod --dbpath ./data/db

# Start Redis
redis-server

# Start RabbitMQ
rabbitmq-server

# Start backend
npm run dev

# Start frontend (new terminal)
cd client && npm run dev
```

## Production Deployment

### Docker Deployment

#### 1. Build Production Image

```bash
# Build image
docker build -t invoice-automation:1.0.0 .

# Tag for registry
docker tag invoice-automation:1.0.0 your-registry/invoice-automation:1.0.0

# Push to registry
docker push your-registry/invoice-automation:1.0.0
```

#### 2. Run Container

```bash
docker run -d \
  --name invoice-automation \
  -p 3000:3000 \
  -e NODE_ENV=production \
  -e MONGODB_URI=mongodb://mongo:27017/invoice_automation \
  -e REDIS_HOST=redis \
  -e RABBITMQ_URL=amqp://rabbitmq:5672 \
  -e JWT_SECRET=your-secret-key \
  -e STRIPE_SECRET_KEY=your-stripe-key \
  your-registry/invoice-automation:1.0.0
```

### Kubernetes Deployment

#### 1. Create Secrets

```bash
# Create secret for sensitive data
kubectl create secret generic invoice-secrets \
  --from-literal=mongodb-uri='mongodb://...' \
  --from-literal=jwt-secret='your-secret' \
  --from-literal=stripe-secret='sk_live_...'
```

#### 2. Apply Manifests

```bash
# Apply deployment
kubectl apply -f kubernetes/deployment.yaml

# Verify deployment
kubectl get pods
kubectl get services

# Check logs
kubectl logs -f deployment/invoice-automation
```

#### 3. Configure Ingress

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: invoice-automation-ingress
  annotations:
    cert-manager.io/cluster-issuer: letsencrypt-prod
spec:
  tls:
  - hosts:
    - api.yourdomain.com
    secretName: invoice-tls
  rules:
  - host: api.yourdomain.com
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: invoice-automation-service
            port:
              number: 80
```

### AWS Deployment

#### Option 1: ECS (Elastic Container Service)

```bash
# Install AWS CLI
aws configure

# Create ECR repository
aws ecr create-repository --repository-name invoice-automation

# Login to ECR
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin <account-id>.dkr.ecr.us-east-1.amazonaws.com

# Build and push
docker build -t invoice-automation .
docker tag invoice-automation:latest <account-id>.dkr.ecr.us-east-1.amazonaws.com/invoice-automation:latest
docker push <account-id>.dkr.ecr.us-east-1.amazonaws.com/invoice-automation:latest

# Create ECS task definition and service via AWS Console or CLI
```

#### Option 2: Lambda (Serverless)

```bash
# Install Serverless Framework
npm install -g serverless

# Create serverless.yml
# Deploy
serverless deploy --stage production
```

#### Option 3: Elastic Beanstalk

```bash
# Install EB CLI
pip install awsebcli

# Initialize
eb init

# Create environment
eb create production-env

# Deploy
eb deploy
```

### Google Cloud Platform

#### Cloud Run

```bash
# Build and push to GCR
gcloud builds submit --tag gcr.io/PROJECT_ID/invoice-automation

# Deploy to Cloud Run
gcloud run deploy invoice-automation \
  --image gcr.io/PROJECT_ID/invoice-automation \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated
```

#### GKE (Google Kubernetes Engine)

```bash
# Create cluster
gcloud container clusters create invoice-cluster \
  --num-nodes=3 \
  --zone=us-central1-a

# Get credentials
gcloud container clusters get-credentials invoice-cluster

# Deploy
kubectl apply -f kubernetes/
```

### Azure Deployment

#### Azure Container Instances

```bash
# Login
az login

# Create resource group
az group create --name invoice-rg --location eastus

# Deploy container
az container create \
  --resource-group invoice-rg \
  --name invoice-automation \
  --image your-registry/invoice-automation:1.0.0 \
  --dns-name-label invoice-automation \
  --ports 3000
```

## Database Setup

### MongoDB Atlas (Recommended)

1. Create account at mongodb.com/cloud/atlas
2. Create cluster
3. Whitelist IP addresses
4. Create database user
5. Get connection string
6. Update MONGODB_URI in environment

### Self-Hosted MongoDB

```bash
# Install MongoDB
# Ubuntu
sudo apt-get install mongodb

# Start service
sudo systemctl start mongodb

# Enable replica set (for production)
mongod --replSet rs0

# Initialize replica set
mongo
> rs.initiate()
```

## Redis Setup

### Redis Cloud (Recommended)

1. Create account at redis.com
2. Create database
3. Get connection details
4. Update REDIS_HOST and REDIS_PORT

### Self-Hosted Redis

```bash
# Install Redis
sudo apt-get install redis-server

# Configure for production
sudo nano /etc/redis/redis.conf
# Set: bind 0.0.0.0
# Set: requirepass your-password

# Restart
sudo systemctl restart redis
```

## RabbitMQ Setup

### CloudAMQP (Recommended)

1. Create account at cloudamqp.com
2. Create instance
3. Get AMQP URL
4. Update RABBITMQ_URL

### Self-Hosted RabbitMQ

```bash
# Install RabbitMQ
sudo apt-get install rabbitmq-server

# Enable management plugin
sudo rabbitmq-plugins enable rabbitmq_management

# Create user
sudo rabbitmqctl add_user admin password
sudo rabbitmqctl set_user_tags admin administrator
sudo rabbitmqctl set_permissions -p / admin ".*" ".*" ".*"
```

## SSL/TLS Configuration

### Let's Encrypt with Certbot

```bash
# Install Certbot
sudo apt-get install certbot

# Get certificate
sudo certbot certonly --standalone -d api.yourdomain.com

# Auto-renewal
sudo certbot renew --dry-run
```

### Nginx Reverse Proxy

```nginx
server {
    listen 80;
    server_name api.yourdomain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name api.yourdomain.com;

    ssl_certificate /etc/letsencrypt/live/api.yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.yourdomain.com/privkey.pem;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## Monitoring Setup

### Prometheus

```yaml
# prometheus.yml
scrape_configs:
  - job_name: 'invoice-automation'
    static_configs:
      - targets: ['localhost:3000']
```

### Grafana Dashboard

1. Install Grafana
2. Add Prometheus data source
3. Import dashboard
4. Configure alerts

## CI/CD Pipeline

### GitHub Actions (Already configured)

```bash
# Workflow runs automatically on:
# - Push to main/develop
# - Pull requests

# Manual deployment
gh workflow run deploy.yml
```

### GitLab CI

```yaml
# .gitlab-ci.yml
stages:
  - test
  - build
  - deploy

test:
  stage: test
  script:
    - npm install
    - npm test

build:
  stage: build
  script:
    - docker build -t invoice-automation .

deploy:
  stage: deploy
  script:
    - kubectl apply -f kubernetes/
```

## Backup & Recovery

### Automated Backups

```bash
# MongoDB backup script
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
mongodump --uri="$MONGODB_URI" --out="/backups/mongo_$DATE"
aws s3 cp "/backups/mongo_$DATE" s3://your-bucket/backups/

# Schedule with cron
0 2 * * * /path/to/backup.sh
```

### Restore Procedure

```bash
# Download backup
aws s3 cp s3://your-bucket/backups/mongo_20250101_020000 ./restore/

# Restore MongoDB
mongorestore --uri="$MONGODB_URI" ./restore/mongo_20250101_020000
```

## Performance Tuning

### Node.js

```bash
# Increase memory limit
NODE_OPTIONS="--max-old-space-size=4096" npm start

# Enable cluster mode
PM2_INSTANCES=4 pm2 start dist/server.js
```

### Database Indexing

```javascript
// Create indexes
db.invoices.createIndex({ invoiceNumber: 1 }, { unique: true });
db.invoices.createIndex({ vendorName: 1, status: 1 });
db.invoices.createIndex({ createdAt: -1 });
```

## Troubleshooting

### Common Issues

1. **Port already in use**
```bash
# Find process
lsof -i :3000
# Kill process
kill -9 <PID>
```

2. **MongoDB connection failed**
```bash
# Check MongoDB status
sudo systemctl status mongodb
# Check connection string
mongo "$MONGODB_URI"
```

3. **Redis connection timeout**
```bash
# Test Redis
redis-cli ping
# Check firewall
sudo ufw status
```

4. **RabbitMQ queue full**
```bash
# Check queue status
rabbitmqctl list_queues
# Purge queue
rabbitmqctl purge_queue ocr_processing
```

## Health Checks

```bash
# API health
curl http://localhost:3000/health

# MongoDB
mongo --eval "db.adminCommand('ping')"

# Redis
redis-cli ping

# RabbitMQ
curl -u admin:password http://localhost:15672/api/healthchecks/node
```

## Rollback Procedure

### Kubernetes

```bash
# View deployment history
kubectl rollout history deployment/invoice-automation

# Rollback to previous version
kubectl rollout undo deployment/invoice-automation

# Rollback to specific revision
kubectl rollout undo deployment/invoice-automation --to-revision=2
```

### Docker

```bash
# Stop current container
docker stop invoice-automation

# Start previous version
docker run -d --name invoice-automation your-registry/invoice-automation:1.0.0
```

## Post-Deployment Checklist

- [ ] Verify all services are running
- [ ] Check health endpoints
- [ ] Test critical API endpoints
- [ ] Verify database connectivity
- [ ] Check logs for errors
- [ ] Test file upload functionality
- [ ] Verify payment gateway integration
- [ ] Test webhook endpoints
- [ ] Monitor resource usage
- [ ] Set up alerts
- [ ] Update documentation
- [ ] Notify team of deployment
