import crypto from 'node:crypto';
import { and } from '@prisma/orm-postgres/orm-client';
import { db } from '../../prisma/db.js';
import { AppError, toMoneyNumber } from '../../utils/http.js';
import { createNotification } from '../notifications/notifications.service.js';
import { formatOrder, restoreOrderStock, type PaymentMethodValue } from '../orders/orders.service.js';

const VALID_METHODS: PaymentMethodValue[] = [
  'CASH_ON_DELIVERY',
  'PAY_AT_PICKUP',
  'MOCK_CARD',
  'MOCK_WALLET',
];

function formatPayment<T extends { amount: string }>(payment: T) {
  return {
    ...payment,
    amount: toMoneyNumber(payment.amount),
  };
}

export interface ProcessMockPaymentInput {
  orderId: number;
  method: PaymentMethodValue;
  cardLast4?: string;
  simulateOutcome?: 'SUCCESS' | 'FAIL';
}

export async function processMockPayment(
  userId: number,
  input: ProcessMockPaymentInput
) {
  if (!VALID_METHODS.includes(input.method)) {
    throw new AppError(400, 'Invalid payment method');
  }

  let cardLast4: string | null = null;
  if (input.cardLast4 !== undefined && input.cardLast4 !== '') {
    const digits = String(input.cardLast4).replace(/\D/g, '').slice(-4);
    if (digits.length !== 4) {
      throw new AppError(400, 'cardLast4 must contain 4 digits');
    }
    cardLast4 = digits;
  }

  const shouldFail =
    input.simulateOutcome === 'FAIL' || cardLast4 === '0000';

  const result = await db.transaction(async (tx) => {
    const order = await tx.orm.public.Order
      .where((o) => o.id.eq(input.orderId))
      .forUpdate()
      .first();

    if (!order || order.customerId !== userId) {
      throw new AppError(404, 'Order not found');
    }

    if (order.status === 'CANCELLED') {
      throw new AppError(409, 'Cannot pay for a cancelled order');
    }

    if (order.status !== 'PENDING') {
      throw new AppError(409, `Order is already ${order.status.toLowerCase()} and cannot be paid again`);
    }

    const existingPaid = await tx.orm.public.Payment
      .where((p) => and(p.orderId.eq(order.id), p.status.eq('SUCCEEDED')))
      .first();

    if (existingPaid) {
      throw new AppError(409, 'This order has already been paid');
    }

    const transactionRef = `MOCK-PAY-${Date.now()}-${crypto
      .randomBytes(3)
      .toString('hex')
      .toUpperCase()}`;

    if (shouldFail) {
      const failedPayment = await tx.orm.public.Payment.create({
        orderId: order.id,
        userId,
        amount: order.totalAmount,
        currency: order.currency,
        method: input.method,
        status: 'FAILED',
        transactionRef,
        cardLast4,
        failureReason: 'Simulated mock payment decline',
        paidAt: null,
      });

      await createNotification(
        {
          userId,
          type: 'PAYMENT_UPDATE',
          title: `Payment failed for ${order.orderNumber}`,
          message: 'Your mock payment attempt was declined. You can try again anytime.',
          link: '/owner/dashboard',
        },
        tx
      );

      return {
        succeeded: false,
        payment: failedPayment,
        order,
      };
    }

    const succeededPayment = await tx.orm.public.Payment.create({
      orderId: order.id,
      userId,
      amount: order.totalAmount,
      currency: order.currency,
      method: input.method,
      status: 'SUCCEEDED',
      transactionRef,
      cardLast4,
      failureReason: null,
      paidAt: new Date(),
    });

    const paidOrder = await tx.orm.public.Order
      .where((o) => o.id.eq(order.id))
      .updateFirst({
        status: 'PAID',
        paymentMethod: input.method,
      });

    await createNotification(
      {
        userId,
        type: 'PAYMENT_UPDATE',
        title: `Payment succeeded for ${order.orderNumber}`,
        message: `Mock payment of EGP ${toMoneyNumber(order.totalAmount)} succeeded (Ref: ${transactionRef}).`,
        link: '/owner/dashboard',
      },
      tx
    );

    return {
      succeeded: true,
      payment: succeededPayment,
      order: paidOrder!,
    };
  });

  return {
    succeeded: result.succeeded,
    payment: formatPayment(result.payment),
    order: formatOrder(result.order),
  };
}

export async function getMyPayments(userId: number) {
  const payments = await db.orm.public.Payment
    .where((p) => p.userId.eq(userId))
    .include('order', (o) => o.select('id', 'orderNumber', 'status', 'totalAmount'))
    .orderBy((p) => p.createdAt.desc())
    .all();

  return payments.map((p) => ({
    ...formatPayment(p),
    order: p.order
      ? {
          ...p.order,
          totalAmount: toMoneyNumber(p.order.totalAmount),
        }
      : null,
  }));
}

export async function refundMockPayment(paymentId: number) {
  const result = await db.transaction(async (tx) => {
    const payment = await tx.orm.public.Payment
      .where((p) => p.id.eq(paymentId))
      .forUpdate()
      .first();

    if (!payment) {
      throw new AppError(404, 'Payment not found');
    }

    if (payment.status !== 'SUCCEEDED') {
      throw new AppError(409, `Only SUCCEEDED payments can be refunded (current: ${payment.status})`);
    }

    const order = await tx.orm.public.Order
      .where((o) => o.id.eq(payment.orderId))
      .forUpdate()
      .first();

    if (!order) {
      throw new AppError(404, 'Order not found');
    }

    const refundedPayment = await tx.orm.public.Payment
      .where((p) => p.id.eq(payment.id))
      .updateFirst({ status: 'REFUNDED' });

    let updatedOrder = order;
    if (order.status !== 'CANCELLED' && order.status !== 'DELIVERED') {
      await restoreOrderStock(tx, order.id);
      updatedOrder = (await tx.orm.public.Order
        .where((o) => o.id.eq(order.id))
        .updateFirst({ status: 'CANCELLED' }))!;
    }

    await createNotification(
      {
        userId: payment.userId,
        type: 'PAYMENT_UPDATE',
        title: `Payment refunded for ${order.orderNumber}`,
        message: `Mock refund of EGP ${toMoneyNumber(payment.amount)} has been processed.`,
        link: '/owner/dashboard',
      },
      tx
    );

    return {
      payment: refundedPayment!,
      order: updatedOrder,
    };
  });

  return {
    payment: formatPayment(result.payment),
    order: formatOrder(result.order),
  };
}
