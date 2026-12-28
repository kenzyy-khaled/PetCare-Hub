import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { db } from './prisma/db.js';

import authRoutes from './modules/auth/auth.routes.js';
import petsRoutes from './modules/pets/pets.routes.js';
import medicalRecordsRoutes from './modules/medical-records/medical-records.routes.js';
import notificationsRoutes from './modules/notifications/notifications.routes.js';
import adoptionRoutes from './modules/adoption/adoption.routes.js';
import marketplaceRoutes from './modules/marketplace/marketplace.routes.js';
import cartRoutes from './modules/cart/cart.routes.js';
import ordersRoutes from './modules/orders/orders.routes.js';
import paymentsRoutes from './modules/payments/payments.routes.js';
import adminRoutes from './modules/admin/admin.routes.js';
import appointmentsRoutes from './modules/appointments/appointments.routes.js';
import servicesRoutes from './modules/services/services.routes.js';

import {
  authenticateToken,
} from './modules/auth/auth.middleware.js';

const configuredOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const LOCAL_DEV_ORIGIN_RE = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) {
          callback(null, true);
          return;
        }
        const isConfigured = configuredOrigins.includes(origin);
        const isLocalDev =
          process.env.NODE_ENV !== 'production' &&
          LOCAL_DEV_ORIGIN_RE.test(origin);
        callback(null, isConfigured || isLocalDev);
      },
    })
  );

  app.use(express.json({ limit: '2mb' }));

  app.use('/api/auth', authRoutes);
  app.use('/api/pets', petsRoutes);
  app.use('/api/medical-records', medicalRecordsRoutes);
  app.use('/api/notifications', notificationsRoutes);
  app.use('/api/adoption', adoptionRoutes);
  app.use('/api/marketplace', marketplaceRoutes);
  app.use('/api/cart', cartRoutes);
  app.use('/api/orders', ordersRoutes);
  app.use('/api/payments', paymentsRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/appointments', appointmentsRoutes);
  app.use('/api/services', servicesRoutes);

  // Protected route: any authenticated user
  app.get('/api/protected', authenticateToken, (req, res) => {
    res.json({
      message: 'Access granted',
      user: (req as any).user,
    });
  });

  app.get('/api/health', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      message: 'PetCare Hub API is running',
    });
  });

  // Database connection test
  app.get('/api/health/database', async (_req, res) => {
    try {
      await db.orm.public.User.first();

      res.status(200).json({
        status: 'ok',
        database: 'connected',
      });
    } catch (error) {
      console.error('Database health check failed:', error);

      res.status(503).json({
        status: 'error',
        database: 'disconnected',
      });
    }
  });

  return app;
}
