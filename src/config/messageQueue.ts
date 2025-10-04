import amqp, { Channel, Connection } from 'amqplib';
import { logger } from '../utils/logger';

let connection: Connection;
let channel: Channel;

export const EXCHANGES = {
  INVOICE_EVENTS: 'invoice_events',
};

export const QUEUES = {
  OCR_PROCESSING: 'ocr_processing',
  PAYMENT_PROCESSING: 'payment_processing',
  RECONCILIATION: 'reconciliation',
  NOTIFICATIONS: 'notifications',
};

export const ROUTING_KEYS = {
  INVOICE_UPLOADED: 'invoice.uploaded',
  INVOICE_EXTRACTED: 'invoice.extracted',
  INVOICE_VALIDATED: 'invoice.validated',
  INVOICE_APPROVED: 'invoice.approved',
  PAYMENT_INITIATED: 'payment.initiated',
  PAYMENT_SUCCEEDED: 'payment.succeeded',
  PAYMENT_FAILED: 'payment.failed',
  RECONCILIATION_COMPLETED: 'reconciliation.completed',
};

export const initializeMessageQueue = async (): Promise<void> => {
  try {
    const rabbitmqUrl = process.env.RABBITMQ_URL || 'amqp://localhost:5672';
    
    connection = await amqp.connect(rabbitmqUrl);
    channel = await connection.createChannel();

    // Create exchange
    await channel.assertExchange(EXCHANGES.INVOICE_EVENTS, 'topic', {
      durable: true,
    });

    // Create queues
    for (const queueName of Object.values(QUEUES)) {
      await channel.assertQueue(queueName, {
        durable: true,
        arguments: {
          'x-message-ttl': 86400000, // 24 hours
          'x-dead-letter-exchange': `${EXCHANGES.INVOICE_EVENTS}.dlx`,
        },
      });
    }

    // Bind queues to exchange with routing keys
    await channel.bindQueue(QUEUES.OCR_PROCESSING, EXCHANGES.INVOICE_EVENTS, ROUTING_KEYS.INVOICE_UPLOADED);
    await channel.bindQueue(QUEUES.PAYMENT_PROCESSING, EXCHANGES.INVOICE_EVENTS, ROUTING_KEYS.INVOICE_APPROVED);
    await channel.bindQueue(QUEUES.RECONCILIATION, EXCHANGES.INVOICE_EVENTS, ROUTING_KEYS.PAYMENT_SUCCEEDED);
    await channel.bindQueue(QUEUES.NOTIFICATIONS, EXCHANGES.INVOICE_EVENTS, '*');

    // Set prefetch count for fair dispatch
    await channel.prefetch(1);

    logger.info('Message queue initialized successfully');

    connection.on('error', (error) => {
      logger.error('RabbitMQ connection error:', error);
    });

    connection.on('close', () => {
      logger.warn('RabbitMQ connection closed');
    });

  } catch (error) {
    logger.error('Failed to initialize message queue:', error);
    throw error;
  }
};

export const publishEvent = async (routingKey: string, message: any): Promise<void> => {
  try {
    const messageBuffer = Buffer.from(JSON.stringify(message));
    
    channel.publish(
      EXCHANGES.INVOICE_EVENTS,
      routingKey,
      messageBuffer,
      {
        persistent: true,
        contentType: 'application/json',
        timestamp: Date.now(),
      }
    );

    logger.info(`Event published: ${routingKey}`, { messageId: message.id });
  } catch (error) {
    logger.error('Failed to publish event:', error);
    throw error;
  }
};

export const consumeQueue = async (
  queueName: string,
  handler: (message: any) => Promise<void>
): Promise<void> => {
  try {
    await channel.consume(queueName, async (msg) => {
      if (!msg) return;

      try {
        const content = JSON.parse(msg.content.toString());
        await handler(content);
        channel.ack(msg);
      } catch (error) {
        logger.error(`Error processing message from ${queueName}:`, error);
        // Reject and requeue with delay
        channel.nack(msg, false, false);
      }
    });

    logger.info(`Started consuming queue: ${queueName}`);
  } catch (error) {
    logger.error(`Failed to consume queue ${queueName}:`, error);
    throw error;
  }
};

export const getChannel = (): Channel => {
  if (!channel) {
    throw new Error('Message queue channel not initialized');
  }
  return channel;
};

export const closeMessageQueue = async (): Promise<void> => {
  try {
    if (channel) await channel.close();
    if (connection) await connection.close();
    logger.info('Message queue connection closed');
  } catch (error) {
    logger.error('Error closing message queue:', error);
  }
};
