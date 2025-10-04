import { Request, Response } from 'express';
import Invoice from '../models/Invoice';
import ocrService from '../services/ocrService';
import { publishEvent, ROUTING_KEYS } from '../config/messageQueue';
import { logger } from '../utils/logger';
import { AppError } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';

export class InvoiceController {
  async uploadInvoice(req: AuthRequest, res: Response) {
    try {
      if (!req.file) {
        throw new AppError('No file uploaded', 400);
      }

      const { originalname, mimetype, size, path: filePath } = req.file;

      // Create initial invoice record
      const invoice = await Invoice.create({
        invoiceNumber: `INV-${Date.now()}`, // Temporary, will be updated after OCR
        vendorName: 'Pending Extraction',
        amount: 0,
        currency: 'USD',
        issueDate: new Date(),
        dueDate: new Date(),
        status: 'pending',
        fileUrl: filePath,
        fileMetadata: {
          originalName: originalname,
          mimeType: mimetype,
          size,
          uploadedAt: new Date(),
        },
      });

      // Publish event for OCR processing
      await publishEvent(ROUTING_KEYS.INVOICE_UPLOADED, {
        id: invoice.id,
        fileUrl: filePath,
        mimeType: mimetype,
      });

      logger.info('Invoice uploaded', {
        invoiceId: invoice.id,
        fileName: originalname,
      });

      res.status(201).json({
        success: true,
        message: 'Invoice uploaded successfully. OCR processing started.',
        data: {
          invoiceId: invoice.id,
          status: invoice.status,
        },
      });
    } catch (error) {
      logger.error('Invoice upload failed:', error);
      throw error;
    }
  }

  async processOCR(req: Request, res: Response) {
    try {
      const { invoiceId } = req.params;

      const invoice = await Invoice.findById(invoiceId);
      if (!invoice) {
        throw new AppError('Invoice not found', 404);
      }

      // Perform OCR
      const ocrResult = await ocrService.processFile(
        invoice.fileUrl,
        invoice.fileMetadata?.mimeType || 'application/pdf'
      );

      // Validate OCR result
      const validation = ocrService.validateOCRResult(ocrResult);

      // Extract invoice data
      const extractedData = ocrService.extractInvoiceData(ocrResult.rawText);

      // Update invoice with extracted data
      invoice.invoiceNumber = extractedData.invoiceNumber || invoice.invoiceNumber;
      invoice.vendorName = extractedData.vendorName || invoice.vendorName;
      invoice.vendorEmail = extractedData.vendorEmail;
      invoice.amount = extractedData.amount || invoice.amount;
      invoice.currency = extractedData.currency || invoice.currency;
      invoice.issueDate = extractedData.issueDate || invoice.issueDate;
      invoice.dueDate = extractedData.dueDate || invoice.dueDate;
      invoice.lineItems = extractedData.lineItems || [];
      invoice.taxAmount = extractedData.taxAmount;
      invoice.subtotal = extractedData.subtotal;
      invoice.ocrData = ocrResult;
      invoice.status = 'extracted';

      // Set validation flags
      invoice.validationFlags = {
        hasDiscrepancies: !validation.isValid,
        issues: validation.issues,
        validatedAt: new Date(),
      };

      await invoice.save();

      // Publish event
      await publishEvent(ROUTING_KEYS.INVOICE_EXTRACTED, {
        id: invoice.id,
        extractedData,
        validation,
      });

      logger.info('OCR processing completed', {
        invoiceId: invoice.id,
        confidence: ocrResult.confidence,
      });

      res.json({
        success: true,
        message: 'OCR processing completed',
        data: {
          invoice,
          ocrResult,
          validation,
        },
      });
    } catch (error) {
      logger.error('OCR processing failed:', error);
      throw error;
    }
  }

  async getInvoice(req: Request, res: Response) {
    try {
      const { id } = req.params;

      const invoice = await Invoice.findById(id).populate('paymentId');
      if (!invoice) {
        throw new AppError('Invoice not found', 404);
      }

      res.json({
        success: true,
        data: invoice,
      });
    } catch (error) {
      logger.error('Failed to get invoice:', error);
      throw error;
    }
  }

