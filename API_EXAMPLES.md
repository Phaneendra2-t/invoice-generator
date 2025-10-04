# API Examples

Complete examples for using the Invoice Automation API.

## Base URL

```
Development: http://localhost:3000/api/v1
Production: https://api.invoiceautomation.com/api/v1
```

## Authentication

All API requests (except login/register) require a JWT token in the Authorization header.

### Register User

```bash
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "securePassword123",
    "name": "John Doe",
    "role": "editor"
  }'
```

**Response:**
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "user": {
      "id": "507f1f77bcf86cd799439011",
      "email": "user@example.com",
      "name": "John Doe",
      "role": "editor"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### Login

```bash
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "securePassword123"
  }'
```

**Response:**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "507f1f77bcf86cd799439011",
      "email": "user@example.com",
      "name": "John Doe",
      "role": "editor"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### Get Profile

```bash
curl -X GET http://localhost:3000/api/v1/auth/profile \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## Invoice Operations

### Upload Invoice

```bash
curl -X POST http://localhost:3000/api/v1/invoices/upload \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -F "file=@/path/to/invoice.pdf"
```

**Response:**
```json
{
  "success": true,
  "message": "Invoice uploaded successfully. OCR processing started.",
  "data": {
    "invoiceId": "507f1f77bcf86cd799439011",
    "status": "pending"
  }
}
```

### Process OCR

```bash
curl -X POST http://localhost:3000/api/v1/invoices/507f1f77bcf86cd799439011/process-ocr \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Response:**
```json
{
  "success": true,
  "message": "OCR processing completed",
  "data": {
    "invoice": {
      "_id": "507f1f77bcf86cd799439011",
      "invoiceNumber": "INV-2025-001",
      "vendorName": "Acme Corp",
      "amount": 1500.00,
      "currency": "USD",
      "status": "extracted"
    },
    "ocrResult": {
      "confidence": 0.95,
      "processingTime": 1850
    },
    "validation": {
      "isValid": true,
      "issues": []
    }
  }
}
```

### List Invoices

```bash
# Basic list
curl -X GET http://localhost:3000/api/v1/invoices \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# With filters
curl -X GET "http://localhost:3000/api/v1/invoices?status=approved&page=1&limit=20" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# Search by vendor
curl -X GET "http://localhost:3000/api/v1/invoices?vendorName=Acme&currency=USD" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Response:**
```json
{
  "success": true,
  "data": {
    "invoices": [
      {
        "_id": "507f1f77bcf86cd799439011",
        "invoiceNumber": "INV-2025-001",
        "vendorName": "Acme Corp",
        "amount": 1500.00,
        "currency": "USD",
        "issueDate": "2025-01-15T00:00:00.000Z",
        "dueDate": "2025-02-15T00:00:00.000Z",
        "status": "approved",
        "createdAt": "2025-01-15T10:30:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 45,
      "pages": 3
    }
  }
}
```

### Get Invoice Details

```bash
curl -X GET http://localhost:3000/api/v1/invoices/507f1f77bcf86cd799439011 \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Response:**
```json
{
  "success": true,
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "invoiceNumber": "INV-2025-001",
    "vendorName": "Acme Corp",
    "vendorEmail": "billing@acme.com",
    "amount": 1500.00,
    "currency": "USD",
    "issueDate": "2025-01-15T00:00:00.000Z",
    "dueDate": "2025-02-15T00:00:00.000Z",
    "status": "approved",
    "lineItems": [
      {
        "description": "Consulting Services",
        "quantity": 10,
        "unitPrice": 100.00,
        "total": 1000.00
      },
      {
        "description": "Software License",
        "quantity": 1,
        "unitPrice": 500.00,
        "total": 500.00
      }
    ],
    "ocrData": {
      "confidence": 0.95,
      "processingTime": 1850,
      "language": "eng"
    },
    "approvalData": {
      "approvedBy": "admin@example.com",
      "approvedAt": "2025-01-15T11:00:00.000Z",
      "autoApproved": false
    }
  }
}
```

### Update Invoice

```bash
curl -X PUT http://localhost:3000/api/v1/invoices/507f1f77bcf86cd799439011 \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 1600.00,
    "vendorName": "Acme Corporation"
  }'
```

### Approve Invoice

```bash
curl -X POST http://localhost:3000/api/v1/invoices/507f1f77bcf86cd799439011/approve \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "notes": "Approved after verification"
  }'
```

### Reject Invoice

```bash
curl -X POST http://localhost:3000/api/v1/invoices/507f1f77bcf86cd799439011/reject \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "reason": "Incorrect amount"
  }'
```

### Delete Invoice

```bash
curl -X DELETE http://localhost:3000/api/v1/invoices/507f1f77bcf86cd799439011 \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Get Invoice Statistics

```bash
curl -X GET http://localhost:3000/api/v1/invoices/stats \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Response:**
```json
{
  "success": true,
  "data": {
    "byStatus": [
      { "_id": "pending", "count": 5, "totalAmount": 2500.00 },
      { "_id": "approved", "count": 15, "totalAmount": 45000.00 },
      { "_id": "paid", "count": 25, "totalAmount": 78000.00 }
    ],
    "byCurrency": [
      { "_id": "USD", "count": 30, "totalAmount": 95000.00 },
      { "_id": "EUR", "count": 10, "totalAmount": 25000.00 },
      { "_id": "GBP", "count": 5, "totalAmount": 5500.00 }
    ]
  }
}
```

## Payment Operations

### Create Payment

```bash
curl -X POST http://localhost:3000/api/v1/payments \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -H "X-Idempotency-Key: unique-key-123" \
  -d '{
    "invoiceId": "507f1f77bcf86cd799439011",
    "paymentMethod": "stripe",
    "metadata": {
      "customerName": "John Doe",
      "customerEmail": "john@example.com"
    }
  }'
```

**Response:**
```json
{
  "success": true,
  "message": "Payment intent created successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439012",
    "invoiceId": "507f1f77bcf86cd799439011",
    "amount": 1500.00,
    "currency": "USD",
    "status": "pending",
    "paymentMethod": "stripe",
    "paymentIntentId": "pi_1234567890",
    "transactionId": "pi_1234567890"
  }
}
```

### Process Payment

```bash
curl -X POST http://localhost:3000/api/v1/payments/507f1f77bcf86cd799439012/process \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "X-Idempotency-Key: unique-key-124"
```

**Response:**
```json
{
  "success": true,
  "message": "Payment processed successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439012",
    "status": "succeeded",
    "processedAt": "2025-01-15T12:00:00.000Z"
  }
}
```

### List Payments

```bash
curl -X GET "http://localhost:3000/api/v1/payments?status=succeeded&page=1" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Get Payment Details

```bash
curl -X GET http://localhost:3000/api/v1/payments/507f1f77bcf86cd799439012 \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Refund Payment

```bash
curl -X POST http://localhost:3000/api/v1/payments/507f1f77bcf86cd799439012/refund \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "reason": "Customer request"
  }'
```

### Get Payment Statistics

```bash
curl -X GET http://localhost:3000/api/v1/payments/stats \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## Reconciliation Operations

### Generate Report

```bash
curl -X GET "http://localhost:3000/api/v1/reconciliation/report?startDate=2025-01-01&endDate=2025-01-31" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Response:**
```json
{
  "success": true,
  "data": {
    "period": {
      "startDate": "2025-01-01T00:00:00.000Z",
      "endDate": "2025-01-31T23:59:59.999Z"
    },
    "summary": {
      "totalInvoices": 45,
      "totalPaid": 30,
      "totalOutstanding": 15,
      "totalOverdue": 5,
      "totalAmount": 125500.00,
      "paidAmount": 95000.00,
      "outstandingAmount": 30500.00
    },
    "agingReport": {
      "current": 15000.00,
      "days30": 8000.00,
      "days60": 5000.00,
      "days90": 2000.00,
      "over90": 500.00
    },
    "discrepancies": [
      {
        "invoiceId": "507f1f77bcf86cd799439013",
        "invoiceNumber": "INV-2025-002",
        "issue": "Amount mismatch: Payment 1500 vs Invoice 1550",
        "severity": "high"
      }
    ]
  }
}
```

### Export Report to PDF

```bash
curl -X GET "http://localhost:3000/api/v1/reconciliation/report/pdf?startDate=2025-01-01&endDate=2025-01-31" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  --output reconciliation_report.pdf
```

### Reconcile Payment

```bash
curl -X POST http://localhost:3000/api/v1/reconciliation/payment/507f1f77bcf86cd799439012 \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Reconcile All

```bash
curl -X POST http://localhost:3000/api/v1/reconciliation/reconcile-all \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## JavaScript/Node.js Examples

### Using Axios

```javascript
const axios = require('axios');

const API_URL = 'http://localhost:3000/api/v1';
let authToken = '';

// Login
async function login() {
  const response = await axios.post(`${API_URL}/auth/login`, {
    email: 'user@example.com',
    password: 'securePassword123'
  });
  authToken = response.data.data.token;
  return authToken;
}

// Upload Invoice
async function uploadInvoice(filePath) {
  const FormData = require('form-data');
  const fs = require('fs');
  
  const form = new FormData();
  form.append('file', fs.createReadStream(filePath));
  
  const response = await axios.post(`${API_URL}/invoices/upload`, form, {
    headers: {
      ...form.getHeaders(),
      'Authorization': `Bearer ${authToken}`
    }
  });
  
  return response.data;
}

// List Invoices
async function listInvoices(filters = {}) {
  const response = await axios.get(`${API_URL}/invoices`, {
    headers: { 'Authorization': `Bearer ${authToken}` },
    params: filters
  });
  
  return response.data.data.invoices;
}

// Create Payment
async function createPayment(invoiceId) {
  const response = await axios.post(`${API_URL}/payments`, {
    invoiceId,
    paymentMethod: 'stripe'
  }, {
    headers: {
      'Authorization': `Bearer ${authToken}`,
      'X-Idempotency-Key': `payment-${Date.now()}`
    }
  });
  
  return response.data.data;
}

// Usage
(async () => {
  await login();
  const invoices = await listInvoices({ status: 'approved' });
  console.log('Approved invoices:', invoices);
})();
```

### Using Fetch (Browser)

```javascript
const API_URL = 'http://localhost:3000/api/v1';
let authToken = localStorage.getItem('token');

// Login
async function login(email, password) {
  const response = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  
  const data = await response.json();
  authToken = data.data.token;
  localStorage.setItem('token', authToken);
  return data;
}

// Upload Invoice
async function uploadInvoice(file) {
  const formData = new FormData();
  formData.append('file', file);
  
  const response = await fetch(`${API_URL}/invoices/upload`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${authToken}` },
    body: formData
  });
  
  return await response.json();
}

