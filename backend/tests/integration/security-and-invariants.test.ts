import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { db } from '../../src/prisma/db.js';
import { apiRequest, createFixtureTracker, startTestServer } from './helpers.js';

describe('Security, Concurrency & State Invariants (Final Review Fixes)', () => {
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

  it('Critical #1 & Important #3/#6: enforces shelter ownership on adoption applications, blocks moderation bypass, and blocks invalid approval transitions', async () => {
    const shelterA = await fixtures.createTestUser('SHELTER_STAFF', 'shA');
    const shelterB = await fixtures.createTestUser('SHELTER_STAFF', 'shB');
    const owner1 = await fixtures.createTestUser('PET_OWNER', 'ad1');
    const owner2 = await fixtures.createTestUser('PET_OWNER', 'ad2');
    const admin = await fixtures.createTestUser('ADMINISTRATOR', 'modAdm');

    const lRes = await apiRequest(baseUrl, '/api/adoption/listings', {
      method: 'POST',
      token: shelterA.token,
      body: { name: 'Isolated Pup', species: 'Dog', breed: 'Husky', age: '2 years' },
    });
    assert.equal(lRes.status, 201);
    const listingId = lRes.data.listing.id;

    // Two owners apply
    const appBody = {
      listingId,
      fullName: 'Applicant',
      email: owner1.user.email,
      phone: '+20 100 111 2222',
      address: '10 St',
      city: 'Cairo',
      homeType: 'House',
      experience: 'Experienced pet owner',
      collectionDate: '2026-12-30',
    };
    const app1 = await apiRequest(baseUrl, '/api/adoption/applications', {
      method: 'POST',
      token: owner1.token,
      body: appBody,
    });
    assert.equal(app1.status, 201);

    const app2 = await apiRequest(baseUrl, '/api/adoption/applications', {
      method: 'POST',
      token: owner2.token,
      body: { ...appBody, email: owner2.user.email },
    });
    assert.equal(app2.status, 201);

    // Shelter B must NOT see Shelter A's applications
    const shBApps = await apiRequest(baseUrl, '/api/adoption/applications', {
      token: shelterB.token,
    });
    assert.equal(shBApps.status, 200);
    assert.equal(
      shBApps.data.applications.some((a: any) => a.id === app1.data.application.id),
      false
    );

    // Shelter B must NOT mutate Shelter A's application (403)
    const shBMutate = await apiRequest(
      baseUrl,
      `/api/adoption/applications/${app1.data.application.id}/status`,
      {
        method: 'PATCH',
        token: shelterB.token,
        body: { status: 'DECLINED' },
      }
    );
    assert.equal(shBMutate.status, 403);

    // Shelter A approves app1 -> listing becomes ADOPTED -> approving app2 MUST fail with 409!
    const okApp1 = await apiRequest(
      baseUrl,
      `/api/adoption/applications/${app1.data.application.id}/status`,
      {
        method: 'PATCH',
        token: shelterA.token,
        body: { status: 'APPROVED' },
      }
    );
    assert.equal(okApp1.status, 200);

    const doubleApprove = await apiRequest(
      baseUrl,
      `/api/adoption/applications/${app2.data.application.id}/status`,
      {
        method: 'PATCH',
        token: shelterA.token,
        body: { status: 'APPROVED' },
      }
    );
    assert.equal(doubleApprove.status, 409);

    // Admin rejects a second listing -> public GET with includeAll=true must NOT leak REJECTED listings,
    // and Shelter A cannot bypass moderation by setting it back to AVAILABLE
    const l2Res = await apiRequest(baseUrl, '/api/adoption/listings', {
      method: 'POST',
      token: shelterA.token,
      body: { name: 'Rejected Pup', species: 'Dog', breed: 'Pug', age: '1 year' },
    });
    const l2Id = l2Res.data.listing.id;

    await apiRequest(baseUrl, `/api/admin/moderation/listings/${l2Id}`, {
      method: 'PATCH',
      token: admin.token,
      body: { status: 'REJECTED' },
    });

    const publicLeak = await apiRequest(
      baseUrl,
      '/api/adoption/listings?includeAll=true&status=REJECTED'
    );
    assert.equal(
      publicLeak.data.listings.some((l: any) => l.id === l2Id),
      false
    );

    const bypassMod = await apiRequest(baseUrl, `/api/adoption/listings/${l2Id}`, {
      method: 'PUT',
      token: shelterA.token,
      body: { status: 'AVAILABLE' },
    });
    assert.equal(bypassMod.status, 403);
  });

  it('Important #1/#2/#4/#5/#6/#8: enforces cart checkout lock, order state machine, multi-shop scoping, hidden product 404, and strict numeric parsing', async () => {
    const shopA = await fixtures.createTestUser('PET_SHOP_OWNER', 'msA');
    const shopB = await fixtures.createTestUser('PET_SHOP_OWNER', 'msB');
    const buyer = await fixtures.createTestUser('PET_OWNER', 'msBuyer');
    const admin = await fixtures.createTestUser('ADMINISTRATOR', 'msAdm');

    const pARes = await apiRequest(baseUrl, '/api/marketplace/products', {
      method: 'POST',
      token: shopA.token,
      body: { name: 'Shop A Item', category: 'Dogs', price: 100, stock: 5 },
    });
    const pBRes = await apiRequest(baseUrl, '/api/marketplace/products', {
      method: 'POST',
      token: shopB.token,
      body: { name: 'Shop B Item', category: 'Cats', price: 200, stock: 5 },
    });
    const pA = pARes.data.product;
    const pB = pBRes.data.product;

    // Strict numeric validation: rejects "", false, true, overflow int4/numeric
    const badBoolQty = await apiRequest(baseUrl, '/api/cart/items', {
      method: 'POST',
      token: buyer.token,
      body: { productId: pA.id, quantity: true },
    });
    assert.equal(badBoolQty.status, 400);

    const badEmptyPrice = await apiRequest(baseUrl, '/api/marketplace/products', {
      method: 'POST',
      token: shopA.token,
      body: { name: 'Bad Price', category: 'Dogs', price: '', stock: 1 },
    });
    assert.equal(badEmptyPrice.status, 400);

    const hugeStock = await apiRequest(baseUrl, '/api/marketplace/products', {
      method: 'POST',
      token: shopA.token,
      body: { name: 'Huge Stock', category: 'Dogs', price: 10, stock: 999999999999 },
    });
    assert.equal(hugeStock.status, 400);

    // Concurrent double-checkout: only ONE order may succeed
    await apiRequest(baseUrl, '/api/cart/items', {
      method: 'POST',
      token: buyer.token,
      body: { productId: pA.id, quantity: 2 },
    });
    const orderPayload = {
      customerName: 'Buyer',
      phone: '+20 100 111 2222',
      address: '1 St',
      city: 'Cairo',
      paymentMethod: 'CASH_ON_DELIVERY',
    };
    const [r1, r2] = await Promise.all([
      apiRequest(baseUrl, '/api/orders', { method: 'POST', token: buyer.token, body: orderPayload }),
      apiRequest(baseUrl, '/api/orders', { method: 'POST', token: buyer.token, body: orderPayload }),
    ]);
    const statuses = [r1.status, r2.status].sort();
    assert.deepEqual(statuses, [201, 400]);

    const singleOrder = r1.status === 201 ? r1.data.order : r2.data.order;

    // Order state machine: cannot jump directly PENDING -> DELIVERED (409)
    const skipStep = await apiRequest(baseUrl, `/api/orders/${singleOrder.id}/status`, {
      method: 'PATCH',
      token: shopA.token,
      body: { status: 'DELIVERED' },
    });
    assert.equal(skipStep.status, 409);

    // Advance properly PENDING -> PROCESSING -> SHIPPED -> DELIVERED, then CANCELLED must fail (409)
    assert.equal(
      (await apiRequest(baseUrl, `/api/orders/${singleOrder.id}/status`, { method: 'PATCH', token: shopA.token, body: { status: 'PROCESSING' } })).status,
      200
    );
    assert.equal(
      (await apiRequest(baseUrl, `/api/orders/${singleOrder.id}/status`, { method: 'PATCH', token: shopA.token, body: { status: 'SHIPPED' } })).status,
      200
    );
    assert.equal(
      (await apiRequest(baseUrl, `/api/orders/${singleOrder.id}/status`, { method: 'PATCH', token: shopA.token, body: { status: 'DELIVERED' } })).status,
      200
    );
    const cancelDelivered = await apiRequest(
      baseUrl,
      `/api/orders/${singleOrder.id}/status`,
      {
        method: 'PATCH',
        token: shopA.token,
        body: { status: 'CANCELLED' },
      }
    );
    assert.equal(cancelDelivered.status, 409);

    // Multi-shop order: Shop A only sees Shop A's items and Shop A's revenue, and cannot mutate multi-shop order
    await apiRequest(baseUrl, '/api/cart/items', { method: 'POST', token: buyer.token, body: { productId: pA.id, quantity: 1 } });
    await apiRequest(baseUrl, '/api/cart/items', { method: 'POST', token: buyer.token, body: { productId: pB.id, quantity: 1 } });
    const multiOrderRes = await apiRequest(baseUrl, '/api/orders', {
      method: 'POST',
      token: buyer.token,
      body: orderPayload,
    });
    assert.equal(multiOrderRes.status, 201);
    const multiOrderId = multiOrderRes.data.order.id;

    const shopAView = await apiRequest(baseUrl, `/api/orders/${multiOrderId}`, {
      token: shopA.token,
    });
    assert.equal(shopAView.status, 200);
    assert.equal(shopAView.data.order.items.length, 1);
    assert.equal(shopAView.data.order.items[0].productId, pA.id);

    const shopAMutateMulti = await apiRequest(
      baseUrl,
      `/api/orders/${multiOrderId}/status`,
      {
        method: 'PATCH',
        token: shopA.token,
        body: { status: 'PROCESSING' },
      }
    );
    assert.equal(shopAMutateMulti.status, 403);

    // Unapproved product returns 404 on public GET /api/marketplace/products/:id
    await apiRequest(baseUrl, `/api/admin/moderation/products/${pB.id}`, {
      method: 'PATCH',
      token: admin.token,
      body: { isApproved: false },
    });
    const hiddenGet = await apiRequest(baseUrl, `/api/marketplace/products/${pB.id}`);
    assert.equal(hiddenGet.status, 404);
  });

  it('Important #7: immediately blocks suspended or demoted users even with a previously issued valid JWT', async () => {
    const admin = await fixtures.createTestUser('ADMINISTRATOR', 'revAdm');
    const target = await fixtures.createTestUser('ADMINISTRATOR', 'revTarget');

    // Target starts with valid ADMINISTRATOR token
    const beforeDemote = await apiRequest(baseUrl, '/api/admin/overview', {
      token: target.token,
    });
    assert.equal(beforeDemote.status, 200);

    // Admin demotes target to PET_OWNER -> old token must immediately get 403 on admin route
    await apiRequest(baseUrl, `/api/admin/users/${target.user.id}/role`, {
      method: 'PATCH',
      token: admin.token,
      body: { role: 'PET_OWNER' },
    });
    const afterDemote = await apiRequest(baseUrl, '/api/admin/overview', {
      token: target.token,
    });
    assert.equal(afterDemote.status, 403);

    // Admin suspends target -> old token must immediately get 403 on any protected route
    await apiRequest(baseUrl, `/api/admin/users/${target.user.id}/status`, {
      method: 'PATCH',
      token: admin.token,
      body: { status: 'SUSPENDED' },
    });
    const afterSuspend = await apiRequest(baseUrl, '/api/notifications', {
      token: target.token,
    });
    assert.equal(afterSuspend.status, 403);
  });

  it('allows local Vite fallback origins in dev CORS while blocking untrusted external origins', async () => {
    const allowedLocal = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'http://localhost:5174',
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'content-type',
      },
    });
    assert.equal(
      allowedLocal.headers.get('access-control-allow-origin'),
      'http://localhost:5174'
    );

    const allowedPrimary = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'http://localhost:5173',
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'content-type',
      },
    });
    assert.equal(
      allowedPrimary.headers.get('access-control-allow-origin'),
      'http://localhost:5173'
    );

    const blockedExternal = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'https://evil.example',
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'content-type',
      },
    });
    assert.equal(
      blockedExternal.headers.get('access-control-allow-origin'),
      null
    );
  });
});
