import { Router } from 'express';
import { authenticateToken, authorizeRoles } from '../auth/auth.middleware.js';
import {
  cancelOrderController,
  createOrderController,
  getMyOrdersController,
  getOrderByIdController,
  getShopIncomingOrdersController,
  updateOrderStatusController,
} from './orders.controller.js';

const router = Router();

router.post('/', authenticateToken, authorizeRoles('PET_OWNER'), createOrderController);
router.get('/my', authenticateToken, authorizeRoles('PET_OWNER'), getMyOrdersController);
router.get(
  '/shop/incoming',
  authenticateToken,
  authorizeRoles('PET_SHOP_OWNER', 'ADMINISTRATOR'),
  getShopIncomingOrdersController
);
router.get(
  '/:id',
  authenticateToken,
  authorizeRoles('PET_OWNER', 'PET_SHOP_OWNER', 'ADMINISTRATOR'),
  getOrderByIdController
);
router.patch(
  '/:id/cancel',
  authenticateToken,
  authorizeRoles('PET_OWNER', 'ADMINISTRATOR'),
  cancelOrderController
);
router.patch(
  '/:id/status',
  authenticateToken,
  authorizeRoles('PET_SHOP_OWNER', 'ADMINISTRATOR'),
  updateOrderStatusController
);

export default router;
