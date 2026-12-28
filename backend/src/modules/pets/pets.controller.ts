
import type { Request, Response } from 'express';
import type { AuthRequest } from '../auth/auth.middleware.js';

import {
  createPet,
  getMyPets,
  getAllPatientPets,
  getPetById,
  updatePet,
  deletePet,
} from './pets.service.js';

// Add a new pet
export async function addPet(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user;

    if (!user) {
      return res.status(401).json({
        message: 'Authentication required',
      });
    }

    const pet = await createPet(user.userId, req.body);

    return res.status(201).json({
      message: 'Pet created successfully',
      pet,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to create pet';

    return res.status(400).json({ message });
  }
}

// Get all pets belonging to the logged-in owner
export async function getPets(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user;

    if (!user) {
      return res.status(401).json({
        message: 'Authentication required',
      });
    }

    const pets = await getMyPets(user.userId);

    return res.status(200).json({
      message: 'Pets retrieved successfully',
      count: pets.length,
      pets,
    });
  } catch (error) {
    console.error('Get pets error:', error);

    return res.status(500).json({
      message: 'Failed to retrieve pets',
    });
  }
}

// Get all patient pets (Veterinarian / Admin)
export async function getPatientsController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user;
    if (!user) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const pets = await getAllPatientPets();
    return res.status(200).json({
      message: 'Patients retrieved successfully',
      count: pets.length,
      pets,
    });
  } catch (error) {
    console.error('Get patients error:', error);
    return res.status(500).json({
      message: 'Failed to retrieve patients',
    });
  }
}

// Get a specific pet by ID
export async function getPetByIdController(
  req: Request,
  res: Response
) {
  try {
    const user = (req as AuthRequest).user;

    if (!user) {
      return res.status(401).json({
        message: 'Authentication required',
      });
    }

    const petId = Number(req.params.id);

    if (!Number.isInteger(petId) || petId <= 0) {
      return res.status(400).json({
        message: 'Invalid pet ID',
      });
    }

    const pet = await getPetById(petId, user.userId);

    if (!pet) {
      return res.status(404).json({
        message: 'Pet not found',
      });
    }

    return res.status(200).json({
      message: 'Pet retrieved successfully',
      pet,
    });
  } catch (error) {
    console.error('Get pet error:', error);

    return res.status(500).json({
      message: 'Failed to retrieve pet',
    });
  }
}

// Update a specific pet
export async function updatePetController(
  req: Request,
  res: Response
) {
  try {
    const user = (req as AuthRequest).user;

    if (!user) {
      return res.status(401).json({
        message: 'Authentication required',
      });
    }

    const petId = Number(req.params.id);

    if (!Number.isInteger(petId) || petId <= 0) {
      return res.status(400).json({
        message: 'Invalid pet ID',
      });
    }

    const pet = await updatePet(
      petId,
      user.userId,
      req.body
    );

    if (!pet) {
      return res.status(404).json({
        message: 'Pet not found',
      });
    }

    return res.status(200).json({
      message: 'Pet updated successfully',
      pet,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'Failed to update pet';

    return res.status(400).json({ message });
  }
}
// Delete a specific pet
export async function deletePetController(
  req: Request,
  res: Response
) {
  try {
    const user = (req as AuthRequest).user;

    if (!user) {
      return res.status(401).json({
        message: 'Authentication required',
      });
    }

    const petId = Number(req.params.id);

    if (!Number.isInteger(petId) || petId <= 0) {
      return res.status(400).json({
        message: 'Invalid pet ID',
      });
    }

    const pet = await deletePet(petId, user.userId);

    if (!pet) {
      return res.status(404).json({
        message: 'Pet not found',
      });
    }

    return res.status(200).json({
      message: 'Pet deleted successfully',
      pet,
    });
  } catch (error) {
    console.error('Delete pet error:', error);

    return res.status(500).json({
      message: 'Failed to delete pet',
    });
  }
}
