import { Router } from 'express';
import paymentController from '../controllers/paymentController';
import { authenticate, authorize } from '../middleware/auth';
import { idempotencyCheck } from '../middleware/validation';

const router = Router();

/**
 * @swagger
 * /payments:
 *   post:
 *     summary: Create payment intent
 *     tags: [Payments]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - invoiceId
 *               - paymentMethod
 *             properties:
 *               invoiceId:
 *                 type: string
 *               paymentMethod:
 *                 type: string
 *                 enum: [stripe, paypal, bank_transfer, check]
 *               metadata:
 *                 type: object
 *     responses:
 *       201:
 *         description: Payment intent created
 */
router.post(
  '/',
  authenticate,
  authorize('admin', 'editor'),
  idempotencyCheck,
  paymentController.createPayment
);

/**
 * @swagger
 * /payments/{id}/process:
 *   post:
 *     summary: Process payment
 *     tags: [Payments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Payment processed successfully
 */
router.post(
  '/:id/process',
  authenticate,
  authorize('admin', 'editor'),
  idempotencyCheck,
  paymentController.processPayment
);

/**
 * @swagger
 * /payments:
 *   get:
 *     summary: List all payments
 *     tags: [Payments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of payments
 */
router.get('/', authenticate, paymentController.listPayments);

/**
 * @swagger
 * /payments/stats:
 *   get:
 *     summary: Get payment statistics
 *     tags: [Payments]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Payment statistics
 */
router.get('/stats', authenticate, paymentController.getPaymentStats);

/**
 * @swagger
 * /payments/{id}:
 *   get:
 *     summary: Get payment by ID
 *     tags: [Payments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Payment details
 */
router.get('/:id', authenticate, paymentController.getPayment);

/**
 * @swagger
 * /payments/{id}/refund:
 *   post:
 *     summary: Refund payment
 *     tags: [Payments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               reason:
 *                 type: string
 *     responses:
 *       200:
 *         description: Payment refunded
 */
router.post(
  '/:id/refund',
  authenticate,
  authorize('admin'),
  paymentController.refundPayment
);

/**
 * @swagger
 * /payments/retry-failed:
 *   post:
 *     summary: Retry all failed payments
 *     tags: [Payments]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Retry initiated
 */
router.post(
  '/retry-failed',
  authenticate,
  authorize('admin'),
  paymentController.retryFailedPayments
);

/**
 * @swagger
 * /payments/webhook:
 *   post:
 *     summary: Handle payment gateway webhooks
 *     tags: [Payments]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *     responses:
 *       200:
 *         description: Webhook processed
 */
router.post('/webhook', paymentController.handleWebhook);

export default router;
