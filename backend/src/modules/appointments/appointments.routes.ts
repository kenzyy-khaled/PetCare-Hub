import { Router } from 'express';
import {
  authenticateToken,
  authorizeRoles,
} from '../auth/auth.middleware.js';
import {
  createAppointmentController,
  getAvailabilityController,
  listMyAppointmentsController,
  listVetAppointmentsController,
  respondAppointmentController,
  updateAppointmentStatusController,
  updateAvailabilityController,
} from './appointments.controller.js';

const router = Router();

router.get('/availability', authenticateToken, getAvailabilityController);

router.put(
  '/availability',
  authenticateToken,
  authorizeRoles('VETERINARIAN', 'ADMINISTRATOR'),
  updateAvailabilityController
);

router.post(
  '/',
  authenticateToken,
  authorizeRoles('PET_OWNER'),
  createAppointmentController
);

router.get(
  '/my',
  authenticateToken,
  authorizeRoles('PET_OWNER'),
  listMyAppointmentsController
);

router.get(
  '/vet',
  authenticateToken,
  authorizeRoles('VETERINARIAN', 'ADMINISTRATOR'),
  listVetAppointmentsController
);

router.patch(
  '/:id/status',
  authenticateToken,
  authorizeRoles('VETERINARIAN', 'ADMINISTRATOR'),
  updateAppointmentStatusController
);

router.patch(
  '/:id/respond',
  authenticateToken,
  authorizeRoles('PET_OWNER'),
  respondAppointmentController
);

export default router;
