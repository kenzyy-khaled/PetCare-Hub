import type { Request, Response } from 'express';
import type { AuthRequest } from '../auth/auth.middleware.js';
import { handleRouteError, parsePositiveInt } from '../../utils/http.js';
import {
  adjustProductStock,
  createPetShop,
  createProduct,
  deleteProduct,
  getOrCreateOwnerShop,
  getProductById,
  getShopInventory,
  listPetShops,
  listProducts,
  updateProduct,
} from './marketplace.service.js';

export async function listShopsController(_req: Request, res: Response) {
  try {
    const shops = await listPetShops();
    return res.status(200).json({
      message: 'Pet shops retrieved successfully',
      count: shops.length,
      shops,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to retrieve pet shops', 'List shops error:');
  }
}

export async function createShopController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user;
    if (!user) return res.status(401).json({ message: 'Authentication required' });

    const shop = await createPetShop(user.userId, req.body);
    return res.status(201).json({
      message: 'Pet shop created successfully',
      shop,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to create pet shop', 'Create shop error:');
  }
}

export async function getMyShopController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user;
    if (!user) return res.status(401).json({ message: 'Authentication required' });

    const shop = await getOrCreateOwnerShop(user.userId);
    return res.status(200).json({
      message: 'Pet shop retrieved successfully',
      shop,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to retrieve pet shop', 'Get my shop error:');
  }
}

export async function listProductsController(req: Request, res: Response) {
  try {
    const category = typeof req.query.category === 'string' ? req.query.category : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const sort = typeof req.query.sort === 'string' ? req.query.sort : undefined;
    const shopId =
      req.query.shopId !== undefined
        ? parsePositiveInt(req.query.shopId, 'shop ID')
        : undefined;

    const products = await listProducts({ category, search, shopId, sort });
    return res.status(200).json({
      message: 'Products retrieved successfully',
      count: products.length,
      products,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to retrieve products', 'List products error:');
  }
}

export async function getProductByIdController(req: Request, res: Response) {
  try {
    const id = parsePositiveInt(req.params.id, 'product ID');
    const product = await getProductById(id);

    return res.status(200).json({
      message: 'Product retrieved successfully',
      product,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to retrieve product', 'Get product error:');
  }
}

export async function getShopInventoryController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user;
    if (!user) return res.status(401).json({ message: 'Authentication required' });

    const inventory = await getShopInventory(user.userId, user.role);
    return res.status(200).json({
      message: 'Shop inventory retrieved successfully',
      count: inventory.products.length,
      ...inventory,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to retrieve shop inventory', 'Get shop inventory error:');
  }
}

export async function createProductController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user;
    if (!user) return res.status(401).json({ message: 'Authentication required' });

    const shopId =
      req.body.shopId !== undefined
        ? parsePositiveInt(req.body.shopId, 'shop ID')
        : undefined;

    const product = await createProduct(user.userId, user.role, {
      ...req.body,
      shopId,
    });

    return res.status(201).json({
      message: 'Product created successfully',
      product,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to create product', 'Create product error:');
  }
}

export async function updateProductController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user;
    if (!user) return res.status(401).json({ message: 'Authentication required' });

    const id = parsePositiveInt(req.params.id, 'product ID');
    const product = await updateProduct(id, user.userId, user.role, req.body);

    return res.status(200).json({
      message: 'Product updated successfully',
      product,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to update product', 'Update product error:');
  }
}

export async function adjustStockController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user;
    if (!user) return res.status(401).json({ message: 'Authentication required' });

    const id = parsePositiveInt(req.params.id, 'product ID');
    const product = await adjustProductStock(id, user.userId, user.role, {
      delta: req.body.delta,
      stock: req.body.stock,
    });

    return res.status(200).json({
      message: 'Product stock updated successfully',
      product,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to adjust stock', 'Adjust stock error:');
  }
}

export async function deleteProductController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user;
    if (!user) return res.status(401).json({ message: 'Authentication required' });

    const id = parsePositiveInt(req.params.id, 'product ID');
    const product = await deleteProduct(id, user.userId, user.role);

    return res.status(200).json({
      message: 'Product deleted successfully',
      product,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to delete product', 'Delete product error:');
  }
}
