import Stripe from 'stripe';
import { logger } from '../utils/logger';
import Payment, { IPayment } from '../models/Payment';
import Invoice from '../models/Invoice';
import { AppError } from '../middleware/errorHandler';
import currencyConverter from '../utils/currencyConverter';

export class PaymentService {
  private stripe: Stripe;
  private maxRetries: number;
  private retryDelay: number;

  constructor() {
    const stripeKey = process.env.STRIPE_SECRET_KEY || '';
    this.stripe = new Stripe(stripeKey, {
      apiVersion: '2023-10-16',
    });
    this.maxRetries = parseInt(process.env.PAYMENT_RETRY_ATTEMPTS || '3');
    this.retryDelay = parseInt(process.env.PAYMENT_RETRY_DELAY_MS || '5000');
  }

  async createPaymentIntent(
    invoiceId: string,
    paymentMethod: 'stripe' | 'paypal' | 'bank_transfer' | 'check',
    metadata?: any
  ): Promise<IPayment> {
    try {
      const invoice = await Invoice.findById(invoiceId);
      if (!invoice) {
        throw new AppError('Invoice not found', 404);
      }

      if (invoice.status === 'paid' || invoice.status === 'reconciled') {
        throw new AppError('Invoice already paid', 400);
      }

      // Convert currency if needed
      const amountInCents = Math.round(invoice.amount * 100);

      let paymentIntentId: string | undefined;
      let transactionId: string | undefined;

      if (paymentMethod === 'stripe') {
        const paymentIntent = await this.stripe.paymentIntents.create({
          amount: amountInCents,
          currency: invoice.currency.toLowerCase(),
          metadata: {
            invoiceId: invoice.id,
            invoiceNumber: invoice.invoiceNumber,
            ...metadata,
          },
          description: `Payment for invoice ${invoice.invoiceNumber}`,
        });

        paymentIntentId = paymentIntent.id;
        transactionId = paymentIntent.id;
      } else {
        // For other payment methods, generate a transaction ID
        transactionId = `${paymentMethod}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      }

      const payment = await Payment.create({
        invoiceId: invoice._id,
        amount: invoice.amount,
        currency: invoice.currency,
        status: 'pending',
        paymentMethod,
        paymentIntentId,
        transactionId,
        maxRetries: this.maxRetries,
        metadata,
      });

      // Update invoice
      invoice.paymentId = payment._id;
      await invoice.save();

      logger.info('Payment intent created', {
        paymentId: payment.id,
        invoiceId: invoice.id,
        amount: invoice.amount,
      });

      return payment;
    } catch (error) {
      logger.error('Failed to create payment intent:', error);
      throw error;
    }
  }

  async processPayment(paymentId: string): Promise<IPayment> {
    try {
      const payment = await Payment.findById(paymentId);
      if (!payment) {
        throw new AppError('Payment not found', 404);
      }

      if (payment.status === 'succeeded') {
        throw new AppError('Payment already processed', 400);
      }

      payment.status = 'processing';
      await payment.save();

      try {
        if (payment.paymentMethod === 'stripe') {
          await this.processStripePayment(payment);
        } else if (payment.paymentMethod === 'paypal') {
          await this.processPayPalPayment(payment);
        } else {
          // For other methods, mark as succeeded (manual verification required)
          payment.status = 'succeeded';
          payment.processedAt = new Date();
        }

        await payment.save();

        // Update invoice status
        await Invoice.findByIdAndUpdate(payment.invoiceId, {
          status: 'paid',
        });

        logger.info('Payment processed successfully', {
          paymentId: payment.id,
          invoiceId: payment.invoiceId,
        });

        return payment;
      } catch (error: any) {
        payment.status = 'failed';
        payment.failureReason = error.message;
        payment.retryCount += 1;

        if (payment.retryCount < payment.maxRetries) {
          payment.nextRetryAt = new Date(Date.now() + this.retryDelay * payment.retryCount);
          logger.warn('Payment failed, will retry', {
            paymentId: payment.id,
            retryCount: payment.retryCount,
            nextRetryAt: payment.nextRetryAt,
          });
        } else {
          logger.error('Payment failed after max retries', {
            paymentId: payment.id,
            failureReason: payment.failureReason,
          });
        }

        await payment.save();
        throw error;
      }
    } catch (error) {
      logger.error('Payment processing error:', error);
      throw error;
    }
  }

  private async processStripePayment(payment: IPayment): Promise<void> {
    try {
      if (!payment.paymentIntentId) {
        throw new Error('Payment intent ID not found');
      }

      const paymentIntent = await this.stripe.paymentIntents.confirm(
        payment.paymentIntentId,
        {
          payment_method: 'pm_card_visa', // In production, use actual payment method
        }
      );

      if (paymentIntent.status === 'succeeded') {
        payment.status = 'succeeded';
        payment.gatewayResponse = paymentIntent;
        payment.processedAt = new Date();
      } else {
        throw new Error(`Payment intent status: ${paymentIntent.status}`);
      }
    } catch (error: any) {
      logger.error('Stripe payment failed:', error);
      throw new Error(`Stripe payment failed: ${error.message}`);
    }
  }

  private async processPayPalPayment(payment: IPayment): Promise<void> {
    // PayPal integration placeholder
    // In production, use PayPal SDK
    logger.info('Processing PayPal payment', { paymentId: payment.id });
    
    // Simulate payment processing
    payment.status = 'succeeded';
    payment.processedAt = new Date();
  }

  async refundPayment(paymentId: string, reason: string): Promise<IPayment> {
    try {
      const payment = await Payment.findById(paymentId);
      if (!payment) {
        throw new AppError('Payment not found', 404);
      }

      if (payment.status !== 'succeeded') {
        throw new AppError('Can only refund successful payments', 400);
      }

      if (payment.paymentMethod === 'stripe' && payment.paymentIntentId) {
        const refund = await this.stripe.refunds.create({
          payment_intent: payment.paymentIntentId,
        });

        payment.refundData = {
          refundId: refund.id,
          refundAmount: payment.amount,
          refundReason: reason,
          refundedAt: new Date(),
        };
      }

      payment.status = 'refunded';
      await payment.save();

      // Update invoice status
      await Invoice.findByIdAndUpdate(payment.invoiceId, {
        status: 'pending',
      });

      logger.info('Payment refunded', {
        paymentId: payment.id,
        amount: payment.amount,
      });

      return payment;
    } catch (error) {
      logger.error('Refund failed:', error);
      throw error;
    }
  }

  async handleWebhook(signature: string, payload: any): Promise<void> {
    try {
      const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || '';
      
      // Verify webhook signature
      const event = this.stripe.webhooks.constructEvent(
        payload,
        signature,
        webhookSecret
      );

      logger.info('Webhook received', { type: event.type });

      switch (event.type) {
        case 'payment_intent.succeeded':
          await this.handlePaymentSuccess(event.data.object);
          break;
        case 'payment_intent.payment_failed':
          await this.handlePaymentFailure(event.data.object);
          break;
        case 'charge.refunded':
          await this.handleRefund(event.data.object);
          break;
        default:
          logger.info('Unhandled webhook event type', { type: event.type });
      }
    } catch (error) {
      logger.error('Webhook handling failed:', error);
      throw error;
    }
  }

  private async handlePaymentSuccess(paymentIntent: any): Promise<void> {
    const payment = await Payment.findOne({ paymentIntentId: paymentIntent.id });
    if (payment) {
      payment.status = 'succeeded';
      payment.gatewayResponse = paymentIntent;
      payment.processedAt = new Date();
      await payment.save();

      await Invoice.findByIdAndUpdate(payment.invoiceId, {
        status: 'paid',
      });

      logger.info('Payment marked as succeeded via webhook', {
        paymentId: payment.id,
      });
    }
  }

  private async handlePaymentFailure(paymentIntent: any): Promise<void> {
    const payment = await Payment.findOne({ paymentIntentId: paymentIntent.id });
    if (payment) {
      payment.status = 'failed';
      payment.failureReason = paymentIntent.last_payment_error?.message || 'Unknown error';
      await payment.save();

      logger.error('Payment marked as failed via webhook', {
        paymentId: payment.id,
        reason: payment.failureReason,
      });
    }
  }

  private async handleRefund(charge: any): Promise<void> {
    const payment = await Payment.findOne({ transactionId: charge.id });
    if (payment) {
      payment.status = 'refunded';
      await payment.save();

      logger.info('Payment marked as refunded via webhook', {
        paymentId: payment.id,
      });
    }
  }

  async retryFailedPayments(): Promise<void> {
    try {
      const now = new Date();
      const failedPayments = await Payment.find({
        status: 'failed',
        retryCount: { $lt: this.maxRetries },
        nextRetryAt: { $lte: now },
      });

      logger.info(`Retrying ${failedPayments.length} failed payments`);

      for (const payment of failedPayments) {
        try {
          await this.processPayment(payment.id);
        } catch (error) {
          logger.error('Retry failed for payment', {
            paymentId: payment.id,
            error,
          });
        }
      }
    } catch (error) {
      logger.error('Failed to retry payments:', error);
    }
  }
}

export default new PaymentService();
