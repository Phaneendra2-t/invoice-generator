import { Router } from 'express';
import invoiceController from '../controllers/invoiceController';
import { authenticate, authorize } from '../middleware/auth';
import { upload, handleUploadError } from '../middleware/upload';

const router = Router();

/**
 * @swagger
 * /invoices/upload:
 *   post:
 *     summary: Upload invoice file for OCR processing
 *     tags: [Invoices]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: Invoice uploaded successfully
 *       400:
 *         description: Invalid file or missing file
 */
router.post(
  '/upload',
  authenticate,
  authorize('admin', 'editor'),
  upload.single('file'),
  handleUploadError,
  invoiceController.uploadInvoice
);

/**
 * @swagger
 * /invoices/{invoiceId}/process-ocr:
 *   post:
 *     summary: Process OCR for uploaded invoice
 *     tags: [Invoices]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: invoiceId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: OCR processing completed
 *       404:
 *         description: Invoice not found
 */
router.post(
  '/:invoiceId/process-ocr',
  authenticate,
  authorize('admin', 'editor'),
  invoiceController.processOCR
);

/**
 * @swagger
 * /invoices:
 *   get:
 *     summary: List all invoices with filtering
 *     tags: [Invoices]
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
 *       - in: query
 *         name: vendorName
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of invoices
 */
router.get('/', authenticate, invoiceController.listInvoices);

/**
 * @swagger
 * /invoices/stats:
 *   get:
 *     summary: Get invoice statistics
 *     tags: [Invoices]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Invoice statistics
 */
router.get('/stats', authenticate, invoiceController.getInvoiceStats);

/**
 * @swagger
 * /invoices/{id}:
 *   get:
 *     summary: Get invoice by ID
 *     tags: [Invoices]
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
 *         description: Invoice details
 *       404:
 *         description: Invoice not found
 */
router.get('/:id', authenticate, invoiceController.getInvoice);

/**
 * @swagger
 * /invoices/{id}:
 *   put:
 *     summary: Update invoice
 *     tags: [Invoices]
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
 *     responses:
 *       200:
 *         description: Invoice updated successfully
 */
router.put(
  '/:id',
  authenticate,
  authorize('admin', 'editor'),
  invoiceController.updateInvoice
);

/**
 * @swagger
 * /invoices/{id}/approve:
 *   post:
 *     summary: Approve invoice
 *     tags: [Invoices]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Invoice approved
 */
router.post(
  '/:id/approve',
  authenticate,
  authorize('admin', 'editor'),
  invoiceController.approveInvoice
);

/**
 * @swagger
 * /invoices/{id}/reject:
 *   post:
 *     summary: Reject invoice
 *     tags: [Invoices]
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
 *         description: Invoice rejected
 */
router.post(
  '/:id/reject',
  authenticate,
  authorize('admin', 'editor'),
  invoiceController.rejectInvoice
);

/**
 * @swagger
 * /invoices/{id}:
 *   delete:
 *     summary: Delete invoice
 *     tags: [Invoices]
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
 *         description: Invoice deleted
 */
router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  invoiceController.deleteInvoice
);

export default router;
