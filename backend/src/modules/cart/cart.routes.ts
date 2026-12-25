import { Router } from 'express';
import { authenticateToken, authorizeRoles } from '../auth/auth.middleware.js';
import {
  addCartItemController,
  clearCartController,
  getCartController,
  removeCartItemController,
  updateCartItemController,
} from './cart.controller.js';

const router = Router();

router.get('/', authenticateToken, authorizeRoles('PET_OWNER'), getCartController);
router.post('/items', authenticateToken, authorizeRoles('PET_OWNER'), addCartItemController);
router.patch('/items/:itemId', authenticateToken, authorizeRoles('PET_OWNER'), updateCartItemController);
router.delete('/items/:itemId', authenticateToken, authorizeRoles('PET_OWNER'), removeCartItemController);
router.delete('/', authenticateToken, authorizeRoles('PET_OWNER'), clearCartController);

export default router;
