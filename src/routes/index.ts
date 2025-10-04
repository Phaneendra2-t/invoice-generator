import { Router } from 'express';
import invoiceRoutes from './invoiceRoutes';
import paymentRoutes from './paymentRoutes';
import reconciliationRoutes from './reconciliationRoutes';
import authRoutes from './authRoutes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/invoices', invoiceRoutes);
router.use('/payments', paymentRoutes);
router.use('/reconciliation', reconciliationRoutes);

export default router;