// Get Invoice Stats
async function getInvoiceStats() {
  const response = await fetch(`${API_URL}/invoices/stats`, {
    headers: { 'Authorization': `Bearer ${authToken}` }
  });
  
  return await response.json();
}
```

## Python Examples

```python
import requests

API_URL = 'http://localhost:3000/api/v1'
auth_token = ''

# Login
def login(email, password):
    global auth_token
    response = requests.post(f'{API_URL}/auth/login', json={
        'email': email,
        'password': password
    })
    data = response.json()
    auth_token = data['data']['token']
    return auth_token

# Upload Invoice
def upload_invoice(file_path):
    with open(file_path, 'rb') as file:
        files = {'file': file}
        headers = {'Authorization': f'Bearer {auth_token}'}
        response = requests.post(
            f'{API_URL}/invoices/upload',
            files=files,
            headers=headers
        )
        return response.json()

# List Invoices
def list_invoices(status=None):
    headers = {'Authorization': f'Bearer {auth_token}'}
    params = {'status': status} if status else {}
    response = requests.get(
        f'{API_URL}/invoices',
        headers=headers,
        params=params
    )
    return response.json()['data']['invoices']

# Usage
if __name__ == '__main__':
    login('user@example.com', 'securePassword123')
    invoices = list_invoices(status='approved')
    print(f'Found {len(invoices)} approved invoices')
