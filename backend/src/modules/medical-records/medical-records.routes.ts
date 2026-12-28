
import { Router } from 'express';

import {
  addMedicalRecord,
  getPetMedicalRecordsController,
  getVetMedicalRecordsController,
  getMedicalRecordByIdController,
} from './medical-records.controller.js';

import {
  authenticateToken,
  authorizeRoles,
} from '../auth/auth.middleware.js';

const router = Router();

// Veterinarian creates a medical record
router.post(
  '/',
  authenticateToken,
  authorizeRoles('VETERINARIAN'),
  addMedicalRecord
);

// Veterinarian / Admin gets authored medical records (before /:id!)
router.get(
  '/vet',
  authenticateToken,
  authorizeRoles('VETERINARIAN', 'ADMINISTRATOR'),
  getVetMedicalRecordsController
);

// Pet owner (own pet) or Veterinarian/Admin gets all medical records for a pet
router.get(
  '/pet/:petId',
  authenticateToken,
  authorizeRoles('PET_OWNER', 'VETERINARIAN', 'ADMINISTRATOR'),
  getPetMedicalRecordsController
);

// Pet owner gets one medical record
router.get(
  '/:id',
  authenticateToken,
  authorizeRoles('PET_OWNER'),
  getMedicalRecordByIdController
);

export default router;
