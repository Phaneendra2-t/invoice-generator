import { consumeQueue, QUEUES, publishEvent, ROUTING_KEYS } from '../config/messageQueue';
import ocrService from '../services/ocrService';
import Invoice from '../models/Invoice';
import { logger } from '../utils/logger';

export const startOCRWorker = async (): Promise<void> => {
  logger.info('Starting OCR worker...');

  await consumeQueue(QUEUES.OCR_PROCESSING, async (message) => {
    const { id, fileUrl, mimeType } = message;

    try {
      logger.info('Processing OCR for invoice', { invoiceId: id });

      const invoice = await Invoice.findById(id);
      if (!invoice) {
        throw new Error('Invoice not found');
      }

      // Perform OCR
      const ocrResult = await ocrService.processFile(fileUrl, mimeType);

      // Validate OCR result
      const validation = ocrService.validateOCRResult(ocrResult);

      // Extract invoice data
      const extractedData = ocrService.extractInvoiceData(ocrResult.rawText);

      // Update invoice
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

      // Auto-validate if no issues
      if (validation.isValid) {
        invoice.status = 'validated';
        await invoice.save();

        await publishEvent(ROUTING_KEYS.INVOICE_VALIDATED, {
          id: invoice.id,
        });

        // Auto-approve if below threshold
        const autoApproveThreshold = parseFloat(
          process.env.AUTO_APPROVE_THRESHOLD || '500'
        );

        if (invoice.amount < autoApproveThreshold) {
          invoice.status = 'approved';
          invoice.approvalData = {
            autoApproved: true,
            approvedAt: new Date(),
          };
          await invoice.save();

          await publishEvent(ROUTING_KEYS.INVOICE_APPROVED, {
            id: invoice.id,
            amount: invoice.amount,
            currency: invoice.currency,
          });

          logger.info('Invoice auto-approved', {
            invoiceId: invoice.id,
            amount: invoice.amount,
          });
        }
      }

      logger.info('OCR processing completed', {
        invoiceId: invoice.id,
        confidence: ocrResult.confidence,
      });
    } catch (error) {
      logger.error('OCR worker error:', error);
      throw error;
    }
  });
};
