import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { db } from '../../src/prisma/db.js';
import { apiRequest, createFixtureTracker, startTestServer } from './helpers.js';

describe('Marketplace (Pet Shops, Products & Inventory) API integration', () => {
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

  it('supports shop initialization, product CRUD, stock adjustments, public filtering/sorting, and cross-shop ownership protection', async () => {
    const shopOwner1 = await fixtures.createTestUser('PET_SHOP_OWNER', 'shop1');
    const shopOwner2 = await fixtures.createTestUser('PET_SHOP_OWNER', 'shop2');
    const petOwner = await fixtures.createTestUser('PET_OWNER', 'buyer');

    // Pet owner cannot create a shop or product
    const forbiddenShop = await apiRequest(baseUrl, '/api/marketplace/shops', {
      method: 'POST',
      token: petOwner.token,
      body: { name: 'Unauthorized Shop' },
    });
    assert.equal(forbiddenShop.status, 403);

    const forbiddenProd = await apiRequest(baseUrl, '/api/marketplace/products', {
      method: 'POST',
      token: petOwner.token,
      body: { name: 'Bad Toy', category: 'Dogs', price: 100, stock: 5 },
    });
    assert.equal(forbiddenProd.status, 403);

    // Shop owner 1 creates a shop
    const createShopRes = await apiRequest(baseUrl, '/api/marketplace/shops', {
      method: 'POST',
      token: shopOwner1.token,
      body: {
        name: 'Nourz Paw Market',
        description: 'Quality pet supplies',
        city: 'Alexandria',
      },
    });
    assert.equal(createShopRes.status, 201);
    const shop = createShopRes.data.shop;
    assert.equal(shop.name, 'Nourz Paw Market');

    // Negative price or stock rejected (400)
    const badPrice = await apiRequest(baseUrl, '/api/marketplace/products', {
      method: 'POST',
      token: shopOwner1.token,
      body: { name: 'Invalid Price', category: 'Cats', price: -50, stock: 5 },
    });
    assert.equal(badPrice.status, 400);

    // Create product in shop 1
    const createProdRes = await apiRequest(baseUrl, '/api/marketplace/products', {
      method: 'POST',
      token: shopOwner1.token,
      body: {
        name: 'Deluxe Cat Tree Test',
        category: 'Cats',
        description: 'Multi-level scratching tower',
        price: 1450.5,
        stock: 6,
      },
    });
    assert.equal(createProdRes.status, 201);
    const product = createProdRes.data.product;
    assert.equal(product.price, 1450.5);
    assert.equal(product.stock, 6);
    assert.equal(product.shopId, shop.id);

    // Public browse & filter finds product
    const browseRes = await apiRequest(
      baseUrl,
      '/api/marketplace/products?category=Cats&search=Deluxe%20Cat%20Tree'
    );
    assert.equal(browseRes.status, 200);
    assert.ok(browseRes.data.products.some((p: any) => p.id === product.id));

    // Shop owner 2 cannot update, adjust stock, or delete Shop 1's product
    const crossUpdate = await apiRequest(
      baseUrl,
      `/api/marketplace/products/${product.id}`,
      {
        method: 'PUT',
        token: shopOwner2.token,
        body: { price: 1 },
      }
    );
    assert.equal(crossUpdate.status, 403);

    const crossStock = await apiRequest(
      baseUrl,
      `/api/marketplace/products/${product.id}/stock`,
      {
        method: 'PATCH',
        token: shopOwner2.token,
        body: { delta: 10 },
      }
    );
    assert.equal(crossStock.status, 403);

    const crossDel = await apiRequest(
      baseUrl,
      `/api/marketplace/products/${product.id}`,
      {
        method: 'DELETE',
        token: shopOwner2.token,
      }
    );
    assert.equal(crossDel.status, 403);

    // Shop owner 1 adjusts stock (+4 -> 10, then -2 -> 8)
    const addStock = await apiRequest(
      baseUrl,
      `/api/marketplace/products/${product.id}/stock`,
      {
        method: 'PATCH',
        token: shopOwner1.token,
        body: { delta: 4 },
      }
    );
    assert.equal(addStock.status, 200);
    assert.equal(addStock.data.product.stock, 10);

    const subStock = await apiRequest(
      baseUrl,
      `/api/marketplace/products/${product.id}/stock`,
      {
        method: 'PATCH',
        token: shopOwner1.token,
        body: { delta: -2 },
      }
    );
    assert.equal(subStock.status, 200);
    assert.equal(subStock.data.product.stock, 8);

    // Shop owner inventory list shows product & lowStockCount
    const invRes = await apiRequest(baseUrl, '/api/marketplace/shop/products', {
      token: shopOwner1.token,
    });
    assert.equal(invRes.status, 200);
    assert.ok(invRes.data.products.some((p: any) => p.id === product.id));
    assert.equal(invRes.data.lowStockCount, 1);

    // Delete product succeeds for owner
    const delRes = await apiRequest(
      baseUrl,
      `/api/marketplace/products/${product.id}`,
      {
        method: 'DELETE',
        token: shopOwner1.token,
      }
    );
    assert.equal(delRes.status, 200);
  });
});
