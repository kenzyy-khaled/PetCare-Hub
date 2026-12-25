import type { Request, Response } from 'express';
import type { AuthRequest } from '../auth/auth.middleware.js';
import { handleRouteError, parsePositiveInt } from '../../utils/http.js';
import {
  cancelOrder,
  createOrderFromCart,
  getMyOrders,
  getOrderById,
  getShopIncomingOrders,
  updateOrderStatus,
} from './orders.service.js';

export async function createOrderController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user;
    if (!user) return res.status(401).json({ message: 'Authentication required' });

    const order = await createOrderFromCart(user.userId, {
      customerName: req.body.customerName,
      phone: req.body.phone,
      address: req.body.address,
      city: req.body.city,
      paymentMethod: req.body.paymentMethod,
      notes: req.body.notes,
    });

    return res.status(201).json({
      message: 'Order placed successfully',
      order,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to place order', 'Create order error:');
  }
}

export async function getMyOrdersController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user;
    if (!user) return res.status(401).json({ message: 'Authentication required' });

    const orders = await getMyOrders(user.userId);
    return res.status(200).json({
      message: 'Orders retrieved successfully',
      count: orders.length,
      orders,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to retrieve orders', 'Get my orders error:');
  }
}

export async function getShopIncomingOrdersController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user;
    if (!user) return res.status(401).json({ message: 'Authentication required' });

    const result = await getShopIncomingOrders(user.userId, user.role);
    return res.status(200).json({
      message: 'Incoming shop orders retrieved successfully',
      count: result.orders.length,
      ...result,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to retrieve shop orders', 'Get shop orders error:');
  }
}

export async function getOrderByIdController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user;
    if (!user) return res.status(401).json({ message: 'Authentication required' });

    const orderId = parsePositiveInt(req.params.id, 'order ID');
    const order = await getOrderById(orderId, user.userId, user.role);

    return res.status(200).json({
      message: 'Order retrieved successfully',
      order,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to retrieve order', 'Get order error:');
  }
}

export async function cancelOrderController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user;
    if (!user) return res.status(401).json({ message: 'Authentication required' });

    const orderId = parsePositiveInt(req.params.id, 'order ID');
    const order = await cancelOrder(orderId, user.userId, user.role);

    return res.status(200).json({
      message: 'Order cancelled successfully',
      order,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to cancel order', 'Cancel order error:');
  }
}

export async function updateOrderStatusController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user;
    if (!user) return res.status(401).json({ message: 'Authentication required' });

    const orderId = parsePositiveInt(req.params.id, 'order ID');
    const order = await updateOrderStatus(
      orderId,
      user.userId,
      user.role,
      req.body.status
    );

    return res.status(200).json({
      message: 'Order status updated successfully',
      order,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to update order status', 'Update order status error:');
  }
}
