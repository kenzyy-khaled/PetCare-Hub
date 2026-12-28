import type { Request, Response } from 'express';
import type { AuthRequest } from '../auth/auth.middleware.js';
import {
  handleRouteError,
  parsePositiveInt,
} from '../../utils/http.js';
import {
  createProviderService,
  createServiceBooking,
  deleteProviderService,
  listMyServiceBookings,
  listProviderBookings,
  listProviderServices,
  listPublicServices,
  respondToServiceBookingByOwner,
  updateProviderService,
  updateServiceBookingStatusByProvider,
} from './services.service.js';

export async function listPublicServicesController(req: Request, res: Response) {
  try {
    const services = await listPublicServices({
      category:
        typeof req.query.category === 'string' ? req.query.category : undefined,
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
    });
    return res.status(200).json({ count: services.length, services });
  } catch (error) {
    return handleRouteError(
      res,
      error,
      'Failed to load services',
      'List public services error:'
    );
  }
}

export async function listMyServicesController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user!;
    const services = await listProviderServices(user.userId, user.role);
    return res.status(200).json({ count: services.length, services });
  } catch (error) {
    return handleRouteError(
      res,
      error,
      'Failed to load provider services',
      'List provider services error:'
    );
  }
}

export async function createServiceController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user!;
    const service = await createProviderService(user.userId, req.body ?? {});
    return res.status(201).json({
      message: 'Service created successfully',
      service,
    });
  } catch (error) {
    return handleRouteError(
      res,
      error,
      'Failed to create service',
      'Create service error:'
    );
  }
}

export async function updateServiceController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user!;
    const id = parsePositiveInt(req.params.id, 'service ID');
    const service = await updateProviderService(
      id,
      user.userId,
      user.role,
      req.body ?? {}
    );
    return res.status(200).json({
      message: 'Service updated successfully',
      service,
    });
  } catch (error) {
    return handleRouteError(
      res,
      error,
      'Failed to update service',
      'Update service error:'
    );
  }
}

export async function deleteServiceController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user!;
    const id = parsePositiveInt(req.params.id, 'service ID');
    const service = await deleteProviderService(id, user.userId, user.role);
    return res.status(200).json({
      message: 'Service deleted successfully',
      service,
    });
  } catch (error) {
    return handleRouteError(
      res,
      error,
      'Failed to delete service',
      'Delete service error:'
    );
  }
}

export async function createServiceBookingController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user!;
    const serviceId = parsePositiveInt(req.body?.serviceId, 'serviceId');
    const petId =
      req.body?.petId !== undefined && req.body?.petId !== '' && req.body?.petId !== null
        ? parsePositiveInt(req.body.petId, 'petId')
        : undefined;

    const booking = await createServiceBooking(user.userId, {
      serviceId,
      requestedDate: req.body?.requestedDate,
      petId,
      notes: req.body?.notes,
    });

    return res.status(201).json({
      message: 'Service booking submitted successfully',
      booking,
    });
  } catch (error) {
    return handleRouteError(
      res,
      error,
      'Failed to book service',
      'Create service booking error:'
    );
  }
}

export async function listMyServiceBookingsController(
  req: Request,
  res: Response
) {
  try {
    const user = (req as AuthRequest).user!;
    const bookings = await listMyServiceBookings(user.userId);
    return res.status(200).json({ count: bookings.length, bookings });
  } catch (error) {
    return handleRouteError(
      res,
      error,
      'Failed to load your service bookings',
      'List owner service bookings error:'
    );
  }
}

export async function listProviderBookingsController(
  req: Request,
  res: Response
) {
  try {
    const user = (req as AuthRequest).user!;
    const result = await listProviderBookings(user.userId, user.role);
    return res.status(200).json({
      count: result.bookings.length,
      ...result,
    });
  } catch (error) {
    return handleRouteError(
      res,
      error,
      'Failed to load provider bookings',
      'List provider bookings error:'
    );
  }
}

export async function updateBookingStatusController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user!;
    const id = parsePositiveInt(req.params.id, 'booking ID');
    const booking = await updateServiceBookingStatusByProvider(
      id,
      user.userId,
      user.role,
      {
        status: req.body?.status,
        proposedDate: req.body?.proposedDate,
      }
    );
    return res.status(200).json({
      message: 'Service booking updated successfully',
      booking,
    });
  } catch (error) {
    return handleRouteError(
      res,
      error,
      'Failed to update service booking',
      'Update service booking error:'
    );
  }
}

export async function respondBookingController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user!;
    const id = parsePositiveInt(req.params.id, 'booking ID');
    const booking = await respondToServiceBookingByOwner(
      id,
      user.userId,
      req.body?.action
    );
    return res.status(200).json({
      message: 'Service booking updated successfully',
      booking,
    });
  } catch (error) {
    return handleRouteError(
      res,
      error,
      'Failed to respond to service booking',
      'Respond service booking error:'
    );
  }
}
