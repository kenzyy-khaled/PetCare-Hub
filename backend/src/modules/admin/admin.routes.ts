import { Router } from 'express';
import { authenticateToken, authorizeRoles } from '../auth/auth.middleware.js';
import {
  broadcastNotificationController,
  getAdminOverviewController,
  getModerationQueueController,
  listUsersController,
  moderateListingController,
  moderateProductController,
  updateUserRoleController,
  updateUserStatusController,
} from './admin.controller.js';

const router = Router();

router.use(authenticateToken, authorizeRoles('ADMINISTRATOR'));

router.get('/test', (_req, res) => {
  res.json({ message: 'Welcome Administrator' });
});
router.get('/overview', getAdminOverviewController);
router.get('/users', listUsersController);
router.patch('/users/:id/status', updateUserStatusController);
router.patch('/users/:id/role', updateUserRoleController);
router.get('/moderation', getModerationQueueController);
router.patch('/moderation/listings/:id', moderateListingController);
router.patch('/moderation/products/:id', moderateProductController);
router.post('/notifications/broadcast', broadcastNotificationController);

export default router;
