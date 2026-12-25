import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { db } from '../../src/prisma/db.js';
import { apiRequest, createFixtureTracker, startTestServer } from './helpers.js';

describe('Cart, Orders & Mock Payment API integration', () => {
  let baseUrl: string;
  let closeServer: () => Promise<void>;
  const fixtures = createFixtureTracker();

  before(async () => {
    const started = await startTestServer();
    baseUrl = started.baseUrl;
    closeServer = started.close;
  });

  after(async () => {
    await fixtures.cleanup();
    await closeServer();
    await db.close();
  });

  it('enforces stock integrity, server-side pricing, atomic checkout, mock payment transitions, order cancellation restock, and refund', async () => {
    const shopOwner = await fixtures.createTestUser('PET_SHOP_OWNER', 'comShop');
    const owner1 = await fixtures.createTestUser('PET_OWNER', 'comOwner1');
    const owner2 = await fixtures.createTestUser('PET_OWNER', 'comOwner2');
    const admin = await fixtures.createTestUser('ADMINISTRATOR', 'comAdmin');

    // Create shop & product with stock = 10, price = 250
    await apiRequest(baseUrl, '/api/marketplace/shops', {
      method: 'POST',
      token: shopOwner.token,
      body: { name: 'Commerce Test Shop', city: 'Cairo' },
    });

    const prodRes = await apiRequest(baseUrl, '/api/marketplace/products', {
      method: 'POST',
      token: shopOwner.token,
      body: {
        name: 'Atomic Chew Toy',
        category: 'Dogs',
        price: 250,
        stock: 10,
      },
    });
    assert.equal(prodRes.status, 201);
    const product = prodRes.data.product;

    // Empty cart checkout rejected (400)
    const emptyOrder = await apiRequest(baseUrl, '/api/orders', {
      method: 'POST',
      token: owner1.token,
      body: {
        customerName: 'Owner One',
        phone: '+20 100 111 0000',
        address: '5 Zamalek St',
        city: 'Cairo',
        paymentMethod: 'MOCK_CARD',
      },
    });
    assert.equal(emptyOrder.status, 400);

    // Invalid quantity rejected (400)
    const zeroAdd = await apiRequest(baseUrl, '/api/cart/items', {
      method: 'POST',
      token: owner1.token,
      body: { productId: product.id, quantity: 0 },
    });
    assert.equal(zeroAdd.status, 400);

    // Over-stock add rejected (409)
    const overAdd = await apiRequest(baseUrl, '/api/cart/items', {
      method: 'POST',
      token: owner1.token,
      body: { productId: product.id, quantity: 20 },
    });
    assert.equal(overAdd.status, 409);

    // Add 3 units to cart
    const addRes = await apiRequest(baseUrl, '/api/cart/items', {
      method: 'POST',
      token: owner1.token,
      body: { productId: product.id, quantity: 3 },
    });
    assert.equal(addRes.status, 201);
    assert.equal(addRes.data.cart.totalAmount, 750);
    assert.equal(addRes.data.cart.itemCount, 3);

    // Place order (attempting client-side total tampering = 1 -> MUST be ignored!)
    const orderRes = await apiRequest(baseUrl, '/api/orders', {
      method: 'POST',
      token: owner1.token,
      body: {
        customerName: 'Owner One',
        phone: '+20 100 111 0000',
        address: '5 Zamalek St',
        city: 'Cairo',
        paymentMethod: 'MOCK_CARD',
        totalAmount: 1,
      },
    });
    assert.equal(orderRes.status, 201);
    const order = orderRes.data.order;
    assert.equal(order.totalAmount, 750);
    assert.equal(order.status, 'PENDING');
    assert.equal(order.items.length, 1);

    // Verify stock decremented from 10 -> 7 and soldCount -> 3, and cart is now empty
    const prodAfter = await apiRequest(
      baseUrl,
      `/api/marketplace/products/${product.id}`
    );
    assert.equal(prodAfter.data.product.stock, 7);
    assert.equal(prodAfter.data.product.soldCount, 3);

    const cartAfter = await apiRequest(baseUrl, '/api/cart', {
      token: owner1.token,
    });
    assert.equal(cartAfter.data.cart.items.length, 0);

    // Shop owner got INVENTORY_ALERT because stock dropped < 10
    const shopNotifs = await apiRequest(baseUrl, '/api/notifications', {
      token: shopOwner.token,
    });
    assert.ok(
      shopNotifs.data.notifications.some((n: any) => n.type === 'INVENTORY_ALERT')
    );

    // Owner 2 cannot view or pay Owner 1's order (404)
    const crossOrder = await apiRequest(baseUrl, `/api/orders/${order.id}`, {
      token: owner2.token,
    });
    assert.equal(crossOrder.status, 404);

    const crossPay = await apiRequest(baseUrl, '/api/payments/mock', {
      method: 'POST',
      token: owner2.token,
      body: { orderId: order.id, method: 'MOCK_CARD', cardLast4: '4242' },
    });
    assert.equal(crossPay.status, 404);

    // Simulated payment failure keeps order PENDING
    const failPay = await apiRequest(baseUrl, '/api/payments/mock', {
      method: 'POST',
      token: owner1.token,
      body: {
        orderId: order.id,
        method: 'MOCK_CARD',
        cardLast4: '0000',
        simulateOutcome: 'FAIL',
      },
    });
    assert.equal(failPay.status, 200);
    assert.equal(failPay.data.payment.status, 'FAILED');
    assert.equal(failPay.data.order.status, 'PENDING');

    // Mock payment succeeds -> order becomes PAID
    const okPay = await apiRequest(baseUrl, '/api/payments/mock', {
      method: 'POST',
      token: owner1.token,
      body: {
        orderId: order.id,
        method: 'MOCK_CARD',
        cardLast4: '4242',
      },
    });
    assert.equal(okPay.status, 201);
    assert.equal(okPay.data.payment.status, 'SUCCEEDED');
    assert.equal(okPay.data.order.status, 'PAID');

    // Double payment rejected (409)
    const dupPay = await apiRequest(baseUrl, '/api/payments/mock', {
      method: 'POST',
      token: owner1.token,
      body: {
        orderId: order.id,
        method: 'MOCK_CARD',
        cardLast4: '4242',
      },
    });
    assert.equal(dupPay.status, 409);

    // Shop owner sees incoming order and advances status to PROCESSING -> DELIVERED
    const incoming = await apiRequest(baseUrl, '/api/orders/shop/incoming', {
      token: shopOwner.token,
    });
    assert.equal(incoming.status, 200);
    assert.ok(incoming.data.orders.some((o: any) => o.id === order.id));

    const shipRes = await apiRequest(baseUrl, `/api/orders/${order.id}/status`, {
      method: 'PATCH',
      token: shopOwner.token,
      body: { status: 'PROCESSING' },
    });
    assert.equal(shipRes.status, 200);
    assert.equal(shipRes.data.order.status, 'PROCESSING');

    // Create a second order and cancel it -> stock must be restored!
    await apiRequest(baseUrl, '/api/cart/items', {
      method: 'POST',
      token: owner1.token,
      body: { productId: product.id, quantity: 2 },
    });
    const order2Res = await apiRequest(baseUrl, '/api/orders', {
      method: 'POST',
      token: owner1.token,
      body: {
        customerName: 'Owner One',
        phone: '+20 100 111 0000',
        address: '5 Zamalek St',
        city: 'Cairo',
        paymentMethod: 'CASH_ON_DELIVERY',
      },
    });
    assert.equal(order2Res.status, 201);
    const prodMid = await apiRequest(baseUrl, `/api/marketplace/products/${product.id}`);
    assert.equal(prodMid.data.product.stock, 5);

    const cancelRes = await apiRequest(
      baseUrl,
      `/api/orders/${order2Res.data.order.id}/cancel`,
      {
        method: 'PATCH',
        token: owner1.token,
      }
    );
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.data.order.status, 'CANCELLED');

    const prodRestored = await apiRequest(
      baseUrl,
      `/api/marketplace/products/${product.id}`
    );
    assert.equal(prodRestored.data.product.stock, 7);

    // Admin refunds payment #1 -> payment becomes REFUNDED, order CANCELLED, stock restored 7 -> 10
    const refundRes = await apiRequest(
      baseUrl,
      `/api/payments/${okPay.data.payment.id}/refund`,
      {
        method: 'POST',
        token: admin.token,
      }
    );
    assert.equal(refundRes.status, 200);
    assert.equal(refundRes.data.payment.status, 'REFUNDED');
    assert.equal(refundRes.data.order.status, 'CANCELLED');

    const prodFinal = await apiRequest(
      baseUrl,
      `/api/marketplace/products/${product.id}`
    );
    assert.equal(prodFinal.data.product.stock, 10);
  });
});
