import { Router } from 'express';
import reconciliationController from '../controllers/reconciliationController';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

/**
 * @swagger
 * /reconciliation/payment/{paymentId}:
 *   post:
 *     summary: Reconcile a specific payment
 *     tags: [Reconciliation]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: paymentId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Payment reconciled successfully
 */
router.post(
  '/payment/:paymentId',
  authenticate,
  authorize('admin', 'editor'),
  reconciliationController.reconcilePayment
);

/**
 * @swagger
 * /reconciliation/report:
 *   get:
 *     summary: Generate reconciliation report
 *     tags: [Reconciliation]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: startDate
 *         required: true
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: endDate
 *         required: true
 *         schema:
 *           type: string
 *           format: date
 *     responses:
 *       200:
 *         description: Reconciliation report
 */
router.get('/report', authenticate, reconciliationController.generateReport);

/**
 * @swagger
 * /reconciliation/report/pdf:
 *   get:
 *     summary: Export reconciliation report as PDF
 *     tags: [Reconciliation]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: startDate
 *         required: true
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: endDate
 *         required: true
 *         schema:
 *           type: string
 *           format: date
 *     responses:
 *       200:
 *         description: PDF file download
 */
router.get('/report/pdf', authenticate, reconciliationController.exportReportPDF);

/**
 * @swagger
 * /reconciliation/reconcile-all:
 *   post:
 *     summary: Reconcile all paid invoices
 *     tags: [Reconciliation]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Bulk reconciliation completed
 */
router.post(
  '/reconcile-all',
  authenticate,
  authorize('admin'),
  reconciliationController.reconcileAll
);

export default router;
