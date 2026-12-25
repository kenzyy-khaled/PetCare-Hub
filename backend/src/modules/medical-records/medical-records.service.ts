
import { db } from '../../prisma/db.js';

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
  const pet = await db.orm.public.Pet
    .where((pet) => pet.id.eq(input.petId))
    .first();

  if (!pet) {
    return null;
  }

  return db.orm.public.MedicalRecord.create({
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
};

// Get all medical records belonging to a pet
export const getPetMedicalRecords = async (
  petId: number,
  ownerId: number
) => {
  const pet = await db.orm.public.Pet
    .where((pet) => pet.id.eq(petId))
    .first();

  if (!pet || pet.ownerId !== ownerId) {
    return null;
  }

  return db.orm.public.MedicalRecord
    .where((record) => record.petId.eq(petId))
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
