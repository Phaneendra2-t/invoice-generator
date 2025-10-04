import request from 'supertest';
import app from '../src/server';
import Invoice from '../src/models/Invoice';
import User from '../src/models/User';
import jwt from 'jsonwebtoken';

describe('Invoice API', () => {
  let authToken: string;
  let userId: string;

  beforeAll(async () => {
    // Create test user
    const user = await User.create({
      email: 'test@example.com',
      password: 'password123',
      name: 'Test User',
      role: 'admin',
    });
    userId = user.id;

    // Generate token
    const jwtSecret = process.env.JWT_SECRET || 'default-secret';
    authToken = jwt.sign({ id: userId }, jwtSecret, { expiresIn: '1d' });
  });

  afterAll(async () => {
    await User.deleteMany({});
    await Invoice.deleteMany({});
  });

  describe('POST /api/v1/invoices/upload', () => {
    it('should upload an invoice file', async () => {
      const response = await request(app)
        .post('/api/v1/invoices/upload')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', Buffer.from('test file content'), 'test-invoice.pdf')
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.invoiceId).toBeDefined();
    });

    it('should reject upload without authentication', async () => {
      await request(app)
        .post('/api/v1/invoices/upload')
        .attach('file', Buffer.from('test file content'), 'test-invoice.pdf')
        .expect(401);
    });
  });

  describe('GET /api/v1/invoices', () => {
    it('should list invoices', async () => {
      const response = await request(app)
        .get('/api/v1/invoices')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.invoices).toBeInstanceOf(Array);
    });

    it('should filter invoices by status', async () => {
      const response = await request(app)
        .get('/api/v1/invoices?status=pending')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
    });
  });

  describe('GET /api/v1/invoices/stats', () => {
    it('should return invoice statistics', async () => {
      const response = await request(app)
        .get('/api/v1/invoices/stats')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.byStatus).toBeDefined();
    });
  });
});
