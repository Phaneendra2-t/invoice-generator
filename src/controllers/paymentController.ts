import { Request, Response } from 'express';
import paymentService from '../services/paymentService';
import Payment from '../models/Payment';
import { logger } from '../utils/logger';
import { AppError } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';
import { publishEvent, ROUTING_KEYS } from '../config/messageQueue';

export class PaymentController {
  async createPayment(req: AuthRequest, res: Response) {
    try {
      const { invoiceId, paymentMethod, metadata } = req.body;

      const payment = await paymentService.createPaymentIntent(
        invoiceId,
        paymentMethod,
        metadata
      );

      logger.info('Payment created', {
        paymentId: payment.id,
        invoiceId,
        createdBy: req.user?.email,
      });

      res.status(201).json({
        success: true,
        message: 'Payment intent created successfully',
        data: payment,
      });
    } catch (error) {
      logger.error('Failed to create payment:', error);
      throw error;
    }
  }

  async processPayment(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;

      const payment = await paymentService.processPayment(id);

      // Publish event
      await publishEvent(ROUTING_KEYS.PAYMENT_SUCCEEDED, {
        id: payment.id,
        invoiceId: payment.invoiceId,
        amount: payment.amount,
        currency: payment.currency,
      });

      logger.info('Payment processed', {
        paymentId: payment.id,
        processedBy: req.user?.email,
      });

      res.json({
        success: true,
        message: 'Payment processed successfully',
        data: payment,
      });
    } catch (error) {
      logger.error('Payment processing failed:', error);
      
      // Publish failure event
      await publishEvent(ROUTING_KEYS.PAYMENT_FAILED, {
        id: req.params.id,
        error: (error as Error).message,
      });

      throw error;
    }
  }

  async getPayment(req: Request, res: Response) {
    try {
      const { id } = req.params;

      const payment = await Payment.findById(id).populate('invoiceId');
      if (!payment) {
        throw new AppError('Payment not found', 404);
      }

      res.json({
        success: true,
        data: payment,
      });
    } catch (error) {
      logger.error('Failed to get payment:', error);
      throw error;
    }
  }

  async listPayments(req: Request, res: Response) {
    try {
      const {
        page = 1,
        limit = 20,
        status,
        paymentMethod,
        startDate,
        endDate,
      } = req.query;

      const query: any = {};

      if (status) query.status = status;
      if (paymentMethod) query.paymentMethod = paymentMethod;

      if (startDate || endDate) {
        query.createdAt = {};
        if (startDate) query.createdAt.$gte = new Date(startDate as string);
        if (endDate) query.createdAt.$lte = new Date(endDate as string);
      }

      const skip = (Number(page) - 1) * Number(limit);

      const [payments, total] = await Promise.all([
        Payment.find(query)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(Number(limit))
          .populate('invoiceId'),
        Payment.countDocuments(query),
      ]);

      res.json({
        success: true,
        data: {
          payments,
          pagination: {
            page: Number(page),
            limit: Number(limit),
            total,
            pages: Math.ceil(total / Number(limit)),
          },
        },
      });
    } catch (error) {
      logger.error('Failed to list payments:', error);
      throw error;
    }
  }

  async refundPayment(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const { reason } = req.body;

      const payment = await paymentService.refundPayment(id, reason);

      logger.info('Payment refunded', {
        paymentId: payment.id,
        refundedBy: req.user?.email,
        reason,
      });

      res.json({
        success: true,
        message: 'Payment refunded successfully',
        data: payment,
      });
    } catch (error) {
      logger.error('Refund failed:', error);
      throw error;
    }
  }

  async handleWebhook(req: Request, res: Response) {
    try {
      const signature = req.headers['stripe-signature'] as string;
      const payload = req.body;

      await paymentService.handleWebhook(signature, payload);

      res.json({
        success: true,
        message: 'Webhook processed',
      });
    } catch (error) {
      logger.error('Webhook handling failed:', error);
      res.status(400).json({
        success: false,
        message: 'Webhook processing failed',
      });
    }
  }

  async retryFailedPayments(req: AuthRequest, res: Response) {
    try {
      await paymentService.retryFailedPayments();

      res.json({
        success: true,
        message: 'Failed payments retry initiated',
      });
    } catch (error) {
      logger.error('Failed to retry payments:', error);
      throw error;
    }
  }

  async getPaymentStats(req: Request, res: Response) {
    try {
      const stats = await Payment.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            totalAmount: { $sum: '$amount' },
          },
        },
      ]);

      const methodStats = await Payment.aggregate([
        {
          $group: {
            _id: '$paymentMethod',
            count: { $sum: 1 },
            totalAmount: { $sum: '$amount' },
          },
        },
      ]);

      res.json({
        success: true,
        data: {
          byStatus: stats,
          byMethod: methodStats,
        },
      });
    } catch (error) {
      logger.error('Failed to get payment stats:', error);
      throw error;
    }
  }
}

export default new PaymentController();
