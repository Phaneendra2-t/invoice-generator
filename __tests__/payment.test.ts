import request from 'supertest';
import app from '../src/server';
import Payment from '../src/models/Payment';
import Invoice from '../src/models/Invoice';
import User from '../src/models/User';
import jwt from 'jsonwebtoken';

describe('Payment API', () => {
  let authToken: string;
  let invoiceId: string;

  beforeAll(async () => {
    // Create test user
    const user = await User.create({
      email: 'payment-test@example.com',
      password: 'password123',
      name: 'Payment Test User',
      role: 'admin',
    });

    // Generate token
    const jwtSecret = process.env.JWT_SECRET || 'default-secret';
    authToken = jwt.sign({ id: user.id }, jwtSecret, { expiresIn: '1d' });

    // Create test invoice
    const invoice = await Invoice.create({
      invoiceNumber: 'TEST-001',
      vendorName: 'Test Vendor',
      amount: 1000,
      currency: 'USD',
      issueDate: new Date(),
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      status: 'approved',
      fileUrl: '/test/path',
    });
    invoiceId = invoice.id;
  });

  afterAll(async () => {
    await User.deleteMany({});
    await Invoice.deleteMany({});
    await Payment.deleteMany({});
  });

  describe('POST /api/v1/payments', () => {
    it('should create a payment intent', async () => {
      const response = await request(app)
        .post('/api/v1/payments')
        .set('Authorization', `Bearer ${authToken}`)
        .set('X-Idempotency-Key', 'test-key-123')
        .send({
          invoiceId,
          paymentMethod: 'stripe',
          metadata: {
            customerName: 'Test Customer',
          },
        })
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.status).toBe('pending');
    });

    it('should require idempotency key', async () => {
      await request(app)
        .post('/api/v1/payments')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          invoiceId,
          paymentMethod: 'stripe',
        })
        .expect(400);
    });
  });

  describe('GET /api/v1/payments/stats', () => {
    it('should return payment statistics', async () => {
      const response = await request(app)
        .get('/api/v1/payments/stats')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.byStatus).toBeDefined();
    });
  });
});
