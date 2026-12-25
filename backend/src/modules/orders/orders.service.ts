import crypto from 'node:crypto';
import { db } from '../../prisma/db.js';
import { AppError, toMoneyNumber, toMoneyString } from '../../utils/http.js';
import { createNotification } from '../notifications/notifications.service.js';

export type OrderStatusValue =
  | 'PENDING'
  | 'PAID'
  | 'PROCESSING'
  | 'READY_TO_SHIP'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED';

export type PaymentMethodValue =
  | 'CASH_ON_DELIVERY'
  | 'PAY_AT_PICKUP'
  | 'MOCK_CARD'
  | 'MOCK_WALLET';

const VALID_PAYMENT_METHODS: PaymentMethodValue[] = [
  'CASH_ON_DELIVERY',
  'PAY_AT_PICKUP',
  'MOCK_CARD',
  'MOCK_WALLET',
];

const ORDER_STATUS_TRANSITIONS: Record<OrderStatusValue, OrderStatusValue[]> = {
  PENDING: ['PROCESSING', 'CANCELLED'],
  PAID: ['PROCESSING', 'READY_TO_SHIP', 'CANCELLED'],
  PROCESSING: ['READY_TO_SHIP', 'SHIPPED', 'CANCELLED'],
  READY_TO_SHIP: ['SHIPPED', 'DELIVERED', 'CANCELLED'],
  SHIPPED: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
};

export function formatOrder<
  T extends {
    totalAmount: string;
    items?: Array<{ unitPrice: string; subtotal: string } & Record<string, any>>;
    payments?: Array<{ amount: string } & Record<string, any>>;
  },
>(order: T) {
  return {
    ...order,
    totalAmount: toMoneyNumber(order.totalAmount),
    ...(order.items
      ? {
          items: order.items.map((item) => ({
            ...item,
            unitPrice: toMoneyNumber(item.unitPrice),
            subtotal: toMoneyNumber(item.subtotal),
          })),
        }
      : {}),
    ...(order.payments
      ? {
          payments: order.payments.map((payment) => ({
            ...payment,
            amount: toMoneyNumber(payment.amount),
          })),
        }
      : {}),
  };
}

export interface CreateOrderInput {
  customerName: string;
  phone: string;
  address: string;
  city: string;
  paymentMethod?: PaymentMethodValue;
  notes?: string;
}

