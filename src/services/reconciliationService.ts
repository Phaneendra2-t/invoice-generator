import Invoice from '../models/Invoice';
import Payment from '../models/Payment';
import { logger } from '../utils/logger';
import puppeteer from 'puppeteer';
import path from 'path';
import fs from 'fs/promises';

export interface ReconciliationReport {
  period: {
    startDate: Date;
    endDate: Date;
  };
  summary: {
    totalInvoices: number;
    totalPaid: number;
    totalOutstanding: number;
    totalOverdue: number;
    totalAmount: number;
    paidAmount: number;
    outstandingAmount: number;
  };
  invoicesByStatus: {
    [status: string]: number;
  };
  invoicesByCurrency: {
    [currency: string]: {
      count: number;
      totalAmount: number;
    };
  };
  discrepancies: Array<{
    invoiceId: string;
    invoiceNumber: string;
    issue: string;
    severity: 'low' | 'medium' | 'high';
  }>;
  agingReport: {
    current: number;
    days30: number;
    days60: number;
    days90: number;
    over90: number;
  };
}

export class ReconciliationService {
  async reconcilePayment(paymentId: string): Promise<void> {
    try {
      const payment = await Payment.findById(paymentId).populate('invoiceId');
      if (!payment) {
        throw new Error('Payment not found');
      }

      const invoice = await Invoice.findById(payment.invoiceId);
      if (!invoice) {
        throw new Error('Invoice not found');
      }

      const discrepancies: string[] = [];

      // Check amount matching with tolerance
      const tolerance = 0.01; // 1% tolerance
      const amountDiff = Math.abs(payment.amount - invoice.amount);
      const amountDiffPercent = (amountDiff / invoice.amount) * 100;

      if (amountDiffPercent > tolerance) {
        discrepancies.push(
          `Amount mismatch: Payment ${payment.amount} vs Invoice ${invoice.amount}`
        );
      }

      // Check currency matching
      if (payment.currency !== invoice.currency) {
        discrepancies.push(
          `Currency mismatch: Payment ${payment.currency} vs Invoice ${invoice.currency}`
        );
      }

      // Check payment status
      if (payment.status !== 'succeeded') {
        discrepancies.push(`Payment status is ${payment.status}, not succeeded`);
      }

      // Update reconciliation data
      payment.reconciliationData = {
        reconciled: discrepancies.length === 0,
        reconciledAt: new Date(),
        reconciledBy: 'system',
        discrepancies: discrepancies.length > 0 ? discrepancies : undefined,
      };

      await payment.save();

      // Update invoice status if reconciled
      if (discrepancies.length === 0) {
        invoice.status = 'reconciled';
        await invoice.save();

        logger.info('Payment reconciled successfully', {
          paymentId: payment.id,
          invoiceId: invoice.id,
        });
      } else {
        logger.warn('Payment reconciliation found discrepancies', {
          paymentId: payment.id,
          invoiceId: invoice.id,
          discrepancies,
        });
      }
    } catch (error) {
      logger.error('Reconciliation failed:', error);
      throw error;
    }
  }

