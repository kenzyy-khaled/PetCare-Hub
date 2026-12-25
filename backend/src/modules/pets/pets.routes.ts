import { Router } from 'express';
import { addPet, getPets } from './pets.controller.js';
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

// Get all pets of the logged-in owner
router.get(
  '/',
  authenticateToken,
  authorizeRoles('PET_OWNER'),
  getPets
);

export default router;