export async function createOrderFromCart(
  customerId: number,
  input: CreateOrderInput
) {
  const customerName = input.customerName?.trim();
  const phone = input.phone?.trim();
  const address = input.address?.trim();
  const city = input.city?.trim();
  const paymentMethod: PaymentMethodValue =
    input.paymentMethod ?? 'CASH_ON_DELIVERY';

  if (!customerName || !phone || !address || !city) {
    throw new AppError(400, 'Customer name, phone, address, and city are required');
  }

  if (!VALID_PAYMENT_METHODS.includes(paymentMethod)) {
    throw new AppError(400, 'Invalid payment method');
  }

  const createdOrder = await db.transaction(async (tx) => {
    // Lock the user's cart row to prevent concurrent double-checkout races
    const cart = await tx.orm.public.ShoppingCart
      .where((c) => c.userId.eq(customerId))
      .forUpdate()
      .first();

    if (!cart) {
      throw new AppError(400, 'Your shopping cart is empty');
    }

    const cartItems = await tx.orm.public.CartItem
      .where((ci) => ci.cartId.eq(cart.id))
      .orderBy((ci) => ci.productId.asc())
      .all();

    if (cartItems.length === 0) {
      throw new AppError(400, 'Your shopping cart is empty');
    }

    const lockedLines: Array<{
      productId: number;
      shopId: number;
      productName: string;
      unitCents: number;
      quantity: number;
      subtotalCents: number;
      newStock: number;
      newSoldCount: number;
    }> = [];

    let totalCents = 0;

    for (const ci of cartItems) {
      const product = await tx.orm.public.Product
        .where((p) => p.id.eq(ci.productId))
        .forUpdate()
        .first();

      if (!product || !product.isActive || !product.isApproved) {
        throw new AppError(409, 'One or more products in your cart are no longer available');
      }

      if (product.stock < ci.quantity) {
        throw new AppError(
          409,
          `Insufficient stock for ${product.name}. Available: ${product.stock}, requested: ${ci.quantity}`
        );
      }

      const unitCents = Math.round(Number(product.price) * 100);
      const subtotalCents = unitCents * ci.quantity;
      totalCents += subtotalCents;

      lockedLines.push({
        productId: product.id,
        shopId: product.shopId,
        productName: product.name,
        unitCents,
        quantity: ci.quantity,
        subtotalCents,
        newStock: product.stock - ci.quantity,
        newSoldCount: product.soldCount + ci.quantity,
      });
    }

    const orderNumber = `PP-${Date.now().toString().slice(-6)}-${crypto
      .randomBytes(2)
      .toString('hex')
      .toUpperCase()}`;

    const order = await tx.orm.public.Order.create({
      orderNumber,
      customerId,
      status: 'PENDING',
      totalAmount: toMoneyString(totalCents / 100),
      currency: 'EGP',
      customerName,
      phone,
      address,
      city,
      paymentMethod,
      notes: input.notes?.trim() || null,
    });

    const createdItems = [];
    const shopIds = new Set<number>();
    const lowStockProducts: Array<{ shopId: number; name: string; stock: number }> = [];

    for (const line of lockedLines) {
      await tx.orm.public.Product
        .where((p) => p.id.eq(line.productId))
        .updateFirst({
          stock: line.newStock,
          soldCount: line.newSoldCount,
        });

      const orderItem = await tx.orm.public.OrderItem.create({
        orderId: order.id,
        productId: line.productId,
        shopId: line.shopId,
        productName: line.productName,
        unitPrice: toMoneyString(line.unitCents / 100),
        quantity: line.quantity,
        subtotal: toMoneyString(line.subtotalCents / 100),
      });

      createdItems.push(orderItem);
      shopIds.add(line.shopId);

      if (line.newStock < 10) {
        lowStockProducts.push({
          shopId: line.shopId,
          name: line.productName,
          stock: line.newStock,
        });
      }
    }

    // Clear shopping cart atomically
    await tx.orm.public.CartItem
      .where((ci) => ci.cartId.eq(cart.id))
      .deleteAll();

    // Notify customer
    await createNotification(
      {
        userId: customerId,
        type: 'ORDER_PLACED',
        title: `Order ${order.orderNumber} placed`,
        message: `Your order of EGP ${(totalCents / 100).toFixed(2)} has been placed.`,
        link: '/owner/dashboard',
      },
      tx
    );

    // Notify involved shop owners (new order + low stock alerts)
    const involvedShops = await tx.orm.public.PetShop
      .where((s) => s.id.in([...shopIds]))
      .all();

    const shopOwnerByShopId = new Map<number, number>();
    const notifiedOwners = new Set<number>();

    for (const shop of involvedShops) {
      shopOwnerByShopId.set(shop.id, shop.ownerId);
      if (!notifiedOwners.has(shop.ownerId)) {
        notifiedOwners.add(shop.ownerId);
        await createNotification(
          {
            userId: shop.ownerId,
            type: 'ORDER_PLACED',
            title: `New order ${order.orderNumber}`,
            message: `${customerName} placed an order containing products from ${shop.name}.`,
            link: '/shop/dashboard',
          },
          tx
        );
      }
    }

    for (const low of lowStockProducts) {
      const ownerId = shopOwnerByShopId.get(low.shopId);
      if (ownerId) {
        await createNotification(
          {
            userId: ownerId,
            type: 'INVENTORY_ALERT',
            title: `Low stock: ${low.name}`,
            message: `${low.name} now has only ${low.stock} unit(s) left in stock.`,
            link: '/shop/products',
          },
          tx
        );
      }
    }

    return { ...order, items: createdItems, payments: [] };
  });

  return formatOrder(createdOrder);
}

export async function getMyOrders(customerId: number) {
  const orders = await db.orm.public.Order
    .where((o) => o.customerId.eq(customerId))
    .include('items')
    .include('payments')
    .orderBy((o) => o.createdAt.desc())
    .all();

  return orders.map((o) => formatOrder(o));
}

