// MongoDB initialization script
db = db.getSiblingDB('invoice_automation');

// Create collections
db.createCollection('invoices');
db.createCollection('payments');
db.createCollection('users');

// Create indexes for invoices
db.invoices.createIndex({ invoiceNumber: 1 }, { unique: true });
db.invoices.createIndex({ vendorName: 1 });
db.invoices.createIndex({ status: 1 });
db.invoices.createIndex({ amount: 1 });
db.invoices.createIndex({ issueDate: 1 });
db.invoices.createIndex({ dueDate: 1 });
db.invoices.createIndex({ createdAt: -1 });
db.invoices.createIndex({ status: 1, dueDate: 1 });
db.invoices.createIndex({ vendorName: 1, status: 1 });

// Create indexes for payments
db.payments.createIndex({ invoiceId: 1 });
db.payments.createIndex({ status: 1 });
db.payments.createIndex({ transactionId: 1 }, { unique: true, sparse: true });
db.payments.createIndex({ paymentIntentId: 1 }, { unique: true, sparse: true });
db.payments.createIndex({ createdAt: -1 });
db.payments.createIndex({ status: 1, nextRetryAt: 1 });
db.payments.createIndex({ invoiceId: 1, status: 1 });

// Create indexes for users
db.users.createIndex({ email: 1 }, { unique: true });
db.users.createIndex({ role: 1 });

// Create default admin user (password: admin123)
db.users.insertOne({
  email: 'admin@example.com',
  password: '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5lW7QK5d7Ry0G', // hashed: admin123
  name: 'Admin User',
  role: 'admin',
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date()
});

print('MongoDB initialization completed successfully!');
