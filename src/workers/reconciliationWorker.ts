import { consumeQueue, QUEUES, publishEvent, ROUTING_KEYS } from '../config/messageQueue';
import reconciliationService from '../services/reconciliationService';
import { logger } from '../utils/logger';

export const startReconciliationWorker = async (): Promise<void> => {
  logger.info('Starting reconciliation worker...');

  await consumeQueue(QUEUES.RECONCILIATION, async (message) => {
    const { id, invoiceId, amount, currency } = message;

    try {
      logger.info('Reconciling payment', { paymentId: id, invoiceId });

      await reconciliationService.reconcilePayment(id);

      // Publish completion event
      await publishEvent(ROUTING_KEYS.RECONCILIATION_COMPLETED, {
        paymentId: id,
        invoiceId,
        amount,
        currency,
      });

      logger.info('Reconciliation completed', {
        paymentId: id,
        invoiceId,
      });
    } catch (error) {
      logger.error('Reconciliation worker error:', error);
      throw error;
    }
  });
};
