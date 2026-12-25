import type { Request, Response } from 'express';
import type { AuthRequest } from '../auth/auth.middleware.js';
import { handleRouteError, parsePositiveInt } from '../../utils/http.js';
import {
  deleteNotification,
  getUserNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from './notifications.service.js';

export async function listNotificationsController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user;
    if (!user) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const unreadOnly = req.query.unreadOnly === 'true';
    const result = await getUserNotifications(user.userId, unreadOnly);

    return res.status(200).json({
      message: 'Notifications retrieved successfully',
      count: result.notifications.length,
      unreadCount: result.unreadCount,
      notifications: result.notifications,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to retrieve notifications', 'List notifications error:');
  }
}

export async function markNotificationReadController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user;
    if (!user) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const notificationId = parsePositiveInt(req.params.id, 'notification ID');
    const notification = await markNotificationRead(notificationId, user.userId);

    return res.status(200).json({
      message: 'Notification marked as read',
      notification,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to mark notification as read', 'Mark notification read error:');
  }
}

export async function markAllNotificationsReadController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user;
    if (!user) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const result = await markAllNotificationsRead(user.userId);

    return res.status(200).json({
      message: 'All notifications marked as read',
      updatedCount: result.updatedCount,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to mark all notifications as read', 'Mark all notifications read error:');
  }
}

export async function deleteNotificationController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user;
    if (!user) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const notificationId = parsePositiveInt(req.params.id, 'notification ID');
    const notification = await deleteNotification(notificationId, user.userId);

    return res.status(200).json({
      message: 'Notification deleted successfully',
      notification,
    });
  } catch (error) {
    return handleRouteError(res, error, 'Failed to delete notification', 'Delete notification error:');
  }
}
