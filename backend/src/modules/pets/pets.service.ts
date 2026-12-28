
import { db } from '../../prisma/db.js';

interface CreatePetInput {
  name: string;
  species: string;
  breed: string;
  birthDate?: string;
  sex?: string;
  weight?: string;
  color?: string;
  allergies?: string;
  medicalNotes?: string;
  vaccinationStatus?: string;
  notes?: string;
  imageUrl?: string;
}

type UpdatePetInput = Partial<CreatePetInput>;

// Create a new pet
export async function createPet(
  ownerId: number,
  input: CreatePetInput
) {
  const name = input.name?.trim();
  const species = input.species?.trim();
  const breed = input.breed?.trim();

  if (!name || !species || !breed) {
    throw new Error('Pet name, species and breed are required');
  }

  let birthDate: Date | null = null;

  if (input.birthDate) {
    birthDate = new Date(input.birthDate);

    if (Number.isNaN(birthDate.getTime())) {
      throw new Error('Invalid birth date');
    }
  }

  return await db.orm.public.Pet.create({
    name,
    species,
    breed,
    birthDate,
    sex: input.sex?.trim() || null,
    weight: input.weight?.trim() || null,
    color: input.color?.trim() || null,
    allergies: input.allergies?.trim() || null,
    medicalNotes: input.medicalNotes?.trim() || null,
    vaccinationStatus: input.vaccinationStatus?.trim() || 'Not recorded',
    notes: input.notes?.trim() || null,
    imageUrl: input.imageUrl?.trim() || null,
    ownerId,
  });
}

// Get all pets belonging to the logged-in owner
export async function getMyPets(ownerId: number) {
  return await db.orm.public.Pet
    .where((pet) => pet.ownerId.eq(ownerId))
    .orderBy((pet) => pet.createdAt.desc())
    .all();
}

// List all patient pets for veterinarians and admins with owner details and medical records
export async function getAllPatientPets() {
  return await db.orm.public.Pet
    .include('owner', (q) => q.select('id', 'name', 'email', 'phone'))
    .include('medicalRecords', (q) => q.orderBy((r) => r.visitDate.desc()))
    .orderBy((pet) => pet.createdAt.desc())
    .all();
}

// Get a specific pet belonging to the logged-in owner
export async function getPetById(
  petId: number,
  ownerId: number
) {
  const pet = await db.orm.public.Pet
    .where((pet) => pet.id.eq(petId))
    .first();

  if (!pet || pet.ownerId !== ownerId) {
    return null;
  }

  return pet;
}

// Update a pet belonging to the logged-in owner
export async function updatePet(
  petId: number,
  ownerId: number,
  input: UpdatePetInput
) {
  const existingPet = await getPetById(petId, ownerId);

  if (!existingPet) {
    return null;
  }

  const data: Record<string, unknown> = {};

  const stringFields = [
    'name',
    'species',
    'breed',
    'sex',
    'weight',
    'color',
    'allergies',
    'medicalNotes',
    'vaccinationStatus',
    'notes',
    'imageUrl',
  ] as const;

  for (const field of stringFields) {
    const value = input[field];

    if (value !== undefined) {
      const trimmed = value.trim();

      if (['name', 'species', 'breed'].includes(field) && !trimmed) {
        throw new Error(`${field} cannot be empty`);
      }

      data[field] = trimmed || null;
    }
  }

  if (input.birthDate !== undefined) {
    if (input.birthDate === '') {
      data.birthDate = null;
    } else {
      const birthDate = new Date(input.birthDate);

      if (Number.isNaN(birthDate.getTime())) {
        throw new Error('Invalid birth date');
      }

      data.birthDate = birthDate;
    }
  }

  if (Object.keys(data).length === 0) {
    throw new Error('No fields provided to update');
  }

 return await db.orm.public.Pet
  .where((pet) => pet.id.eq(petId))
  .updateFirst(data as any);
}
// Delete a pet belonging to the logged-in owner
export async function deletePet(
  petId: number,
  ownerId: number
) {
  const existingPet = await getPetById(petId, ownerId);

  if (!existingPet) {
    return null;
  }

  return await db.orm.public.Pet
    .where((pet) => pet.id.eq(petId))
    .deleteFirst();
}