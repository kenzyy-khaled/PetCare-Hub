import { Router } from 'express';
import {
  authenticateToken,
  authorizeRoles,
} from '../auth/auth.middleware.js';
import {
  createServiceBookingController,
  createServiceController,
  deleteServiceController,
  listMyServiceBookingsController,
  listMyServicesController,
  listProviderBookingsController,
  listPublicServicesController,
  respondBookingController,
  updateBookingStatusController,
  updateServiceController,
} from './services.controller.js';

const router = Router();

// Bookings routes registered BEFORE /:id to prevent param shadowing
router.post(
  '/bookings',
  authenticateToken,
  authorizeRoles('PET_OWNER'),
  createServiceBookingController
);

router.get(
  '/bookings/my',
  authenticateToken,
  authorizeRoles('PET_OWNER'),
  listMyServiceBookingsController
);

router.get(
  '/bookings/provider',
  authenticateToken,
  authorizeRoles('SERVICE_PROVIDER', 'ADMINISTRATOR'),
  listProviderBookingsController
);

router.patch(
  '/bookings/:id/status',
  authenticateToken,
  authorizeRoles('SERVICE_PROVIDER', 'ADMINISTRATOR'),
  updateBookingStatusController
);

router.patch(
  '/bookings/:id/respond',
  authenticateToken,
  authorizeRoles('PET_OWNER'),
  respondBookingController
);

// Public catalog & Provider service management
router.get('/', listPublicServicesController);

router.get(
  '/my',
  authenticateToken,
  authorizeRoles('SERVICE_PROVIDER', 'ADMINISTRATOR'),
  listMyServicesController
);

router.post(
  '/',
  authenticateToken,
  authorizeRoles('SERVICE_PROVIDER', 'ADMINISTRATOR'),
  createServiceController
);

router.put(
  '/:id',
  authenticateToken,
  authorizeRoles('SERVICE_PROVIDER', 'ADMINISTRATOR'),
  updateServiceController
);

router.delete(
  '/:id',
  authenticateToken,
  authorizeRoles('SERVICE_PROVIDER', 'ADMINISTRATOR'),
  deleteServiceController
);

export default router;
