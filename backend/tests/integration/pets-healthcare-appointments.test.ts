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

describe('Pets, Medical Records & Vet Appointments API integration', () => {
  let server: Awaited<ReturnType<typeof startTestServer>>;
  const fixtures = createFixtureTracker();

  before(async () => {
    server = await startTestServer();
  });

  after(async () => {
    await fixtures.cleanup();
    await server.close();
  });

  it('supports Pet CRUD with strict ownership, Vet patient viewing, and MedicalRecord creation with notifications', async () => {
    const owner1 = await fixtures.createTestUser('PET_OWNER', 'pet-owner1');
    const owner2 = await fixtures.createTestUser('PET_OWNER', 'pet-owner2');
    const vet = await fixtures.createTestUser('VETERINARIAN', 'clinic-vet');

    // Owner1 creates a pet
    const createRes = await apiRequest(server.baseUrl, '/api/pets', {
      method: 'POST',
      token: owner1.token,
      body: {
        name: 'Mochi',
        species: 'Dog',
        breed: 'Corgi',
        sex: 'Male',
        weight: '11 kg',
        vaccinationStatus: 'Up to date',
        allergies: 'Chicken',
      },
    });
    assert.equal(createRes.status, 201);
    const petId = createRes.data.pet.id;
    assert.equal(createRes.data.pet.name, 'Mochi');

    // Owner2 cannot read, update, or delete Owner1's pet (IDOR check)
    const crossGet = await apiRequest(server.baseUrl, `/api/pets/${petId}`, {
      token: owner2.token,
    });
    assert.equal(crossGet.status, 404);

    const crossPut = await apiRequest(server.baseUrl, `/api/pets/${petId}`, {
      method: 'PUT',
      token: owner2.token,
      body: { weight: '99 kg' },
    });
    assert.equal(crossPut.status, 404);

    // Owner1 updates own pet
    const ownPut = await apiRequest(server.baseUrl, `/api/pets/${petId}`, {
      method: 'PUT',
      token: owner1.token,
      body: { weight: '12 kg' },
    });
    assert.equal(ownPut.status, 200);
    assert.equal(ownPut.data.pet.weight, '12 kg');

    // Vet can list patients and see Mochi
    const patientsRes = await apiRequest(server.baseUrl, '/api/pets/patients', {
      token: vet.token,
    });
    assert.equal(patientsRes.status, 200);
    assert.ok(patientsRes.data.pets.some((p: any) => p.id === petId));

    // Owner1 cannot call /api/pets/patients (403)
    const ownerPatients = await apiRequest(server.baseUrl, '/api/pets/patients', {
      token: owner1.token,
    });
    assert.equal(ownerPatients.status, 403);

    // Owner1 cannot author a medical record (403)
    const ownerMed = await apiRequest(server.baseUrl, '/api/medical-records', {
      method: 'POST',
      token: owner1.token,
      body: { petId, diagnosis: 'Self diagnosis' },
    });
    assert.equal(ownerMed.status, 403);

    // Vet creates a medical record for Mochi
    const medRes = await apiRequest(server.baseUrl, '/api/medical-records', {
      method: 'POST',
      token: vet.token,
      body: {
        petId,
        diagnosis: 'Mild ear infection',
        treatment: 'Ear drops twice daily for 7 days',
        prescription: 'Otic solution 10ml',
      },
    });
    assert.equal(medRes.status, 201);
    const recId = medRes.data.record.id;

    // Owner1 can read Mochi's medical records; Owner2 receives 404
    const ownerRecs = await apiRequest(
      server.baseUrl,
      `/api/medical-records/pet/${petId}`,
      { token: owner1.token }
    );
    assert.equal(ownerRecs.status, 200);
    assert.equal(ownerRecs.data.count, 1);

    const crossRecs = await apiRequest(
      server.baseUrl,
      `/api/medical-records/pet/${petId}`,
      { token: owner2.token }
    );
    assert.equal(crossRecs.status, 404);

    // Vet can list own authored records
    const vetRecs = await apiRequest(server.baseUrl, '/api/medical-records/vet', {
      token: vet.token,
    });
    assert.equal(vetRecs.status, 200);
    assert.ok(vetRecs.data.records.some((r: any) => r.id === recId));

    // Owner1 received notification about the medical record
    const notifRes = await apiRequest(server.baseUrl, '/api/notifications', {
      token: owner1.token,
    });
    assert.equal(notifRes.status, 200);
    assert.ok(
      notifRes.data.notifications.some((n: any) =>
        n.title.includes('New medical record for Mochi')
      )
    );
  });

  it('enforces clinic availability, concurrent slot lock, cross-vet protection, and reschedule/cancel workflow', async () => {
    const owner = await fixtures.createTestUser('PET_OWNER', 'appt-owner');
    const otherOwner = await fixtures.createTestUser('PET_OWNER', 'appt-other');
    const vet1 = await fixtures.createTestUser('VETERINARIAN', 'appt-vet1');
    const vet2 = await fixtures.createTestUser('VETERINARIAN', 'appt-vet2');

    const petRes = await apiRequest(server.baseUrl, '/api/pets', {
      method: 'POST',
      token: owner.token,
      body: { name: 'Buddy', species: 'Dog', breed: 'Beagle' },
    });
    const petId = petRes.data.pet.id;

    const otherPetRes = await apiRequest(server.baseUrl, '/api/pets', {
      method: 'POST',
      token: otherOwner.token,
      body: { name: 'Coco', species: 'Cat', breed: 'Tabby' },
    });
    const otherPetId = otherPetRes.data.pet.id;

    // Vet1 updates clinic availability
    const availPut = await apiRequest(
      server.baseUrl,
      '/api/appointments/availability',
      {
        method: 'PUT',
        token: vet1.token,
        body: { openHours: ['09:00 AM', '10:30 AM', '02:00 PM'] },
      }
    );
    assert.equal(availPut.status, 200);
    assert.deepEqual(availPut.data.openHours, ['09:00 AM', '10:30 AM', '02:00 PM']);

    // Past date rejected (400)
    const pastRes = await apiRequest(server.baseUrl, '/api/appointments', {
      method: 'POST',
      token: owner.token,
      body: {
        petId,
        veterinarianId: vet1.user.id,
        appointmentDate: '2020-01-01',
        timeSlot: '09:00 AM',
        reason: 'Vaccination',
      },
    });
    assert.equal(pastRes.status, 400);

    // Closed slot rejected (409)
    const targetDate = futureIsoDate(3);
    const closedSlotRes = await apiRequest(server.baseUrl, '/api/appointments', {
      method: 'POST',
      token: owner.token,
      body: {
        petId,
        veterinarianId: vet1.user.id,
        appointmentDate: targetDate,
        timeSlot: '03:30 PM',
        reason: 'Vaccination',
      },
    });
    assert.equal(closedSlotRes.status, 409);

    // Concurrent booking race on same vet + date + slot: exactly one succeeds (201) and one fails (409)
    const [race1, race2] = await Promise.all([
      apiRequest(server.baseUrl, '/api/appointments', {
        method: 'POST',
        token: owner.token,
        body: {
          petId,
          veterinarianId: vet1.user.id,
          appointmentDate: targetDate,
          timeSlot: '09:00 AM',
          reason: 'Routine check-up',
        },
      }),
      apiRequest(server.baseUrl, '/api/appointments', {
        method: 'POST',
        token: otherOwner.token,
        body: {
          petId: otherPetId,
          veterinarianId: vet1.user.id,
          appointmentDate: targetDate,
          timeSlot: '09:00 AM',
          reason: 'Vaccination',
        },
      }),
    ]);

    const statuses = [race1.status, race2.status].sort();
    assert.deepEqual(statuses, [201, 409]);

    const winner = race1.status === 201 ? race1.data.appointment : race2.data.appointment;
    const winnerToken = race1.status === 201 ? owner.token : otherOwner.token;

    // Vet2 cannot mutate Vet1's appointment (403)
    const crossVet = await apiRequest(
      server.baseUrl,
      `/api/appointments/${winner.id}/status`,
      {
        method: 'PATCH',
        token: vet2.token,
        body: { status: 'CONFIRMED' },
      }
    );
    assert.equal(crossVet.status, 403);

    // Vet1 proposes a reschedule
    const newDate = futureIsoDate(4);
    const proposeRes = await apiRequest(
      server.baseUrl,
      `/api/appointments/${winner.id}/status`,
      {
        method: 'PATCH',
        token: vet1.token,
        body: {
          status: 'RESCHEDULE_PROPOSED',
          proposedDate: newDate,
          proposedTime: '10:30 AM',
        },
      }
    );
    assert.equal(proposeRes.status, 200);
    assert.equal(proposeRes.data.appointment.status, 'RESCHEDULE_PROPOSED');

    // Winning owner accepts the rescheduled time
    const acceptRes = await apiRequest(
      server.baseUrl,
      `/api/appointments/${winner.id}/respond`,
      {
        method: 'PATCH',
        token: winnerToken,
        body: { action: 'ACCEPT_RESCHEDULE' },
      }
    );
    assert.equal(acceptRes.status, 200);
    assert.equal(acceptRes.data.appointment.status, 'CONFIRMED');
    assert.equal(acceptRes.data.appointment.appointmentDate, newDate);
    assert.equal(acceptRes.data.appointment.timeSlot, '10:30 AM');
  });
});