  async listInvoices(req: Request, res: Response) {
    try {
      const {
        page = 1,
        limit = 20,
        status,
        vendorName,
        startDate,
        endDate,
        minAmount,
        maxAmount,
        currency,
      } = req.query;

      const query: any = {};

      if (status) query.status = status;
      if (vendorName) query.vendorName = new RegExp(vendorName as string, 'i');
      if (currency) query.currency = currency;

      if (startDate || endDate) {
        query.issueDate = {};
        if (startDate) query.issueDate.$gte = new Date(startDate as string);
        if (endDate) query.issueDate.$lte = new Date(endDate as string);
      }

      if (minAmount || maxAmount) {
        query.amount = {};
        if (minAmount) query.amount.$gte = parseFloat(minAmount as string);
        if (maxAmount) query.amount.$lte = parseFloat(maxAmount as string);
      }

      const skip = (Number(page) - 1) * Number(limit);

      const [invoices, total] = await Promise.all([
        Invoice.find(query)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(Number(limit))
          .populate('paymentId'),
        Invoice.countDocuments(query),
      ]);

      res.json({
        success: true,
        data: {
          invoices,
          pagination: {
            page: Number(page),
            limit: Number(limit),
            total,
            pages: Math.ceil(total / Number(limit)),
          },
        },
      });
    } catch (error) {
      logger.error('Failed to list invoices:', error);
      throw error;
    }
  }

  async updateInvoice(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const updates = req.body;

      const invoice = await Invoice.findByIdAndUpdate(id, updates, {
        new: true,
        runValidators: true,
      });

      if (!invoice) {
        throw new AppError('Invoice not found', 404);
      }

      logger.info('Invoice updated', {
        invoiceId: invoice.id,
        updatedBy: req.user?.email,
      });

      res.json({
        success: true,
        message: 'Invoice updated successfully',
        data: invoice,
      });
    } catch (error) {
      logger.error('Failed to update invoice:', error);
      throw error;
    }
  }

  async approveInvoice(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const { notes } = req.body;

      const invoice = await Invoice.findById(id);
      if (!invoice) {
        throw new AppError('Invoice not found', 404);
      }

      if (invoice.status === 'paid' || invoice.status === 'reconciled') {
        throw new AppError('Invoice already processed', 400);
      }

      const autoApproveThreshold = parseFloat(
        process.env.AUTO_APPROVE_THRESHOLD || '500'
      );

      invoice.status = 'approved';
      invoice.approvalData = {
        approvedBy: req.user?.email,
        approvedAt: new Date(),
        autoApproved: invoice.amount < autoApproveThreshold,
        approvalNotes: notes,
      };

      await invoice.save();

      // Publish event
      await publishEvent(ROUTING_KEYS.INVOICE_APPROVED, {
        id: invoice.id,
        amount: invoice.amount,
        currency: invoice.currency,
      });

      logger.info('Invoice approved', {
        invoiceId: invoice.id,
        approvedBy: req.user?.email,
      });

      res.json({
        success: true,
        message: 'Invoice approved successfully',
        data: invoice,
      });
    } catch (error) {
      logger.error('Failed to approve invoice:', error);
      throw error;
    }
  }

  async rejectInvoice(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const { reason } = req.body;

      const invoice = await Invoice.findById(id);
      if (!invoice) {
        throw new AppError('Invoice not found', 404);
      }

      invoice.status = 'rejected';
      invoice.validationFlags = {
        hasDiscrepancies: true,
        issues: [reason || 'Rejected by user'],
        validatedAt: new Date(),
        validatedBy: req.user?.email,
      };

      await invoice.save();

      logger.info('Invoice rejected', {
        invoiceId: invoice.id,
        rejectedBy: req.user?.email,
        reason,
      });

      res.json({
        success: true,
        message: 'Invoice rejected',
        data: invoice,
      });
    } catch (error) {
      logger.error('Failed to reject invoice:', error);
      throw error;
    }
  }

  async deleteInvoice(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;

      const invoice = await Invoice.findById(id);
      if (!invoice) {
        throw new AppError('Invoice not found', 404);
      }

      if (invoice.status === 'paid' || invoice.status === 'reconciled') {
        throw new AppError('Cannot delete paid or reconciled invoices', 400);
      }

      await invoice.deleteOne();

      logger.info('Invoice deleted', {
        invoiceId: id,
        deletedBy: req.user?.email,
      });

      res.json({
        success: true,
        message: 'Invoice deleted successfully',
      });
    } catch (error) {
      logger.error('Failed to delete invoice:', error);
      throw error;
    }
  }

  async getInvoiceStats(req: Request, res: Response) {
    try {
      const stats = await Invoice.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            totalAmount: { $sum: '$amount' },
          },
        },
      ]);

      const currencyStats = await Invoice.aggregate([
        {
          $group: {
            _id: '$currency',
            count: { $sum: 1 },
            totalAmount: { $sum: '$amount' },
          },
        },
      ]);

      res.json({
        success: true,
        data: {
          byStatus: stats,
          byCurrency: currencyStats,
        },
      });
    } catch (error) {
      logger.error('Failed to get invoice stats:', error);
      throw error;
    }
  }
}

export default new InvoiceController();
