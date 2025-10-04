import { consumeQueue, QUEUES, publishEvent, ROUTING_KEYS } from '../config/messageQueue';
import paymentService from '../services/paymentService';
import { logger } from '../utils/logger';

export const startPaymentWorker = async (): Promise<void> => {
  logger.info('Starting payment worker...');

  await consumeQueue(QUEUES.PAYMENT_PROCESSING, async (message) => {
    const { id, amount, currency } = message;

    try {
      logger.info('Processing payment for invoice', { invoiceId: id });

      // Create payment intent
      const payment = await paymentService.createPaymentIntent(
        id,
        'stripe', // Default payment method
        {
          description: `Payment for invoice ${id}`,
          amount,
          currency,
        }
      );

      // Process payment automatically
      await paymentService.processPayment(payment.id);

      // Publish success event
      await publishEvent(ROUTING_KEYS.PAYMENT_SUCCEEDED, {
        id: payment.id,
        invoiceId: id,
        amount,
        currency,
      });

      logger.info('Payment processed successfully', {
        paymentId: payment.id,
        invoiceId: id,
      });
    } catch (error) {
      logger.error('Payment worker error:', error);

      // Publish failure event
      await publishEvent(ROUTING_KEYS.PAYMENT_FAILED, {
        invoiceId: id,
        error: (error as Error).message,
      });

      throw error;
    }
  });
};
