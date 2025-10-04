import cron from 'node-cron';
import Invoice from '../models/Invoice';
import paymentService from '../services/paymentService';
import reconciliationService from '../services/reconciliationService';
import { logger } from '../utils/logger';

export const initializeCronJobs = (): void => {
  // Check for overdue invoices every day at midnight
  cron.schedule('0 0 * * *', async () => {
    try {
      logger.info('Running overdue invoice check...');

      const now = new Date();
      const result = await Invoice.updateMany(
        {
          dueDate: { $lt: now },
          status: { $nin: ['paid', 'reconciled', 'overdue'] },
        },
        {
          $set: { status: 'overdue' },
        }
      );

      logger.info('Overdue invoice check completed', {
        updated: result.modifiedCount,
      });
    } catch (error) {
      logger.error('Overdue invoice check failed:', error);
    }
  });

  // Retry failed payments every 6 hours
  cron.schedule('0 */6 * * *', async () => {
    try {
      logger.info('Running failed payment retry...');
      await paymentService.retryFailedPayments();
      logger.info('Failed payment retry completed');
    } catch (error) {
      logger.error('Failed payment retry error:', error);
    }
  });

  // Generate daily reconciliation report at 6 AM
  cron.schedule('0 6 * * *', async () => {
    try {
      logger.info('Generating daily reconciliation report...');

      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 1);

      const report = await reconciliationService.generateReconciliationReport(
        startDate,
        endDate
      );

      logger.info('Daily reconciliation report generated', {
        totalInvoices: report.summary.totalInvoices,
        discrepancies: report.discrepancies.length,
      });

      // Optionally export to PDF
      if (report.discrepancies.length > 0) {
        await reconciliationService.exportReportToPDF(report);
        logger.info('Reconciliation report exported to PDF');
      }
    } catch (error) {
      logger.error('Daily reconciliation report failed:', error);
    }
  });

  // Auto-reconcile paid invoices every hour
  cron.schedule('0 * * * *', async () => {
    try {
      logger.info('Running auto-reconciliation...');
      await reconciliationService.reconcileAllPaidInvoices();
      logger.info('Auto-reconciliation completed');
    } catch (error) {
      logger.error('Auto-reconciliation failed:', error);
    }
  });

  // Clean up old logs and temporary files weekly
  cron.schedule('0 2 * * 0', async () => {
    try {
      logger.info('Running weekly cleanup...');
      // Add cleanup logic here
      logger.info('Weekly cleanup completed');
    } catch (error) {
      logger.error('Weekly cleanup failed:', error);
    }
  });

  logger.info('Cron jobs initialized');
};