```

## Error Handling

All errors follow this format:

```json
{
  "success": false,
  "message": "Error description",
  "error": "Detailed error message",
  "statusCode": 400
}
```

### Common Status Codes

- **200**: Success
- **201**: Created
- **400**: Bad Request
- **401**: Unauthorized
- **403**: Forbidden
- **404**: Not Found
- **409**: Conflict
- **422**: Validation Error
- **429**: Too Many Requests
- **500**: Internal Server Error

## Rate Limiting

- **Limit**: 100 requests per 15 minutes per IP
- **Headers**:
  - `X-RateLimit-Limit`: Maximum requests
  - `X-RateLimit-Remaining`: Remaining requests
  - `X-RateLimit-Reset`: Reset timestamp

## Webhooks

### Stripe Webhook Example

```javascript
// Your webhook endpoint
app.post('/api/v1/payments/webhook', (req, res) => {
  const signature = req.headers['stripe-signature'];
  // Webhook is automatically verified and processed
  res.json({ received: true });
});
```

## Postman Collection

Import this collection into Postman for easy testing:

[Download Postman Collection](./postman_collection.json)

## Need Help?

- **Documentation**: http://localhost:3000/api-docs
- **Support**: support@invoiceautomation.com
- **GitHub Issues**: https://github.com/your-repo/issues
