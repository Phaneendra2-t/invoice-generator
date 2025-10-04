import { Request, Response } from 'express';
import reconciliationService from '../services/reconciliationService';
import { logger } from '../utils/logger';
import { AppError } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';

export class ReconciliationController {
  async reconcilePayment(req: AuthRequest, res: Response) {
    try {
      const { paymentId } = req.params;

      await reconciliationService.reconcilePayment(paymentId);

      logger.info('Payment reconciled', {
        paymentId,
        reconciledBy: req.user?.email,
      });

      res.json({
        success: true,
        message: 'Payment reconciled successfully',
      });
    } catch (error) {
      logger.error('Reconciliation failed:', error);
      throw error;
    }
  }

  async generateReport(req: Request, res: Response) {
    try {
      const { startDate, endDate } = req.query;

      if (!startDate || !endDate) {
        throw new AppError('Start date and end date are required', 400);
      }

      const report = await reconciliationService.generateReconciliationReport(
        new Date(startDate as string),
        new Date(endDate as string)
      );

      res.json({
        success: true,
        data: report,
      });
    } catch (error) {
      logger.error('Failed to generate report:', error);
      throw error;
    }
  }

  async exportReportPDF(req: Request, res: Response) {
    try {
      const { startDate, endDate } = req.query;

      if (!startDate || !endDate) {
        throw new AppError('Start date and end date are required', 400);
      }

      const report = await reconciliationService.generateReconciliationReport(
        new Date(startDate as string),
        new Date(endDate as string)
      );

      const pdfPath = await reconciliationService.exportReportToPDF(report);

      res.download(pdfPath, 'reconciliation_report.pdf', (err) => {
        if (err) {
          logger.error('Failed to download PDF:', err);
        }
      });
    } catch (error) {
      logger.error('Failed to export PDF:', error);
      throw error;
    }
  }

  async reconcileAll(req: AuthRequest, res: Response) {
    try {
      await reconciliationService.reconcileAllPaidInvoices();

      logger.info('Bulk reconciliation completed', {
        initiatedBy: req.user?.email,
      });

      res.json({
        success: true,
        message: 'Bulk reconciliation completed',
      });
    } catch (error) {
      logger.error('Bulk reconciliation failed:', error);
      throw error;
    }
  }
}

export default new ReconciliationController();
