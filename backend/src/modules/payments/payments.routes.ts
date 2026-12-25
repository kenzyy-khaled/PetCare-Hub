import { Router } from 'express';
import { authenticateToken, authorizeRoles } from '../auth/auth.middleware.js';
import {
  getMyPaymentsController,
  processMockPaymentController,
  refundPaymentController,
} from './payments.controller.js';

const router = Router();

router.post(
  '/mock',
  authenticateToken,
  authorizeRoles('PET_OWNER'),
  processMockPaymentController
);
router.get(
  '/my',
  authenticateToken,
  authorizeRoles('PET_OWNER'),
  getMyPaymentsController
);
router.post(
  '/:id/refund',
  authenticateToken,
  authorizeRoles('ADMINISTRATOR'),
  refundPaymentController
);

export default router;
