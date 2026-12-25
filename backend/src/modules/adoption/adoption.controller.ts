import type { Request, Response } from 'express';
import type { AuthRequest } from '../auth/auth.middleware.js';
import { handleRouteError, parsePositiveInt } from '../../utils/http.js';
import {
  createAdoptionListing,
  deleteAdoptionListing,
  getAdoptionListingById,
  getAllAdoptionApplications,
  getMyAdoptionApplications,
  listPublicAdoptionListings,
  listShelterAdoptionListings,
  respondToAdoptionApplication,
  submitAdoptionApplication,
  updateAdoptionApplicationStatus,
  updateAdoptionListing,
} from './adoption.service.js';

export async function listListingsController(req: Request, res: Response) {
  try {
    const species = typeof req.query.species === 'string' ? req.query.species : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;

    const listings = await listPublicAdoptionListings({ species, search, status });

    return res.status(200).json({
      message: 'Adoption listings retrieved successfully',
      count: listings.length,
      listings,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to retrieve adoption listings', 'List adoption listings error:');
  }
}

export async function listShelterListingsController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user;
    if (!user) return res.status(401).json({ message: 'Authentication required' });

    const listings = await listShelterAdoptionListings(user.userId, user.role);

    return res.status(200).json({
      message: 'Shelter adoption listings retrieved successfully',
      count: listings.length,
      listings,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to retrieve shelter listings', 'List shelter listings error:');
  }
}

export async function getListingByIdController(req: Request, res: Response) {
  try {
    const id = parsePositiveInt(req.params.id, 'listing ID');
    const listing = await getAdoptionListingById(id);

    return res.status(200).json({
      message: 'Adoption listing retrieved successfully',
      listing,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to retrieve adoption listing', 'Get adoption listing error:');
  }
}

export async function createListingController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user;
    if (!user) return res.status(401).json({ message: 'Authentication required' });

    const listing = await createAdoptionListing(user.userId, req.body);

    return res.status(201).json({
      message: 'Adoption listing created successfully',
      listing,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to create adoption listing', 'Create adoption listing error:');
  }
}

export async function updateListingController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user;
    if (!user) return res.status(401).json({ message: 'Authentication required' });

    const id = parsePositiveInt(req.params.id, 'listing ID');
    const listing = await updateAdoptionListing(id, user.userId, user.role, req.body);

    return res.status(200).json({
      message: 'Adoption listing updated successfully',
      listing,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to update adoption listing', 'Update adoption listing error:');
  }
}

export async function deleteListingController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user;
    if (!user) return res.status(401).json({ message: 'Authentication required' });

    const id = parsePositiveInt(req.params.id, 'listing ID');
    const listing = await deleteAdoptionListing(id, user.userId, user.role);

    return res.status(200).json({
      message: 'Adoption listing deleted successfully',
      listing,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to delete adoption listing', 'Delete adoption listing error:');
  }
}

export async function submitApplicationController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user;
    if (!user) return res.status(401).json({ message: 'Authentication required' });

    const listingId = parsePositiveInt(req.body.listingId, 'listing ID');
    const application = await submitAdoptionApplication(user.userId, {
      ...req.body,
      listingId,
    });

    return res.status(201).json({
      message: 'Adoption application submitted successfully',
      application,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to submit adoption application', 'Submit adoption application error:');
  }
}

export async function getMyApplicationsController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user;
    if (!user) return res.status(401).json({ message: 'Authentication required' });

    const applications = await getMyAdoptionApplications(user.userId);

    return res.status(200).json({
      message: 'Adoption applications retrieved successfully',
      count: applications.length,
      applications,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to retrieve your adoption applications', 'Get my adoption applications error:');
  }
}

export async function listAllApplicationsController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user;
    if (!user) return res.status(401).json({ message: 'Authentication required' });

    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const listingId =
      req.query.listingId !== undefined
        ? parsePositiveInt(req.query.listingId, 'listing ID')
        : undefined;

    const applications = await getAllAdoptionApplications(user.userId, user.role, {
      status,
      listingId,
    });

    return res.status(200).json({
      message: 'Adoption applications retrieved successfully',
      count: applications.length,
      applications,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to retrieve adoption applications', 'List adoption applications error:');
  }
}

export async function updateApplicationStatusController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user;
    if (!user) return res.status(401).json({ message: 'Authentication required' });

    const applicationId = parsePositiveInt(req.params.id, 'application ID');
    const application = await updateAdoptionApplicationStatus(
      applicationId,
      user.userId,
      user.role,
      {
        status: req.body.status,
        reviewNotes: req.body.reviewNotes,
        proposedCollectionDate: req.body.proposedCollectionDate,
      }
    );

    return res.status(200).json({
      message: 'Adoption application status updated successfully',
      application,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to update adoption application status', 'Update adoption application status error:');
  }
}

export async function respondToApplicationController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user;
    if (!user) return res.status(401).json({ message: 'Authentication required' });

    const applicationId = parsePositiveInt(req.params.id, 'application ID');
    const action = req.body.action;
    if (action !== 'CONFIRM' && action !== 'CANCEL') {
      return res.status(400).json({ message: 'Action must be CONFIRM or CANCEL' });
    }
    const application = await respondToAdoptionApplication(applicationId, user.userId, action);

    return res.status(200).json({
      message: 'Adoption application updated successfully',
      application,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to update adoption application', 'Respond to adoption application error:');
  }
}
