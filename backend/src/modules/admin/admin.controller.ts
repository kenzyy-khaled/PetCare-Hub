import type { Request, Response } from 'express';
import type { AuthRequest } from '../auth/auth.middleware.js';
import { handleRouteError, parsePositiveInt } from '../../utils/http.js';
import {
  broadcastAdminNotification,
  getAdminOverview,
  getModerationQueue,
  listUsersForAdmin,
  moderateListingByAdmin,
  moderateProductByAdmin,
  updateUserRoleByAdmin,
  updateUserStatusByAdmin,
} from './admin.service.js';

export async function getAdminOverviewController(_req: Request, res: Response) {
  try {
    const stats = await getAdminOverview();
    return res.status(200).json({
      message: 'Admin overview retrieved successfully',
      stats,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to retrieve admin overview', 'Admin overview error:');
  }
}

export async function listUsersController(req: Request, res: Response) {
  try {
    const role = typeof req.query.role === 'string' ? req.query.role : undefined;
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;

    const users = await listUsersForAdmin({ role, status, search });
    return res.status(200).json({
      message: 'Users retrieved successfully',
      count: users.length,
      users,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to retrieve users', 'Admin list users error:');
  }
}

export async function updateUserStatusController(req: Request, res: Response) {
  try {
    const admin = (req as AuthRequest).user;
    if (!admin) return res.status(401).json({ message: 'Authentication required' });

    const userId = parsePositiveInt(req.params.id, 'user ID');
    const user = await updateUserStatusByAdmin(admin.userId, userId, req.body.status);

    return res.status(200).json({
      message: 'User status updated successfully',
      user,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to update user status', 'Admin update user status error:');
  }
}

export async function updateUserRoleController(req: Request, res: Response) {
  try {
    const admin = (req as AuthRequest).user;
    if (!admin) return res.status(401).json({ message: 'Authentication required' });

    const userId = parsePositiveInt(req.params.id, 'user ID');
    const user = await updateUserRoleByAdmin(admin.userId, userId, req.body.role);

    return res.status(200).json({
      message: 'User role updated successfully',
      user,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to update user role', 'Admin update user role error:');
  }
}

export async function getModerationQueueController(_req: Request, res: Response) {
  try {
    const queue = await getModerationQueue();
    return res.status(200).json({
      message: 'Moderation queue retrieved successfully',
      ...queue,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to retrieve moderation queue', 'Admin moderation queue error:');
  }
}

export async function moderateListingController(req: Request, res: Response) {
  try {
    const listingId = parsePositiveInt(req.params.id, 'listing ID');
    const listing = await moderateListingByAdmin(listingId, req.body.status);

    return res.status(200).json({
      message: 'Adoption listing moderated successfully',
      listing,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to moderate adoption listing', 'Admin moderate listing error:');
  }
}

export async function moderateProductController(req: Request, res: Response) {
  try {
    const productId = parsePositiveInt(req.params.id, 'product ID');
    const product = await moderateProductByAdmin(productId, req.body.isApproved);

    return res.status(200).json({
      message: 'Product moderation updated successfully',
      product,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to moderate product', 'Admin moderate product error:');
  }
}

export async function broadcastNotificationController(req: Request, res: Response) {
  try {
    const userId =
      req.body.userId !== undefined
        ? parsePositiveInt(req.body.userId, 'user ID')
        : undefined;

    const result = await broadcastAdminNotification({
      userId,
      role: req.body.role,
      title: req.body.title,
      message: req.body.message,
      link: req.body.link,
    });

    return res.status(201).json({
      message: 'Notification broadcast sent successfully',
      ...result,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to broadcast notification', 'Admin broadcast error:');
  }
}