  async generateReconciliationReport(
    startDate: Date,
    endDate: Date
  ): Promise<ReconciliationReport> {
    try {
      const invoices = await Invoice.find({
        createdAt: {
          $gte: startDate,
          $lte: endDate,
        },
      });

      const payments = await Payment.find({
        createdAt: {
          $gte: startDate,
          $lte: endDate,
        },
      });

      // Calculate summary
      const totalInvoices = invoices.length;
      const paidInvoices = invoices.filter(
        (inv) => inv.status === 'paid' || inv.status === 'reconciled'
      );
      const overdueInvoices = invoices.filter((inv) => inv.status === 'overdue');

      const totalAmount = invoices.reduce((sum, inv) => sum + inv.amount, 0);
      const paidAmount = paidInvoices.reduce((sum, inv) => sum + inv.amount, 0);
      const outstandingAmount = totalAmount - paidAmount;

      // Group by status
      const invoicesByStatus: { [status: string]: number } = {};
      invoices.forEach((inv) => {
        invoicesByStatus[inv.status] = (invoicesByStatus[inv.status] || 0) + 1;
      });

      // Group by currency
      const invoicesByCurrency: {
        [currency: string]: { count: number; totalAmount: number };
      } = {};
      invoices.forEach((inv) => {
        if (!invoicesByCurrency[inv.currency]) {
          invoicesByCurrency[inv.currency] = { count: 0, totalAmount: 0 };
        }
        invoicesByCurrency[inv.currency].count += 1;
        invoicesByCurrency[inv.currency].totalAmount += inv.amount;
      });

      // Find discrepancies
      const discrepancies: Array<any> = [];
      for (const invoice of invoices) {
        if (invoice.validationFlags?.hasDiscrepancies) {
          discrepancies.push({
            invoiceId: invoice.id,
            invoiceNumber: invoice.invoiceNumber,
            issue: invoice.validationFlags.issues.join(', '),
            severity: 'medium',
          });
        }

        // Check for payment mismatches
        if (invoice.paymentId) {
          const payment = payments.find(
            (p) => p.id === invoice.paymentId?.toString()
          );
          if (payment && Math.abs(payment.amount - invoice.amount) > 0.01) {
            discrepancies.push({
              invoiceId: invoice.id,
              invoiceNumber: invoice.invoiceNumber,
              issue: `Payment amount mismatch: ${payment.amount} vs ${invoice.amount}`,
              severity: 'high',
            });
          }
        }
      }

      // Aging report
      const now = new Date();
      const agingReport = {
        current: 0,
        days30: 0,
        days60: 0,
        days90: 0,
        over90: 0,
      };

      invoices
        .filter((inv) => inv.status !== 'paid' && inv.status !== 'reconciled')
        .forEach((inv) => {
          const daysOverdue = Math.floor(
            (now.getTime() - inv.dueDate.getTime()) / (1000 * 60 * 60 * 24)
          );

          if (daysOverdue < 0) {
            agingReport.current += inv.amount;
          } else if (daysOverdue <= 30) {
            agingReport.days30 += inv.amount;
          } else if (daysOverdue <= 60) {
            agingReport.days60 += inv.amount;
          } else if (daysOverdue <= 90) {
            agingReport.days90 += inv.amount;
          } else {
            agingReport.over90 += inv.amount;
          }
        });

      const report: ReconciliationReport = {
        period: {
          startDate,
          endDate,
        },
        summary: {
          totalInvoices,
          totalPaid: paidInvoices.length,
          totalOutstanding: totalInvoices - paidInvoices.length,
          totalOverdue: overdueInvoices.length,
          totalAmount,
          paidAmount,
          outstandingAmount,
        },
        invoicesByStatus,
        invoicesByCurrency,
        discrepancies,
        agingReport,
      };

      logger.info('Reconciliation report generated', {
        period: `${startDate.toISOString()} to ${endDate.toISOString()}`,
        totalInvoices,
        discrepancies: discrepancies.length,
      });

      return report;
    } catch (error) {
      logger.error('Failed to generate reconciliation report:', error);
      throw error;
    }
  }

  async exportReportToPDF(report: ReconciliationReport): Promise<string> {
    try {
      const browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
      });

      const page = await browser.newPage();

      const html = this.generateReportHTML(report);
      await page.setContent(html);

      const outputDir = path.join(process.cwd(), 'reports');
      await fs.mkdir(outputDir, { recursive: true });

      const filename = `reconciliation_report_${Date.now()}.pdf`;
      const outputPath = path.join(outputDir, filename);

      await page.pdf({
        path: outputPath,
        format: 'A4',
        printBackground: true,
        margin: {
          top: '20mm',
          right: '15mm',
          bottom: '20mm',
          left: '15mm',
        },
      });

      await browser.close();

      logger.info('PDF report generated', { path: outputPath });

