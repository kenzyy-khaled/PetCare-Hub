
import { db } from '../../prisma/db.js';
import { createNotification } from '../notifications/notifications.service.js';

export interface CreateMedicalRecordInput {
  petId: number;
  diagnosis: string;
  symptoms?: string;
  treatment?: string;
  prescription?: string;
  notes?: string;
  visitDate?: string;
}

// Create a medical record for a pet
export const createMedicalRecord = async (
  input: CreateMedicalRecordInput,
  veterinarianId: number
) => {
  return db.transaction(async (tx) => {
    const pet = await tx.orm.public.Pet
      .where((p) => p.id.eq(input.petId))
      .first();

    if (!pet) {
      return null;
    }

    const record = await tx.orm.public.MedicalRecord.create({
      petId: input.petId,
      veterinarianId,
      diagnosis: input.diagnosis,
      symptoms: input.symptoms ?? null,
      treatment: input.treatment ?? null,
      prescription: input.prescription ?? null,
      notes: input.notes ?? null,
      ...(input.visitDate
        ? { visitDate: new Date(input.visitDate) }
        : {}),
    });

    await createNotification(
      {
        userId: pet.ownerId,
        type: 'SYSTEM',
        title: `New medical record for ${pet.name}`,
        message: `Diagnosis recorded: ${input.diagnosis}. Check Pet Healthcare for full visit details.`,
        link: '/owner/healthcare',
      },
      tx
    );

    return record;
  });
};

// Get all medical records belonging to a pet (Owner strictly own pet; Vet/Admin any pet)
export const getPetMedicalRecords = async (
  petId: number,
  actorId: number,
  actorRole: string = 'PET_OWNER'
) => {
  const pet = await db.orm.public.Pet
    .where((pet) => pet.id.eq(petId))
    .first();

  if (!pet) {
    return null;
  }

  if (
    actorRole !== 'VETERINARIAN' &&
    actorRole !== 'ADMINISTRATOR' &&
    pet.ownerId !== actorId
  ) {
    return null;
  }

  return db.orm.public.MedicalRecord
    .where((record) => record.petId.eq(petId))
    .include('veterinarian', (q) => q.select('id', 'name', 'email'))
    .orderBy((record) => record.visitDate.desc())
    .all();
};

// Get medical records authored by veterinarian (or all for admin)
export const getVetMedicalRecords = async (
  actorId: number,
  actorRole: string
) => {
  const isAdmin = actorRole === 'ADMINISTRATOR';
  return db.orm.public.MedicalRecord
    .with((q) =>
      !isAdmin ? q.where((r) => r.veterinarianId.eq(actorId)) : undefined
    )
    .include('pet', (q) =>
      q
        .select('id', 'name', 'species', 'breed', 'ownerId')
        .include('owner', (oq) => oq.select('id', 'name', 'email'))
    )
    .orderBy((r) => r.visitDate.desc())
    .all();
};

// Get one medical record by ID
export const getMedicalRecordById = async (
  recordId: number,
  ownerId: number
) => {
  const record = await db.orm.public.MedicalRecord
    .where((record) => record.id.eq(recordId))
    .first();

  if (!record) {
    return null;
  }

  const pet = await db.orm.public.Pet
    .where((pet) => pet.id.eq(record.petId))
    .first();

  if (!pet || pet.ownerId !== ownerId) {
    return null;
  }

  return record;
};
