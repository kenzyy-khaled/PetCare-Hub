import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import {
  apiRequest,
  createFixtureTracker,
  startTestServer,
} from './helpers.js';

describe('Full 6-Role RBAC & Security Matrix', () => {
  let server: Awaited<ReturnType<typeof startTestServer>>;
  const fixtures = createFixtureTracker();

  before(async () => {
    server = await startTestServer();
  });

  after(async () => {
    await fixtures.cleanup();
    await server.close();
  });

  it('rejects unauthenticated (401) and forged JWT (403) requests across all protected modules', async () => {
    const protectedEndpoints: Array<[string, string]> = [
      ['GET', '/api/protected'],
      ['GET', '/api/pets'],
      ['GET', '/api/pets/patients'],
      ['GET', '/api/medical-records/vet'],
      ['GET', '/api/appointments/availability'],
      ['GET', '/api/appointments/my'],
      ['GET', '/api/appointments/vet'],
      ['GET', '/api/services/my'],
      ['GET', '/api/services/bookings/my'],
      ['GET', '/api/services/bookings/provider'],
      ['GET', '/api/adoption/shelter/listings'],
      ['GET', '/api/adoption/applications/my'],
      ['GET', '/api/marketplace/shop/products'],
      ['GET', '/api/cart'],
      ['GET', '/api/orders/my'],
      ['GET', '/api/payments/my'],
      ['GET', '/api/notifications'],
      ['GET', '/api/admin/overview'],
    ];

    for (const [method, path] of protectedEndpoints) {
      const noAuth = await apiRequest(server.baseUrl, path, { method });
      assert.equal(noAuth.status, 401, `Expected 401 without token on ${method} ${path}`);

      const badJwt = await apiRequest(server.baseUrl, path, {
        method,
        token: 'forged.invalid.jwt.token',
      });
      assert.equal(badJwt.status, 403, `Expected 403 with invalid JWT on ${method} ${path}`);
    }
  });

  it('enforces exact role boundaries across all 6 roles (403 on unauthorized workspaces, 200 on own workspace)', async () => {
    const owner = await fixtures.createTestUser('PET_OWNER', 'rbac-owner');
    const vet = await fixtures.createTestUser('VETERINARIAN', 'rbac-vet');
    const provider = await fixtures.createTestUser('SERVICE_PROVIDER', 'rbac-prov');
    const shelter = await fixtures.createTestUser('SHELTER_STAFF', 'rbac-shelter');
    const shop = await fixtures.createTestUser('PET_SHOP_OWNER', 'rbac-shop');
    const admin = await fixtures.createTestUser('ADMINISTRATOR', 'rbac-admin');

    const roles = {
      PET_OWNER: owner.token,
      VETERINARIAN: vet.token,
      SERVICE_PROVIDER: provider.token,
      SHELTER_STAFF: shelter.token,
      PET_SHOP_OWNER: shop.token,
      ADMINISTRATOR: admin.token,
    } as const;

    const matrix: Array<{
      path: string;
      allowed: Array<keyof typeof roles>;
    }> = [
      { path: '/api/pets', allowed: ['PET_OWNER'] },
      { path: '/api/pets/patients', allowed: ['VETERINARIAN', 'ADMINISTRATOR'] },
      { path: '/api/medical-records/vet', allowed: ['VETERINARIAN', 'ADMINISTRATOR'] },
      { path: '/api/appointments/my', allowed: ['PET_OWNER'] },
      { path: '/api/appointments/vet', allowed: ['VETERINARIAN', 'ADMINISTRATOR'] },
      { path: '/api/services/my', allowed: ['SERVICE_PROVIDER', 'ADMINISTRATOR'] },
      { path: '/api/services/bookings/my', allowed: ['PET_OWNER'] },
      { path: '/api/services/bookings/provider', allowed: ['SERVICE_PROVIDER', 'ADMINISTRATOR'] },
      { path: '/api/adoption/shelter/listings', allowed: ['SHELTER_STAFF', 'ADMINISTRATOR'] },
      { path: '/api/adoption/applications/my', allowed: ['PET_OWNER'] },
      { path: '/api/marketplace/shop/products', allowed: ['PET_SHOP_OWNER', 'ADMINISTRATOR'] },
      { path: '/api/cart', allowed: ['PET_OWNER'] },
      { path: '/api/orders/my', allowed: ['PET_OWNER'] },
      { path: '/api/orders/shop/incoming', allowed: ['PET_SHOP_OWNER', 'ADMINISTRATOR'] },
      { path: '/api/payments/my', allowed: ['PET_OWNER'] },
      { path: '/api/admin/overview', allowed: ['ADMINISTRATOR'] },
      { path: '/api/admin/users', allowed: ['ADMINISTRATOR'] },
      { path: '/api/admin/moderation', allowed: ['ADMINISTRATOR'] },
    ];

    for (const rule of matrix) {
      for (const [roleName, token] of Object.entries(roles) as Array<
        [keyof typeof roles, string]
      >) {
        const res = await apiRequest(server.baseUrl, rule.path, { token });
        if (rule.allowed.includes(roleName)) {
          assert.equal(
            res.status,
            200,
            `Expected 200 for allowed role ${roleName} on ${rule.path}, got ${res.status}`
          );
        } else {
          assert.equal(
            res.status,
            403,
            `Expected 403 for forbidden role ${roleName} on ${rule.path}, got ${res.status}`
          );
        }
      }
    }

    // Public catalog endpoints must stay accessible without auth
    for (const pubPath of [
      '/api/health',
      '/api/health/database',
      '/api/adoption/listings',
      '/api/marketplace/products',
      '/api/services',
    ]) {
      const res = await apiRequest(server.baseUrl, pubPath);
      assert.equal(res.status, 200, `Expected 200 on public endpoint ${pubPath}`);
    }
  });
});
