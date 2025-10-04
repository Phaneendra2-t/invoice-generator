import { Request, Response, NextFunction } from 'express';
import { z, ZodSchema } from 'zod';
import { AppError } from './errorHandler';

export const validate = (schema: ZodSchema) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
      });
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errorMessages = error.errors.map((err) => ({
          field: err.path.join('.'),
          message: err.message,
        }));

        return res.status(422).json({
          success: false,
          message: 'Validation failed',
          errors: errorMessages,
        });
      }
      next(error);
    }
  };
};

// Common validation schemas
export const invoiceUploadSchema = z.object({
  body: z.object({
    metadata: z.string().optional(),
  }),
});

export const invoiceUpdateSchema = z.object({
  body: z.object({
    status: z.enum(['pending', 'extracted', 'validated', 'approved', 'paid', 'reconciled', 'rejected']).optional(),
    amount: z.number().positive().optional(),
    currency: z.string().length(3).optional(),
    vendorName: z.string().min(1).optional(),
    dueDate: z.string().datetime().optional(),
  }),
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid invoice ID'),
  }),
});

export const paymentProcessSchema = z.object({
  body: z.object({
    invoiceId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid invoice ID'),
    paymentMethod: z.enum(['stripe', 'paypal', 'bank_transfer', 'check']),
    metadata: z.object({
      customerName: z.string().optional(),
      customerEmail: z.string().email().optional(),
    }).optional(),
  }),
});

export const idempotencyCheck = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const idempotencyKey = req.headers['x-idempotency-key'] as string;

  if (!idempotencyKey) {
    return next(new AppError('Idempotency key required for this operation', 400));
  }

  // In production, check Redis for existing request with this key
  // For now, just pass through
  next();
};
