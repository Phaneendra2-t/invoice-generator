import mongoose, { Schema, Document } from 'mongoose';

export interface ILineItem {
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
  taxRate?: number;
}

export interface IInvoice extends Document {
  invoiceNumber: string;
  vendorName: string;
  vendorEmail?: string;
  vendorAddress?: string;
  vendorTaxId?: string;
  customerName?: string;
  customerEmail?: string;
  amount: number;
  currency: string;
  subtotal?: number;
  taxAmount?: number;
  discountAmount?: number;
  issueDate: Date;
  dueDate: Date;
  paymentTerms?: string;
  status: 'pending' | 'extracted' | 'validated' | 'approved' | 'paid' | 'reconciled' | 'rejected' | 'overdue';
  lineItems: ILineItem[];
  ocrData?: {
    rawText: string;
    confidence: number;
    processingTime: number;
    language: string;
  };
  validationFlags?: {
    hasDiscrepancies: boolean;
    issues: string[];
    validatedAt?: Date;
    validatedBy?: string;
  };
  approvalData?: {
    approvedBy?: string;
    approvedAt?: Date;
    autoApproved: boolean;
    approvalNotes?: string;
  };
  paymentId?: mongoose.Types.ObjectId;
  fileUrl: string;
  fileMetadata?: {
    originalName: string;
    mimeType: string;
    size: number;
    uploadedAt: Date;
  };
  metadata?: {
    purchaseOrderNumber?: string;
    projectCode?: string;
    department?: string;
    notes?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const LineItemSchema = new Schema<ILineItem>({
  description: { type: String, required: true },
  quantity: { type: Number, required: true, min: 0 },
  unitPrice: { type: Number, required: true, min: 0 },
  total: { type: Number, required: true, min: 0 },
  taxRate: { type: Number, min: 0, max: 100 },
});

const InvoiceSchema = new Schema<IInvoice>(
  {
    invoiceNumber: { 
      type: String, 
      required: true, 
      unique: true,
      index: true,
    },
    vendorName: { 
      type: String, 
      required: true,
      index: true,
    },
    vendorEmail: { 
      type: String,
      lowercase: true,
      trim: true,
    },
    vendorAddress: String,
    vendorTaxId: String,
    customerName: String,
    customerEmail: {
      type: String,
      lowercase: true,
      trim: true,
    },
    amount: { 
      type: Number, 
      required: true,
      min: 0,
      index: true,
    },
    currency: { 
      type: String, 
      required: true,
      uppercase: true,
      default: 'USD',
      enum: ['USD', 'EUR', 'GBP', 'JPY', 'AUD', 'CAD', 'CHF', 'CNY', 'INR'],
    },
    subtotal: { type: Number, min: 0 },
    taxAmount: { type: Number, min: 0 },
    discountAmount: { type: Number, min: 0 },
    issueDate: { 
      type: Date, 
      required: true,
      index: true,
    },
    dueDate: { 
      type: Date, 
      required: true,
      index: true,
    },
    paymentTerms: String,
    status: {
      type: String,
      enum: ['pending', 'extracted', 'validated', 'approved', 'paid', 'reconciled', 'rejected', 'overdue'],
      default: 'pending',
      index: true,
    },
    lineItems: [LineItemSchema],
    ocrData: {
      rawText: String,
      confidence: { type: Number, min: 0, max: 1 },
      processingTime: Number,
      language: { type: String, default: 'eng' },
    },
    validationFlags: {
      hasDiscrepancies: { type: Boolean, default: false },
      issues: [String],
      validatedAt: Date,
      validatedBy: String,
    },
    approvalData: {
      approvedBy: String,
      approvedAt: Date,
      autoApproved: { type: Boolean, default: false },
      approvalNotes: String,
    },
    paymentId: {
      type: Schema.Types.ObjectId,
      ref: 'Payment',
    },
    fileUrl: { 
      type: String, 
      required: true,
    },
    fileMetadata: {
      originalName: String,
      mimeType: String,
      size: Number,
      uploadedAt: Date,
    },
    metadata: {
      purchaseOrderNumber: String,
      projectCode: String,
      department: String,
      notes: String,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes for performance
InvoiceSchema.index({ createdAt: -1 });
InvoiceSchema.index({ status: 1, dueDate: 1 });
InvoiceSchema.index({ vendorName: 1, status: 1 });

// Virtual for days until due
InvoiceSchema.virtual('daysUntilDue').get(function() {
  const now = new Date();
  const due = new Date(this.dueDate);
  const diffTime = due.getTime() - now.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
});

// Pre-save middleware to update overdue status
InvoiceSchema.pre('save', function(next) {
  if (this.status !== 'paid' && this.status !== 'reconciled') {
    const now = new Date();
    if (this.dueDate < now) {
      this.status = 'overdue';
    }
  }
  next();
});

export default mongoose.model<IInvoice>('Invoice', InvoiceSchema);
