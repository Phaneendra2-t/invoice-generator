import { consumeQueue, QUEUES } from '../config/messageQueue';
import { logger } from '../utils/logger';
import axios from 'axios';

export const startNotificationWorker = async (): Promise<void> => {
  logger.info('Starting notification worker...');

  await consumeQueue(QUEUES.NOTIFICATIONS, async (message) => {
    try {
      const eventType = message.type || 'unknown';
      
      logger.info('Processing notification', { eventType, data: message });

      // Send Slack notification if configured
      if (process.env.SLACK_WEBHOOK_URL) {
        await sendSlackNotification(eventType, message);
      }

      // Send email notification if configured
      if (process.env.EMAIL_SERVICE) {
        await sendEmailNotification(eventType, message);
      }

      logger.info('Notification sent', { eventType });
    } catch (error) {
      logger.error('Notification worker error:', error);
      // Don't throw - notifications are non-critical
    }
  });
};

const sendSlackNotification = async (eventType: string, data: any): Promise<void> => {
  try {
    const webhookUrl = process.env.SLACK_WEBHOOK_URL;
    if (!webhookUrl) return;

    const message = formatSlackMessage(eventType, data);

    await axios.post(webhookUrl, {
      text: message,
      username: 'Invoice Automation Bot',
      icon_emoji: ':moneybag:',
    });

    logger.info('Slack notification sent', { eventType });
  } catch (error) {
    logger.error('Failed to send Slack notification:', error);
  }
};

const sendEmailNotification = async (eventType: string, data: any): Promise<void> => {
  // Email notification implementation
  // In production, use services like SendGrid, AWS SES, or Nodemailer
  logger.info('Email notification would be sent', { eventType, data });
};

const formatSlackMessage = (eventType: string, data: any): string => {
  switch (eventType) {
    case 'invoice.uploaded':
      return `📄 New invoice uploaded: ${data.id}`;
    case 'invoice.extracted':
      return `✅ Invoice extracted: ${data.id} - Amount: ${data.extractedData?.amount}`;
    case 'invoice.approved':
      return `👍 Invoice approved: ${data.id} - Amount: ${data.amount} ${data.currency}`;
    case 'payment.succeeded':
      return `💰 Payment succeeded: ${data.id} - Amount: ${data.amount} ${data.currency}`;
    case 'payment.failed':
      return `❌ Payment failed: ${data.invoiceId} - Error: ${data.error}`;
    case 'reconciliation.completed':
      return `🔄 Reconciliation completed: Payment ${data.paymentId}`;
    default:
      return `📢 Event: ${eventType}`;
  }
};
