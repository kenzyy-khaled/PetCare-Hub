import type { Request, Response } from 'express';
import type { AuthRequest } from '../auth/auth.middleware.js';
import { handleRouteError, parsePositiveInt } from '../../utils/http.js';
import {
  getMyPayments,
  processMockPayment,
  refundMockPayment,
} from './payments.service.js';

export async function processMockPaymentController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user;
    if (!user) return res.status(401).json({ message: 'Authentication required' });

    const orderId = parsePositiveInt(req.body.orderId, 'order ID');
    const result = await processMockPayment(user.userId, {
      orderId,
      method: req.body.method,
      cardLast4: req.body.cardLast4,
      simulateOutcome: req.body.simulateOutcome,
    });

    return res.status(result.succeeded ? 201 : 200).json({
      message: result.succeeded
        ? 'Mock payment processed successfully'
        : 'Mock payment was declined',
      payment: result.payment,
      order: result.order,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to process mock payment', 'Mock payment error:');
  }
}

export async function getMyPaymentsController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user;
    if (!user) return res.status(401).json({ message: 'Authentication required' });

    const payments = await getMyPayments(user.userId);
    return res.status(200).json({
      message: 'Payments retrieved successfully',
      count: payments.length,
      payments,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to retrieve payments', 'Get my payments error:');
  }
}

export async function refundPaymentController(req: Request, res: Response) {
  try {
    const paymentId = parsePositiveInt(req.params.id, 'payment ID');
    const result = await refundMockPayment(paymentId);

    return res.status(200).json({
      message: 'Mock payment refunded successfully',
      payment: result.payment,
      order: result.order,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to refund payment', 'Refund payment error:');
  }
}
