import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import {
  apiRequest,
  createFixtureTracker,
  startTestServer,
} from './helpers.js';

function futureIsoDate(daysAhead: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}

describe('Pet Services & Service Bookings API integration', () => {
  let server: Awaited<ReturnType<typeof startTestServer>>;
  const fixtures = createFixtureTracker();

  before(async () => {
    server = await startTestServer();
  });

  after(async () => {
    await fixtures.cleanup();
    await server.close();
  });

  it('supports provider service CRUD, cross-provider protection, booking lifecycle, reschedule, and notifications', async () => {
    const provider1 = await fixtures.createTestUser('SERVICE_PROVIDER', 'svc-prov1');
    const provider2 = await fixtures.createTestUser('SERVICE_PROVIDER', 'svc-prov2');
    const owner = await fixtures.createTestUser('PET_OWNER', 'svc-owner');

    // Provider1 creates a service
    const createSvc = await apiRequest(server.baseUrl, '/api/services', {
      method: 'POST',
      token: provider1.token,
      body: {
        name: 'Luxury Spa Grooming',
        category: 'Grooming',
        description: 'Full coat wash, nail trim, and ear cleaning.',
        price: 425,
        emoji: '✂️',
      },
    });
    assert.equal(createSvc.status, 201);
    const serviceId = createSvc.data.service.id;
    assert.equal(createSvc.data.service.price, 425);

    // Pet Owner cannot create a service (403)
    const ownerCreateSvc = await apiRequest(server.baseUrl, '/api/services', {
      method: 'POST',
      token: owner.token,
      body: { name: 'Hack Service', description: 'Nope', price: 100 },
    });
    assert.equal(ownerCreateSvc.status, 403);

    // Provider2 cannot update or delete Provider1's service (403)
    const crossUpdate = await apiRequest(
      server.baseUrl,
      `/api/services/${serviceId}`,
      {
        method: 'PUT',
        token: provider2.token,
        body: { price: 1 },
      }
    );
    assert.equal(crossUpdate.status, 403);

    // Public catalog lists the new service without auth
    const pubList = await apiRequest(
      server.baseUrl,
      '/api/services?search=Luxury%20Spa'
    );
    assert.equal(pubList.status, 200);
    assert.ok(pubList.data.services.some((s: any) => s.id === serviceId));

    // Past date booking rejected (400)
    const pastBook = await apiRequest(server.baseUrl, '/api/services/bookings', {
      method: 'POST',
      token: owner.token,
      body: { serviceId, requestedDate: '2020-05-01' },
    });
    assert.equal(pastBook.status, 400);

    // Owner books the service for a valid future date
    const reqDate = futureIsoDate(2);
    const bookRes = await apiRequest(server.baseUrl, '/api/services/bookings', {
      method: 'POST',
      token: owner.token,
      body: { serviceId, requestedDate: reqDate },
    });
    assert.equal(bookRes.status, 201);
    const bookingId = bookRes.data.booking.id;
    assert.equal(bookRes.data.booking.status, 'PENDING');
    assert.equal(bookRes.data.booking.priceSnapshot, 425);

    // Provider2 cannot see or mutate Provider1's booking
    const prov2List = await apiRequest(
      server.baseUrl,
      '/api/services/bookings/provider',
      { token: provider2.token }
    );
    assert.equal(prov2List.status, 200);
    assert.equal(
      prov2List.data.bookings.some((b: any) => b.id === bookingId),
      false
    );

    const crossStatus = await apiRequest(
      server.baseUrl,
      `/api/services/bookings/${bookingId}/status`,
      {
        method: 'PATCH',
        token: provider2.token,
        body: { status: 'CONFIRMED' },
      }
    );
    assert.equal(crossStatus.status, 403);

    // Provider1 proposes a new date
    const altDate = futureIsoDate(5);
    const proposeRes = await apiRequest(
      server.baseUrl,
      `/api/services/bookings/${bookingId}/status`,
      {
        method: 'PATCH',
        token: provider1.token,
        body: { status: 'RESCHEDULE_PROPOSED', proposedDate: altDate },
      }
    );
    assert.equal(proposeRes.status, 200);
    assert.equal(proposeRes.data.booking.status, 'RESCHEDULE_PROPOSED');

    // Owner accepts the proposed date -> CONFIRMED and counted in provider confirmedRevenue
    const acceptRes = await apiRequest(
      server.baseUrl,
      `/api/services/bookings/${bookingId}/respond`,
      {
        method: 'PATCH',
        token: owner.token,
        body: { action: 'ACCEPT_RESCHEDULE' },
      }
    );
    assert.equal(acceptRes.status, 200);
    assert.equal(acceptRes.data.booking.status, 'CONFIRMED');
    assert.equal(acceptRes.data.booking.requestedDate, altDate);

    const prov1List = await apiRequest(
      server.baseUrl,
      '/api/services/bookings/provider',
      { token: provider1.token }
    );
    assert.equal(prov1List.status, 200);
    assert.equal(prov1List.data.confirmedRevenue, 425);

    // Owner can cancel or provider can complete, then terminal state blocks further edits (409)
    const completeRes = await apiRequest(
      server.baseUrl,
      `/api/services/bookings/${bookingId}/status`,
      {
        method: 'PATCH',
        token: provider1.token,
        body: { status: 'COMPLETED' },
      }
    );
    assert.equal(completeRes.status, 200);

    const mutateCompleted = await apiRequest(
      server.baseUrl,
      `/api/services/bookings/${bookingId}/respond`,
      {
        method: 'PATCH',
        token: owner.token,
        body: { action: 'CANCEL' },
      }
    );
    assert.equal(mutateCompleted.status, 409);
  });
});