export async function getOrderById(
  orderId: number,
  actorId: number,
  actorRole: string
) {
  const order = await db.orm.public.Order
    .where((o) => o.id.eq(orderId))
    .include('items')
    .include('payments')
    .first();

  if (!order) {
    throw new AppError(404, 'Order not found');
  }

  if (actorRole === 'ADMINISTRATOR' || order.customerId === actorId) {
    return formatOrder(order);
  }

  if (actorRole === 'PET_SHOP_OWNER') {
    const shops = await db.orm.public.PetShop
      .where((s) => s.ownerId.eq(actorId))
      .all();
    const ownedShopIds = new Set(shops.map((s) => s.id));
    const ownedItems = order.items.filter(
      (item) => item.shopId !== null && ownedShopIds.has(item.shopId)
    );
    if (ownedItems.length > 0) {
      const shopSubtotal = ownedItems.reduce(
        (sum, item) => sum + toMoneyNumber(item.subtotal),
        0
      );
      return formatOrder({
        ...order,
        totalAmount: toMoneyString(shopSubtotal),
        items: ownedItems,
        payments: [],
      });
    }
  }

  throw new AppError(404, 'Order not found');
}

export async function restoreOrderStock(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  orderId: number
) {
  const items = await tx.orm.public.OrderItem
    .where((oi) => oi.orderId.eq(orderId))
    .orderBy((oi) => oi.id.asc())
    .all();

  for (const item of items) {
    if (item.productId !== null) {
      const product = await tx.orm.public.Product
        .where((p) => p.id.eq(item.productId!))
        .forUpdate()
        .first();
      if (product) {
        await tx.orm.public.Product
          .where((p) => p.id.eq(product.id))
          .updateFirst({
            stock: product.stock + item.quantity,
            soldCount: Math.max(0, product.soldCount - item.quantity),
          });
      }
    }
  }
}

export async function cancelOrder(
  orderId: number,
  actorId: number,
  actorRole: string
) {
  const updated = await db.transaction(async (tx) => {
    const order = await tx.orm.public.Order
      .where((o) => o.id.eq(orderId))
      .forUpdate()
      .first();

    if (!order) {
      throw new AppError(404, 'Order not found');
    }

    if (order.customerId !== actorId && actorRole !== 'ADMINISTRATOR') {
      throw new AppError(404, 'Order not found');
    }

    if (order.status !== 'PENDING') {
      throw new AppError(
        409,
        `Only PENDING orders can be cancelled directly (current status: ${order.status})`
      );
    }

    await restoreOrderStock(tx, order.id);

    const cancelled = await tx.orm.public.Order
      .where((o) => o.id.eq(order.id))
      .updateFirst({ status: 'CANCELLED' });

    await createNotification(
      {
        userId: order.customerId,
        type: 'ORDER_STATUS',
        title: `Order ${order.orderNumber} cancelled`,
        message: 'Your order has been cancelled and reserved inventory was released.',
        link: '/owner/dashboard',
      },
      tx
    );

    const items = await tx.orm.public.OrderItem
      .where((oi) => oi.orderId.eq(order.id))
      .all();
    const payments = await tx.orm.public.Payment
      .where((p) => p.orderId.eq(order.id))
      .all();

    return { ...cancelled!, items, payments };
  });

  return formatOrder(updated);
}

