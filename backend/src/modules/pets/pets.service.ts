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

  const pet = await db.orm.public.Pet.create({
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

  return pet;
}

// Get all pets belonging to the logged-in owner
export async function getMyPets(ownerId: number) {
  const pets = await db.orm.public.Pet
    .where((pet) => pet.ownerId.eq(ownerId))
    .all();

  return pets;
}