// Simplified Demo Server - No external dependencies required
const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());

// In-memory storage for demo
const invoices = [];
const payments = [];
let users = [
  {
    id: '1',
    email: 'admin@example.com',
    password: 'admin123', // In production, this would be hashed
    name: 'Admin User',
    role: 'admin'
  }
];

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    message: 'Invoice Automation Demo Server Running'
  });
});

// Auth endpoints
app.post('/api/v1/auth/login', (req, res) => {
  const { email, password } = req.body;
  const user = users.find(u => u.email === email && u.password === password);
  
  if (user) {
    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role
        },
        token: 'demo-jwt-token-' + Date.now()
      }
    });
  } else {
    res.status(401).json({
      success: false,
      message: 'Invalid credentials'
    });
  }
});

// Invoice endpoints
app.post('/api/v1/invoices/upload', (req, res) => {
  const invoice = {
    _id: Date.now().toString(),
    invoiceNumber: `INV-${Date.now()}`,
    vendorName: 'Demo Vendor',
    amount: Math.random() * 1000 + 100,
    currency: 'USD',
    status: 'pending',
    issueDate: new Date(),
    dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    createdAt: new Date()
  };
  
  invoices.push(invoice);
  
  res.status(201).json({
    success: true,
    message: 'Invoice uploaded successfully. OCR processing started.',
    data: {
      invoiceId: invoice._id,
      status: invoice.status
    }
  });
});

app.get('/api/v1/invoices', (req, res) => {
  res.json({
    success: true,
    data: {
      invoices: invoices,
      pagination: {
        page: 1,
        limit: 20,
        total: invoices.length,
        pages: 1
      }
    }
  });
});

app.get('/api/v1/invoices/stats', (req, res) => {
  res.json({
    success: true,
    data: {
      byStatus: [
        { _id: 'pending', count: invoices.filter(i => i.status === 'pending').length },
        { _id: 'approved', count: invoices.filter(i => i.status === 'approved').length },
        { _id: 'paid', count: invoices.filter(i => i.status === 'paid').length }
      ],
      byCurrency: [
        { _id: 'USD', count: invoices.length, totalAmount: invoices.reduce((sum, i) => sum + i.amount, 0) }
      ]
    }
  });
});

app.get('/api/v1/invoices/:id', (req, res) => {
  const invoice = invoices.find(i => i._id === req.params.id);
  if (invoice) {
    res.json({ success: true, data: invoice });
  } else {
    res.status(404).json({ success: false, message: 'Invoice not found' });
  }
});

// Payment endpoints
app.get('/api/v1/payments', (req, res) => {
  res.json({
    success: true,
    data: {
      payments: payments,
      pagination: {
        page: 1,
        limit: 20,
        total: payments.length,
        pages: 1
      }
    }
  });
});

app.get('/api/v1/payments/stats', (req, res) => {
  res.json({
    success: true,
    data: {
      byStatus: [
        { _id: 'succeeded', count: payments.filter(p => p.status === 'succeeded').length },
        { _id: 'pending', count: payments.filter(p => p.status === 'pending').length }
      ],
      byMethod: [
        { _id: 'stripe', count: payments.length }
      ]
    }
  });
});

// API Documentation
app.get('/api-docs', (req, res) => {
  res.send(`
    <html>
      <head>
        <title>Invoice Automation API - Demo</title>
        <style>
          body { font-family: Arial, sans-serif; max-width: 800px; margin: 50px auto; padding: 20px; }
          h1 { color: #0ea5e9; }
          .endpoint { background: #f5f5f5; padding: 15px; margin: 10px 0; border-radius: 5px; }
          .method { display: inline-block; padding: 5px 10px; border-radius: 3px; font-weight: bold; }
          .post { background: #10b981; color: white; }
          .get { background: #0ea5e9; color: white; }
          code { background: #e5e7eb; padding: 2px 5px; border-radius: 3px; }
        </style>
      </head>
      <body>
        <h1>📄 Invoice Automation API - Demo Mode</h1>
        <p>This is a simplified demo server running without external dependencies.</p>
        
        <h2>Available Endpoints:</h2>
        
        <div class="endpoint">
          <span class="method post">POST</span>
          <code>/api/v1/auth/login</code>
          <p>Login with: email: admin@example.com, password: admin123</p>
        </div>
        
        <div class="endpoint">
          <span class="method post">POST</span>
          <code>/api/v1/invoices/upload</code>
          <p>Upload a new invoice (demo data)</p>
        </div>
        
        <div class="endpoint">
          <span class="method get">GET</span>
          <code>/api/v1/invoices</code>
          <p>List all invoices</p>
        </div>
        
        <div class="endpoint">
          <span class="method get">GET</span>
          <code>/api/v1/invoices/stats</code>
          <p>Get invoice statistics</p>
        </div>
        
        <div class="endpoint">
          <span class="method get">GET</span>
          <code>/api/v1/payments</code>
          <p>List all payments</p>
        </div>
        
        <div class="endpoint">
          <span class="method get">GET</span>
          <code>/health</code>
          <p>Health check endpoint</p>
        </div>
        
        <h2>Demo Credentials:</h2>
        <p><strong>Email:</strong> admin@example.com</p>
        <p><strong>Password:</strong> admin123</p>
        
        <p style="margin-top: 30px; color: #666;">
          <strong>Note:</strong> This is a demo version. For full functionality with OCR, payments, and database, 
          please run with Docker Compose or install MongoDB, Redis, and RabbitMQ.
        </p>
      </body>
    </html>
  `);
});

// Start server
app.listen(PORT, () => {
  console.log('');
  console.log('🚀 Invoice Automation Demo Server Started!');
  console.log('');
  console.log(`✓ Server running at: http://localhost:${PORT}`);
  console.log(`✓ API Documentation: http://localhost:${PORT}/api-docs`);
  console.log(`✓ Health Check: http://localhost:${PORT}/health`);
  console.log('');
  console.log('📝 Demo Credentials:');
  console.log('   Email: admin@example.com');
  console.log('   Password: admin123');
  console.log('');
  console.log('⚠️  Note: This is a simplified demo without OCR, database, or payment processing.');
  console.log('   For full features, use: docker-compose up -d');
  console.log('');
});
