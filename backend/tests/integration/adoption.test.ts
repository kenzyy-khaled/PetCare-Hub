import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { db } from '../../src/prisma/db.js';
import { apiRequest, createFixtureTracker, startTestServer } from './helpers.js';

describe('Adoption Listings & Applications API integration', () => {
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

  it('supports shelter listing lifecycle, public filtering, application workflow, duplicate/adopted guards, and emits notifications', async () => {
    const shelter = await fixtures.createTestUser('SHELTER_STAFF', 'shelter');
    const owner1 = await fixtures.createTestUser('PET_OWNER', 'adopter1');
    const owner2 = await fixtures.createTestUser('PET_OWNER', 'adopter2');

    // Pet owner cannot create a listing
    const forbiddenCreate = await apiRequest(baseUrl, '/api/adoption/listings', {
      method: 'POST',
      token: owner1.token,
      body: { name: 'Unauthorized Pet', species: 'Dog', breed: 'Beagle', age: '1 year' },
    });
    assert.equal(forbiddenCreate.status, 403);

    // Shelter creates a listing
    const createRes = await apiRequest(baseUrl, '/api/adoption/listings', {
      method: 'POST',
      token: shelter.token,
      body: {
        name: 'Biscuit Integration Test',
        species: 'Dog',
        breed: 'Corgi',
        age: '1 year',
        healthStatus: 'Healthy & Vaccinated',
        temperament: 'Friendly and gentle',
        adoptionFee: 450,
      },
    });
    assert.equal(createRes.status, 201);
    const listing = createRes.data.listing;
    assert.equal(listing.name, 'Biscuit Integration Test');
    assert.equal(listing.adoptionFee, 450);
    assert.equal(listing.status, 'AVAILABLE');

    // Public browsing & filtering finds the listing
    const browseRes = await apiRequest(
      baseUrl,
      '/api/adoption/listings?species=Dog&search=Biscuit'
    );
    assert.equal(browseRes.status, 200);
    assert.ok(browseRes.data.listings.some((l: any) => l.id === listing.id));

    // Pet owner submits an adoption application
    const applyBody = {
      listingId: listing.id,
      fullName: 'Ahmed Adopter',
      email: owner1.user.email,
      phone: '+20 100 999 8888',
      address: '10 Nile Street',
      city: 'Cairo',
      homeType: 'Apartment',
      experience: 'Experienced pet owner',
      collectionDate: '2026-12-30',
      paymentArrangement: 'Pay on collection',
      notes: 'Ready to welcome Biscuit!',
    };
    const appRes = await apiRequest(baseUrl, '/api/adoption/applications', {
      method: 'POST',
      token: owner1.token,
      body: applyBody,
    });
    assert.equal(appRes.status, 201);
    const application = appRes.data.application;
    assert.equal(application.status, 'SUBMITTED');
    assert.equal(application.fee, 450);

    // Duplicate active application by same owner rejected (409)
    const dupRes = await apiRequest(baseUrl, '/api/adoption/applications', {
      method: 'POST',
      token: owner1.token,
      body: applyBody,
    });
    assert.equal(dupRes.status, 409);

    // Shelter staff received an ADOPTION_APPLICATION notification
    const shelterNotifs = await apiRequest(baseUrl, '/api/notifications', {
      token: shelter.token,
    });
    assert.equal(shelterNotifs.status, 200);
    assert.ok(
      shelterNotifs.data.notifications.some(
        (n: any) => n.type === 'ADOPTION_APPLICATION'
      )
    );

    // Owner 2 cannot view Owner 1's application list
    const owner2Apps = await apiRequest(baseUrl, '/api/adoption/applications/my', {
      token: owner2.token,
    });
    assert.equal(owner2Apps.status, 200);
    assert.equal(owner2Apps.data.applications.length, 0);

    // Shelter proposes reschedule -> owner confirms -> shelter approves
    const reschedRes = await apiRequest(
      baseUrl,
      `/api/adoption/applications/${application.id}/status`,
      {
        method: 'PATCH',
        token: shelter.token,
        body: {
          status: 'RESCHEDULE_PROPOSED',
          proposedCollectionDate: '2027-01-03',
          reviewNotes: 'Shelter closed Dec 30',
        },
      }
    );
    assert.equal(reschedRes.status, 200);
    assert.equal(reschedRes.data.application.status, 'RESCHEDULE_PROPOSED');
    assert.equal(reschedRes.data.application.proposedCollectionDate, '2027-01-03');

    // Owner 1 confirms reschedule
    const confirmRes = await apiRequest(
      baseUrl,
      `/api/adoption/applications/${application.id}/confirm`,
      {
        method: 'PATCH',
        token: owner1.token,
        body: { action: 'CONFIRM' },
      }
    );
    assert.equal(confirmRes.status, 200);
    assert.equal(confirmRes.data.application.status, 'CONFIRMED');
    assert.equal(confirmRes.data.application.collectionDate, '2027-01-03');

    // Shelter approves -> listing becomes ADOPTED and owner gets notified
    const approveRes = await apiRequest(
      baseUrl,
      `/api/adoption/applications/${application.id}/status`,
      {
        method: 'PATCH',
        token: shelter.token,
        body: { status: 'APPROVED', reviewNotes: 'Approved! See you soon.' },
      }
    );
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.data.application.status, 'APPROVED');

    const updatedListing = await apiRequest(
      baseUrl,
      `/api/adoption/listings/${listing.id}`
    );
    assert.equal(updatedListing.status, 200);
    assert.equal(updatedListing.data.listing.status, 'ADOPTED');

    // Owner 2 cannot apply for an ADOPTED listing (409)
    const lateApply = await apiRequest(baseUrl, '/api/adoption/applications', {
      method: 'POST',
      token: owner2.token,
      body: { ...applyBody, email: owner2.user.email },
    });
    assert.equal(lateApply.status, 409);

    // Owner 1 received ADOPTION_STATUS notifications
    const owner1Notifs = await apiRequest(baseUrl, '/api/notifications', {
      token: owner1.token,
    });
    assert.equal(owner1Notifs.status, 200);
    assert.ok(
      owner1Notifs.data.notifications.some(
        (n: any) => n.type === 'ADOPTION_STATUS'
      )
    );
  });
});
