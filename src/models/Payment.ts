import mongoose, { Schema, Document } from 'mongoose';

export interface IPayment extends Document {
  invoiceId: mongoose.Types.ObjectId;
  amount: number;
  currency: string;
  status: 'pending' | 'processing' | 'succeeded' | 'failed' | 'refunded' | 'cancelled';
  paymentMethod: 'stripe' | 'paypal' | 'bank_transfer' | 'check';
  paymentIntentId?: string;
  transactionId?: string;
  gatewayResponse?: any;
  failureReason?: string;
  retryCount: number;
  maxRetries: number;
  nextRetryAt?: Date;
  metadata?: {
    customerName?: string;
    customerEmail?: string;
    description?: string;
    receiptUrl?: string;
  };
  refundData?: {
    refundId: string;
    refundAmount: number;
    refundReason: string;
    refundedAt: Date;
  };
  reconciliationData?: {
    reconciled: boolean;
    reconciledAt?: Date;
    reconciledBy?: string;
    discrepancies?: string[];
  };
  createdAt: Date;
  updatedAt: Date;
  processedAt?: Date;
}

const PaymentSchema = new Schema<IPayment>(
  {
    invoiceId: {
      type: Schema.Types.ObjectId,
      ref: 'Invoice',
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      required: true,
      uppercase: true,
      default: 'USD',
    },
    status: {
      type: String,
      enum: ['pending', 'processing', 'succeeded', 'failed', 'refunded', 'cancelled'],
      default: 'pending',
      index: true,
    },
    paymentMethod: {
      type: String,
      enum: ['stripe', 'paypal', 'bank_transfer', 'check'],
      required: true,
    },
    paymentIntentId: {
      type: String,
      unique: true,
      sparse: true,
    },
    transactionId: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
    },
    gatewayResponse: Schema.Types.Mixed,
    failureReason: String,
    retryCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    maxRetries: {
      type: Number,
      default: 3,
      min: 0,
    },
    nextRetryAt: Date,
    metadata: {
      customerName: String,
      customerEmail: String,
      description: String,
      receiptUrl: String,
    },
    refundData: {
      refundId: String,
      refundAmount: Number,
      refundReason: String,
      refundedAt: Date,
    },
    reconciliationData: {
      reconciled: { type: Boolean, default: false },
      reconciledAt: Date,
      reconciledBy: String,
      discrepancies: [String],
    },
    processedAt: Date,
  },
  {
    timestamps: true,
  }
);

// Indexes
PaymentSchema.index({ createdAt: -1 });
PaymentSchema.index({ status: 1, nextRetryAt: 1 });
PaymentSchema.index({ invoiceId: 1, status: 1 });

// Pre-save middleware
PaymentSchema.pre('save', function(next) {
  if (this.isModified('status') && this.status === 'succeeded') {
    this.processedAt = new Date();
  }
  next();
});

export default mongoose.model<IPayment>('Payment', PaymentSchema);
