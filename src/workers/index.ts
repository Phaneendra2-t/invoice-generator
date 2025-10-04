import { startOCRWorker } from './ocrWorker';
import { startPaymentWorker } from './paymentWorker';
import { startReconciliationWorker } from './reconciliationWorker';
import { startNotificationWorker } from './notificationWorker';
import { logger } from '../utils/logger';

export const startAllWorkers = async (): Promise<void> => {
  try {
    await Promise.all([
      startOCRWorker(),
      startPaymentWorker(),
      startReconciliationWorker(),
      startNotificationWorker(),
    ]);

    logger.info('All workers started successfully');
  } catch (error) {
    logger.error('Failed to start workers:', error);
    throw error;
  }
};