      return outputPath;
    } catch (error) {
      logger.error('Failed to export PDF report:', error);
      throw error;
    }
  }

  private generateReportHTML(report: ReconciliationReport): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Reconciliation Report</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            margin: 0;
            padding: 20px;
            color: #333;
          }
          h1 {
            color: #2c3e50;
            border-bottom: 3px solid #3498db;
            padding-bottom: 10px;
          }
          h2 {
            color: #34495e;
            margin-top: 30px;
          }
          .header {
            text-align: center;
            margin-bottom: 30px;
          }
          .period {
            text-align: center;
            color: #7f8c8d;
            margin-bottom: 20px;
          }
          .summary {
            background: #ecf0f1;
            padding: 20px;
            border-radius: 5px;
            margin-bottom: 30px;
          }
          .summary-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 15px;
          }
          .summary-item {
            background: white;
            padding: 15px;
            border-radius: 5px;
            text-align: center;
          }
          .summary-item .label {
            font-size: 12px;
            color: #7f8c8d;
            text-transform: uppercase;
          }
          .summary-item .value {
            font-size: 24px;
            font-weight: bold;
            color: #2c3e50;
            margin-top: 5px;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 30px;
          }
          th, td {
            padding: 12px;
            text-align: left;
            border-bottom: 1px solid #ddd;
          }
          th {
            background: #3498db;
            color: white;
            font-weight: bold;
          }
          tr:hover {
            background: #f5f5f5;
          }
          .discrepancy {
            background: #fff3cd;
            padding: 10px;
            margin: 5px 0;
            border-left: 4px solid #ffc107;
          }
          .severity-high {
            border-left-color: #dc3545;
          }
          .severity-medium {
            border-left-color: #ffc107;
          }
          .severity-low {
            border-left-color: #28a745;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Invoice Reconciliation Report</h1>
          <div class="period">
            Period: ${report.period.startDate.toLocaleDateString()} - ${report.period.endDate.toLocaleDateString()}
          </div>
        </div>

        <div class="summary">
          <h2>Summary</h2>
          <div class="summary-grid">
            <div class="summary-item">
              <div class="label">Total Invoices</div>
              <div class="value">${report.summary.totalInvoices}</div>
            </div>
            <div class="summary-item">
              <div class="label">Paid</div>
              <div class="value">${report.summary.totalPaid}</div>
            </div>
            <div class="summary-item">
              <div class="label">Outstanding</div>
              <div class="value">${report.summary.totalOutstanding}</div>
            </div>
            <div class="summary-item">
              <div class="label">Total Amount</div>
              <div class="value">$${report.summary.totalAmount.toFixed(2)}</div>
            </div>
            <div class="summary-item">
              <div class="label">Paid Amount</div>
              <div class="value">$${report.summary.paidAmount.toFixed(2)}</div>
            </div>
            <div class="summary-item">
              <div class="label">Outstanding Amount</div>
              <div class="value">$${report.summary.outstandingAmount.toFixed(2)}</div>
            </div>
          </div>
        </div>

        <h2>Invoices by Status</h2>
        <table>
          <thead>
            <tr>
              <th>Status</th>
              <th>Count</th>
            </tr>
          </thead>
          <tbody>
            ${Object.entries(report.invoicesByStatus)
              .map(
                ([status, count]) => `
              <tr>
                <td>${status}</td>
                <td>${count}</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>

        <h2>Aging Report</h2>
        <table>
          <thead>
            <tr>
              <th>Period</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Current (Not Due)</td>
              <td>$${report.agingReport.current.toFixed(2)}</td>
            </tr>
            <tr>
              <td>1-30 Days</td>
              <td>$${report.agingReport.days30.toFixed(2)}</td>
            </tr>
            <tr>
              <td>31-60 Days</td>
              <td>$${report.agingReport.days60.toFixed(2)}</td>
            </tr>
            <tr>
              <td>61-90 Days</td>
              <td>$${report.agingReport.days90.toFixed(2)}</td>
            </tr>
            <tr>
              <td>Over 90 Days</td>
              <td>$${report.agingReport.over90.toFixed(2)}</td>
            </tr>
          </tbody>
        </table>

        ${
          report.discrepancies.length > 0
            ? `
        <h2>Discrepancies (${report.discrepancies.length})</h2>
        ${report.discrepancies
          .map(
            (d) => `
          <div class="discrepancy severity-${d.severity}">
            <strong>Invoice ${d.invoiceNumber}</strong><br>
            ${d.issue}
          </div>
        `
          )
          .join('')}
        `
            : ''
        }

        <div style="margin-top: 50px; text-align: center; color: #7f8c8d; font-size: 12px;">
          Generated on ${new Date().toLocaleString()}
        </div>
      </body>
      </html>
    `;
  }

  async reconcileAllPaidInvoices(): Promise<void> {
    try {
      const paidPayments = await Payment.find({
        status: 'succeeded',
        'reconciliationData.reconciled': { $ne: true },
      });

      logger.info(`Reconciling ${paidPayments.length} paid invoices`);

      for (const payment of paidPayments) {
        try {
          await this.reconcilePayment(payment.id);
        } catch (error) {
          logger.error('Failed to reconcile payment', {
            paymentId: payment.id,
            error,
          });
        }
      }
    } catch (error) {
      logger.error('Bulk reconciliation failed:', error);
      throw error;
    }
  }
}

export default new ReconciliationService();
