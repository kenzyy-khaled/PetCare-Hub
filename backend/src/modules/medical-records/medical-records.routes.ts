
import { Router } from 'express';

import {
  addMedicalRecord,
  getPetMedicalRecordsController,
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

// Pet owner gets all medical records for their pet
router.get(
  '/pet/:petId',
  authenticateToken,
  authorizeRoles('PET_OWNER'),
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
