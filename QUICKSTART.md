# Quick Start Guide

Get the Invoice Automation Microservice running in under 5 minutes!

## Prerequisites

- Node.js 18+ installed
- Docker and Docker Compose installed
- Git installed

## Step 1: Clone and Setup (1 minute)

```bash
# Clone the repository
git clone <repository-url>
cd invoice-automation-microservice

# Copy environment file
cp .env.example .env
```

## Step 2: Start Services (2 minutes)

```bash
# Start all services with Docker Compose
docker-compose up -d

# This starts:
# - MongoDB (port 27017)
# - Redis (port 6379)
# - RabbitMQ (port 5672, management UI: 15672)
# - PostgreSQL (port 5432)
```

## Step 3: Install Dependencies (1 minute)

```bash
# Install backend dependencies
npm install

# Install frontend dependencies
cd client
npm install
cd ..
```

## Step 4: Start Application (1 minute)

```bash
# Terminal 1: Start backend
npm run dev

# Terminal 2: Start frontend (new terminal)
cd client
npm run dev
```

## Step 5: Access the Application

- **Frontend Dashboard**: http://localhost:5173
- **Backend API**: http://localhost:3000
- **API Documentation**: http://localhost:3000/api-docs
- **RabbitMQ Management**: http://localhost:15672 (admin/admin123)

## First Steps

### 1. Create an Account

Navigate to http://localhost:5173 and register:

```json
{
  "email": "admin@example.com",
  "password": "password123",
  "name": "Admin User",
  "role": "admin"
}
```

### 2. Upload Your First Invoice

1. Click "Upload Invoice" button
2. Drag and drop a PDF or image invoice
3. Wait for OCR processing (~2 seconds)
4. Review extracted data
5. Approve or reject

### 3. Test the API

```bash
# Login to get token
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"password123"}'

# Use the token for authenticated requests
export TOKEN="your-jwt-token"

# List invoices
curl http://localhost:3000/api/v1/invoices \
  -H "Authorization: Bearer $TOKEN"

# Get invoice statistics
curl http://localhost:3000/api/v1/invoices/stats \
  -H "Authorization: Bearer $TOKEN"
```

## Sample Invoice for Testing

Create a simple test invoice:

```
INVOICE

Invoice Number: INV-001
Date: 2025-01-15
Due Date: 2025-02-15

Bill To:
Test Company
123 Main St
City, State 12345

From:
Vendor Name
vendor@example.com

Description          Qty    Price    Total
--------------------------------------------
Consulting Services   10    $100     $1,000
Software License       1    $500       $500
--------------------------------------------
Subtotal:                           $1,500
Tax (10%):                            $150
--------------------------------------------
Total:                              $1,650
```

Save this as a PDF or take a screenshot and upload it.

## Common Commands

```bash
# View logs
docker-compose logs -f

# Restart services
docker-compose restart

# Stop services
docker-compose down

# Run tests
npm test

# Check code quality
npm run lint

# Build for production
npm run build
```

## Troubleshooting

### Port Already in Use

```bash
# Find and kill process on port 3000
# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Linux/Mac
lsof -ti:3000 | xargs kill -9
```

### MongoDB Connection Error

```bash
# Check if MongoDB is running
docker ps | grep mongo

# Restart MongoDB
docker-compose restart mongodb
```

### Redis Connection Error

```bash
# Check Redis
docker-compose restart redis

# Test connection
docker exec -it invoice-redis redis-cli ping
```

### RabbitMQ Not Starting

```bash
# Check logs
docker-compose logs rabbitmq

# Restart
docker-compose restart rabbitmq
```

## Next Steps

- Read the [README.md](README.md) for detailed documentation
- Check [ARCHITECTURE.md](ARCHITECTURE.md) for system design
- Review [API Documentation](http://localhost:3000/api-docs)
- Explore the [React Dashboard](http://localhost:5173)

## Configuration

### Environment Variables

Key variables in `.env`:

```env
# Server
PORT=3000
NODE_ENV=development

# Database
MONGODB_URI=mongodb://localhost:27017/invoice_automation

# Stripe (get from stripe.com)
STRIPE_SECRET_KEY=sk_test_your_key_here

# Auto-approval threshold
AUTO_APPROVE_THRESHOLD=500

# OCR confidence
OCR_CONFIDENCE_THRESHOLD=0.85
```

### Stripe Setup (Optional)

1. Create account at stripe.com
2. Get test API keys from Dashboard
3. Add to `.env`:
   ```
   STRIPE_SECRET_KEY=sk_test_...
   STRIPE_WEBHOOK_SECRET=whsec_...
   ```

## Demo Credentials

For testing, you can use:

```
Email: admin@example.com
Password: password123
Role: admin
```

## Features to Try

1. **Upload Invoice**: Test OCR extraction
2. **Multi-Currency**: Upload invoices in different currencies
3. **Auto-Approval**: Upload invoice < $500 to see auto-approval
4. **Payment Processing**: Process a payment (test mode)
5. **Reconciliation**: Generate reconciliation report
6. **Dashboard**: View statistics and charts

## Performance Tips

- Use Chrome/Edge for best frontend performance
- Enable Redis caching for faster API responses
- Process invoices in batches for efficiency
- Monitor RabbitMQ queue depths

## Getting Help

- Check [TROUBLESHOOTING.md](TROUBLESHOOTING.md)
- Open an issue on GitHub
- Join our community Discord
- Email: support@invoiceautomation.com

## What's Next?

After getting familiar with the basics:

1. **Customize**: Modify business rules in `.env`
2. **Integrate**: Connect your payment gateway
3. **Deploy**: Follow [DEPLOYMENT.md](DEPLOYMENT.md)
4. **Scale**: Set up Kubernetes for production
5. **Monitor**: Add Prometheus and Grafana

---

**Happy Automating! 🚀**

If you encounter any issues, please check the logs:
```bash
# Backend logs
npm run dev

# Docker logs
docker-compose logs -f

# Specific service
docker-compose logs -f mongodb
```
