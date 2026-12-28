
import { Router } from 'express';

import {
  addPet,
  getPets,
  getPatientsController,
  getPetByIdController,
  updatePetController,
  deletePetController,
} from './pets.controller.js';

import {
  authenticateToken,
  authorizeRoles,
} from '../auth/auth.middleware.js';

const router = Router();

// Add a pet
router.post(
  '/',
  authenticateToken,
  authorizeRoles('PET_OWNER'),
  addPet
);

// Get all pets
router.get(
  '/',
  authenticateToken,
  authorizeRoles('PET_OWNER'),
  getPets
);

// Get all patient pets for Veterinarian / Administrator (before /:id!)
router.get(
  '/patients',
  authenticateToken,
  authorizeRoles('VETERINARIAN', 'ADMINISTRATOR'),
  getPatientsController
);

// Get a specific pet
router.get(
  '/:id',
  authenticateToken,
  authorizeRoles('PET_OWNER'),
  getPetByIdController
);

// Update a specific pet
router.put(
  '/:id',
  authenticateToken,
  authorizeRoles('PET_OWNER'),
  updatePetController
);

// Delete a specific pet
router.delete(
  '/:id',
  authenticateToken,
  authorizeRoles('PET_OWNER'),
  deletePetController
);

export default router;
