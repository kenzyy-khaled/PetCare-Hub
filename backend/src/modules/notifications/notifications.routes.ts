import { Router } from 'express';
import { authenticateToken } from '../auth/auth.middleware.js';
import {
  deleteNotificationController,
  listNotificationsController,
  markAllNotificationsReadController,
  markNotificationReadController,
} from './notifications.controller.js';

const router = Router();

router.get('/', authenticateToken, listNotificationsController);
router.patch('/read-all', authenticateToken, markAllNotificationsReadController);
router.patch('/:id/read', authenticateToken, markNotificationReadController);
router.delete('/:id', authenticateToken, deleteNotificationController);

export default router;
