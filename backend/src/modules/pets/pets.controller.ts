import type { Response } from 'express';
import type { AuthRequest } from '../auth/auth.middleware.js';
import { createPet, getMyPets } from './pets.service.js';

// Add a new pet
export async function addPet(req: AuthRequest, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({
        message: 'Authentication required',
      });
    }

    const pet = await createPet(req.user.userId, req.body);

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
export async function getPets(req: AuthRequest, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({
        message: 'Authentication required',
      });
    }

    const pets = await getMyPets(req.user.userId);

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