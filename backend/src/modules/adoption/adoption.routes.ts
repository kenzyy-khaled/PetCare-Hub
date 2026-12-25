import { Router } from 'express';
import { authenticateToken, authorizeRoles } from '../auth/auth.middleware.js';
import {
  createListingController,
  deleteListingController,
  getListingByIdController,
  getMyApplicationsController,
  listAllApplicationsController,
  listListingsController,
  listShelterListingsController,
  respondToApplicationController,
  submitApplicationController,
  updateApplicationStatusController,
  updateListingController,
} from './adoption.controller.js';

const router = Router();

// Adoption listings
router.get('/listings', listListingsController);
router.get(
  '/shelter/listings',
  authenticateToken,
  authorizeRoles('SHELTER_STAFF', 'ADMINISTRATOR'),
  listShelterListingsController
);
router.get('/listings/:id', getListingByIdController);
router.post(
  '/listings',
  authenticateToken,
  authorizeRoles('SHELTER_STAFF', 'ADMINISTRATOR'),
  createListingController
);
router.put(
  '/listings/:id',
  authenticateToken,
  authorizeRoles('SHELTER_STAFF', 'ADMINISTRATOR'),
  updateListingController
);
router.delete(
  '/listings/:id',
  authenticateToken,
  authorizeRoles('SHELTER_STAFF', 'ADMINISTRATOR'),
  deleteListingController
);

// Adoption applications
router.post(
  '/applications',
  authenticateToken,
  authorizeRoles('PET_OWNER'),
  submitApplicationController
);
router.get(
  '/applications/my',
  authenticateToken,
  authorizeRoles('PET_OWNER'),
  getMyApplicationsController
);
router.patch(
  '/applications/:id/confirm',
  authenticateToken,
  authorizeRoles('PET_OWNER'),
  respondToApplicationController
);
router.get(
  '/applications',
  authenticateToken,
  authorizeRoles('SHELTER_STAFF', 'ADMINISTRATOR'),
  listAllApplicationsController
);
router.patch(
  '/applications/:id/status',
  authenticateToken,
  authorizeRoles('SHELTER_STAFF', 'ADMINISTRATOR'),
  updateApplicationStatusController
);

export default router;
