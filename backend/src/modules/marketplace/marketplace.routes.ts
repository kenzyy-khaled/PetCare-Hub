import { Router } from 'express';
import { authenticateToken, authorizeRoles } from '../auth/auth.middleware.js';
import {
  adjustStockController,
  createProductController,
  createShopController,
  deleteProductController,
  getMyShopController,
  getProductByIdController,
  getShopInventoryController,
  listProductsController,
  listShopsController,
  updateProductController,
} from './marketplace.controller.js';

const router = Router();

// Pet Shops
router.get('/shops', listShopsController);
router.get(
  '/shops/my',
  authenticateToken,
  authorizeRoles('PET_SHOP_OWNER', 'ADMINISTRATOR'),
  getMyShopController
);
router.post(
  '/shops',
  authenticateToken,
  authorizeRoles('PET_SHOP_OWNER', 'ADMINISTRATOR'),
  createShopController
);

// Shop inventory & best sellers
router.get(
  '/shop/products',
  authenticateToken,
  authorizeRoles('PET_SHOP_OWNER', 'ADMINISTRATOR'),
  getShopInventoryController
);

// Products
router.get('/products', listProductsController);
router.get('/products/:id', getProductByIdController);
router.post(
  '/products',
  authenticateToken,
  authorizeRoles('PET_SHOP_OWNER', 'ADMINISTRATOR'),
  createProductController
);
router.put(
  '/products/:id',
  authenticateToken,
  authorizeRoles('PET_SHOP_OWNER', 'ADMINISTRATOR'),
  updateProductController
);
router.patch(
  '/products/:id/stock',
  authenticateToken,
  authorizeRoles('PET_SHOP_OWNER', 'ADMINISTRATOR'),
  adjustStockController
);
router.delete(
  '/products/:id',
  authenticateToken,
  authorizeRoles('PET_SHOP_OWNER', 'ADMINISTRATOR'),
  deleteProductController
);

export default router;
