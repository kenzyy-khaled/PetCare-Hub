import type { Request, Response } from 'express';
import type { AuthRequest } from '../auth/auth.middleware.js';
import { handleRouteError, parsePositiveInt } from '../../utils/http.js';
import {
  addCartItem,
  clearUserCart,
  getUserCart,
  removeCartItem,
  updateCartItemQuantity,
} from './cart.service.js';

export async function getCartController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user;
    if (!user) return res.status(401).json({ message: 'Authentication required' });

    const cart = await getUserCart(user.userId);
    return res.status(200).json({
      message: 'Cart retrieved successfully',
      cart,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to retrieve cart', 'Get cart error:');
  }
}

export async function addCartItemController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user;
    if (!user) return res.status(401).json({ message: 'Authentication required' });

    const cart = await addCartItem(
      user.userId,
      req.body.productId,
      req.body.quantity ?? 1
    );

    return res.status(201).json({
      message: 'Item added to cart',
      cart,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to add item to cart', 'Add cart item error:');
  }
}

export async function updateCartItemController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user;
    if (!user) return res.status(401).json({ message: 'Authentication required' });

    const itemId = parsePositiveInt(req.params.itemId, 'cart item ID');
    const cart = await updateCartItemQuantity(user.userId, itemId, req.body.quantity);

    return res.status(200).json({
      message: 'Cart updated successfully',
      cart,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to update cart item', 'Update cart item error:');
  }
}

export async function removeCartItemController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user;
    if (!user) return res.status(401).json({ message: 'Authentication required' });

    const itemId = parsePositiveInt(req.params.itemId, 'cart item ID');
    const cart = await removeCartItem(user.userId, itemId);

    return res.status(200).json({
      message: 'Item removed from cart',
      cart,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to remove cart item', 'Remove cart item error:');
  }
}

export async function clearCartController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user;
    if (!user) return res.status(401).json({ message: 'Authentication required' });

    const cart = await clearUserCart(user.userId);
    return res.status(200).json({
      message: 'Cart cleared successfully',
      cart,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to clear cart', 'Clear cart error:');
  }
}