export async function getShopIncomingOrders(
  actorId: number,
  actorRole: string
) {
  if (actorRole === 'ADMINISTRATOR') {
    const orders = await db.orm.public.Order
      .include('items')
      .include('payments')
      .include('customer', (u) => u.select('id', 'name', 'email'))
      .orderBy((o) => o.createdAt.desc())
      .all();

    const formatted = orders.map((o) => formatOrder(o));
    const totalRevenue = formatted
      .filter((o) => o.status !== 'CANCELLED')
      .reduce((sum, o) => sum + o.totalAmount, 0);

    return {
      orders: formatted,
      totalRevenue: Math.round(totalRevenue * 100) / 100,
    };
  }

  const shops = await db.orm.public.PetShop
    .where((s) => s.ownerId.eq(actorId))
    .all();

  if (shops.length === 0) {
    return { orders: [], totalRevenue: 0 };
  }

  const shopIds = shops.map((s) => s.id);
  const matchingItems = await db.orm.public.OrderItem
    .where((oi) => oi.shopId.in(shopIds))
    .all();

  const orderIds = [...new Set(matchingItems.map((oi) => oi.orderId))];
  if (orderIds.length === 0) {
    return { orders: [], totalRevenue: 0 };
  }

  const orders = await db.orm.public.Order
    .where((o) => o.id.in(orderIds))
    .include('items')
    .include('payments')
    .include('customer', (u) => u.select('id', 'name', 'email'))
    .orderBy((o) => o.createdAt.desc())
    .all();

  const ownedShopSet = new Set(shopIds);
  const formatted = orders.map((o) => {
    const shopItems = o.items.filter(
      (item) => item.shopId !== null && ownedShopSet.has(item.shopId)
    );
    const shopSubtotal = shopItems.reduce(
      (sum, item) => sum + toMoneyNumber(item.subtotal),
      0
    );
    return formatOrder({
      ...o,
      totalAmount: toMoneyString(shopSubtotal),
      items: shopItems,
      payments: [],
    });
  });

  const totalRevenue = formatted
    .filter((o) => o.status !== 'CANCELLED')
    .reduce((sum, o) => sum + o.totalAmount, 0);

  return {
    orders: formatted,
    totalRevenue: Math.round(totalRevenue * 100) / 100,
  };
}

export async function updateOrderStatus(
  orderId: number,
  actorId: number,
  actorRole: string,
  status: OrderStatusValue
) {
  if (
    !['PROCESSING', 'READY_TO_SHIP', 'SHIPPED', 'DELIVERED', 'CANCELLED'].includes(
      status
    )
  ) {
    throw new AppError(400, 'Invalid target order status');
  }

  const updated = await db.transaction(async (tx) => {
    const order = await tx.orm.public.Order
      .where((o) => o.id.eq(orderId))
      .forUpdate()
      .first();

    if (!order) {
      throw new AppError(404, 'Order not found');
    }

    const items = await tx.orm.public.OrderItem
      .where((oi) => oi.orderId.eq(order.id))
      .all();

    if (actorRole === 'PET_SHOP_OWNER') {
      const shops = await tx.orm.public.PetShop
        .where((s) => s.ownerId.eq(actorId))
        .all();
      const ownedShopIds = new Set(shops.map((s) => s.id));
      const ownsAllOrderItems =
        items.length > 0 &&
        items.every(
          (item) => item.shopId !== null && ownedShopIds.has(item.shopId)
        );
      if (!ownsAllOrderItems) {
        throw new AppError(
          403,
          'You can only update orders belonging exclusively to your own pet shop'
        );
      }
    }

    const allowedNext =
      ORDER_STATUS_TRANSITIONS[order.status as OrderStatusValue] ?? [];
    if (!allowedNext.includes(status)) {
      throw new AppError(
        409,
        `Invalid order status transition from ${order.status} to ${status}`
      );
    }

    if (status === 'CANCELLED') {
      await restoreOrderStock(tx, order.id);
      // Mark any succeeded payment as refunded when cancelling a paid order
      await tx.orm.public.Payment
        .where((p) => p.orderId.eq(order.id))
        .where({ status: 'SUCCEEDED' })
        .updateAll({ status: 'REFUNDED' });
    }

    const saved = await tx.orm.public.Order
      .where((o) => o.id.eq(order.id))
      .updateFirst({ status });

    await createNotification(
      {
        userId: order.customerId,
        type: 'ORDER_STATUS',
        title: `Order ${order.orderNumber} update`,
        message: `Your order status is now ${status.replaceAll('_', ' ')}.`,
        link: '/owner/dashboard',
      },
      tx
    );

    const payments = await tx.orm.public.Payment
      .where((p) => p.orderId.eq(order.id))
      .all();

    return { ...saved!, items, payments };
  });

  return formatOrder(updated);
}
