import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { db } from '../../src/prisma/db.js';
import { apiRequest, createFixtureTracker, startTestServer } from './helpers.js';

describe('Admin Management & Auth Compatibility API integration', () => {
  let baseUrl: string;
  let closeServer: () => Promise<void>;
  const fixtures = createFixtureTracker();
  const registeredEmails: string[] = [];

  before(async () => {
    const started = await startTestServer();
    baseUrl = started.baseUrl;
    closeServer = started.close;
  });

  after(async () => {
    for (const email of registeredEmails) {
      await db.orm.public.User.where((u) => u.email.eq(email)).deleteFirst();
    }
    await fixtures.cleanup();
    await closeServer();
    await db.close();
  });

  it('keeps health, auth register/login, and admin test endpoints working while blocking self-registration as ADMINISTRATOR', async () => {
    const health = await apiRequest(baseUrl, '/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.data.status, 'ok');

    const dbHealth = await apiRequest(baseUrl, '/api/health/database');
    assert.equal(dbHealth.status, 200);
    assert.equal(dbHealth.data.database, 'connected');

    const suffix = crypto.randomBytes(4).toString('hex');

    // Attempt self-register as ADMINISTRATOR -> rejected (403)
    const badAdminReg = await apiRequest(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Sneaky User',
        email: `sneaky.${suffix}@petcarehub.test`,
        password: 'Password123',
        role: 'ADMINISTRATOR',
      },
    });
    assert.equal(badAdminReg.status, 403);

    // Standard register without role -> defaults to PET_OWNER
    const ownerEmail = `reg.owner.${suffix}@petcarehub.test`;
    registeredEmails.push(ownerEmail);
    const regOwner = await apiRequest(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Fresh Owner',
        email: ownerEmail,
        password: 'Password123',
      },
    });
    assert.equal(regOwner.status, 201);
    assert.equal(regOwner.data.user.role, 'PET_OWNER');
    assert.equal(regOwner.data.user.password, undefined);

    // Register with non-admin role (SHELTER_STAFF) -> succeeds
    const shelterEmail = `reg.shelter.${suffix}@petcarehub.test`;
    registeredEmails.push(shelterEmail);
    const regShelter = await apiRequest(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Fresh Shelter',
        email: shelterEmail,
        password: 'Password123',
        role: 'SHELTER_STAFF',
      },
    });
    assert.equal(regShelter.status, 201);
    assert.equal(regShelter.data.user.role, 'SHELTER_STAFF');

    const loginRes = await apiRequest(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: shelterEmail, password: 'Password123' },
    });
    assert.equal(loginRes.status, 200);
    assert.ok(loginRes.data.token);
  });

  it('supports admin overview, user status/role management with self-lockout protection, moderation, and broadcast notifications', async () => {
    const admin = await fixtures.createTestUser('ADMINISTRATOR', 'adm');
    const owner = await fixtures.createTestUser('PET_OWNER', 'admTarget');
    const shelter = await fixtures.createTestUser('SHELTER_STAFF', 'admShelter');
    const shopOwner = await fixtures.createTestUser('PET_SHOP_OWNER', 'admShop');

    // Non-admin blocked from admin routes
    const forbidden = await apiRequest(baseUrl, '/api/admin/overview', {
      token: owner.token,
    });
    assert.equal(forbidden.status, 403);

    // Legacy /api/admin/test still works
    const legacy = await apiRequest(baseUrl, '/api/admin/test', {
      token: admin.token,
    });
    assert.equal(legacy.status, 200);

    // Overview stats
    const overview = await apiRequest(baseUrl, '/api/admin/overview', {
      token: admin.token,
    });
    assert.equal(overview.status, 200);
    assert.ok(overview.data.stats.totalUsers >= 4);
    assert.ok(overview.data.stats.usersByRole);

    // List users (never exposes password hash)
    const usersRes = await apiRequest(
      baseUrl,
      `/api/admin/users?search=${encodeURIComponent(owner.user.email)}`,
      { token: admin.token }
    );
    assert.equal(usersRes.status, 200);
    assert.equal(usersRes.data.users.length, 1);
    assert.equal(usersRes.data.users[0].password, undefined);

    // Self-suspension & self-demotion blocked (400)
    const selfSuspend = await apiRequest(
      baseUrl,
      `/api/admin/users/${admin.user.id}/status`,
      {
        method: 'PATCH',
        token: admin.token,
        body: { status: 'SUSPENDED' },
      }
    );
    assert.equal(selfSuspend.status, 400);

    const selfDemote = await apiRequest(
      baseUrl,
      `/api/admin/users/${admin.user.id}/role`,
      {
        method: 'PATCH',
        token: admin.token,
        body: { role: 'PET_OWNER' },
      }
    );
    assert.equal(selfDemote.status, 400);

    // Suspend and reactivate target user
    const suspendRes = await apiRequest(
      baseUrl,
      `/api/admin/users/${owner.user.id}/status`,
      {
        method: 'PATCH',
        token: admin.token,
        body: { status: 'SUSPENDED' },
      }
    );
    assert.equal(suspendRes.status, 200);
    assert.equal(suspendRes.data.user.status, 'SUSPENDED');

    const activateRes = await apiRequest(
      baseUrl,
      `/api/admin/users/${owner.user.id}/status`,
      {
        method: 'PATCH',
        token: admin.token,
        body: { status: 'ACTIVE' },
      }
    );
    assert.equal(activateRes.status, 200);
    assert.equal(activateRes.data.user.status, 'ACTIVE');

    // Update target user role
    const roleRes = await apiRequest(
      baseUrl,
      `/api/admin/users/${owner.user.id}/role`,
      {
        method: 'PATCH',
        token: admin.token,
        body: { role: 'SERVICE_PROVIDER' },
      }
    );
    assert.equal(roleRes.status, 200);
    assert.equal(roleRes.data.user.role, 'SERVICE_PROVIDER');

    // Create a listing & product to test moderation
    const listingRes = await apiRequest(baseUrl, '/api/adoption/listings', {
      method: 'POST',
      token: shelter.token,
      body: { name: 'Moderation Pup', species: 'Dog', breed: 'Poodle', age: '1 year' },
    });
    const listingId = listingRes.data.listing.id;

    const prodRes = await apiRequest(baseUrl, '/api/marketplace/products', {
      method: 'POST',
      token: shopOwner.token,
      body: { name: 'Moderation Collar', category: 'Dogs', price: 120, stock: 5 },
    });
    const productId = prodRes.data.product.id;

    // Admin rejects listing -> hidden from default public browse
    const modListing = await apiRequest(
      baseUrl,
      `/api/admin/moderation/listings/${listingId}`,
      {
        method: 'PATCH',
        token: admin.token,
        body: { status: 'REJECTED' },
      }
    );
    assert.equal(modListing.status, 200);
    assert.equal(modListing.data.listing.status, 'REJECTED');

    // Admin unapproves product -> hidden from public marketplace
    const modProd = await apiRequest(
      baseUrl,
      `/api/admin/moderation/products/${productId}`,
      {
        method: 'PATCH',
        token: admin.token,
        body: { isApproved: false },
      }
    );
    assert.equal(modProd.status, 200);
    assert.equal(modProd.data.product.isApproved, false);

    const publicProds = await apiRequest(
      baseUrl,
      '/api/marketplace/products?search=Moderation%20Collar'
    );
    assert.equal(
      publicProds.data.products.some((p: any) => p.id === productId),
      false
    );

    // Admin moderation queue returns data
    const queue = await apiRequest(baseUrl, '/api/admin/moderation', {
      token: admin.token,
    });
    assert.equal(queue.status, 200);
    assert.ok(Array.isArray(queue.data.listings));
    assert.ok(Array.isArray(queue.data.products));

    // Admin sends notice to a specific user
    const broadcast = await apiRequest(
      baseUrl,
      '/api/admin/notifications/broadcast',
      {
        method: 'POST',
        token: admin.token,
        body: {
          userId: owner.user.id,
          title: 'Account Verified',
          message: 'Welcome to PetCare Hub!',
        },
      }
    );
    assert.equal(broadcast.status, 201);
    assert.equal(broadcast.data.sentCount, 1);
  });
});
