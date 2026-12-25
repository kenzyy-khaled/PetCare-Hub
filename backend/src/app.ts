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

import {
  authenticateToken,
  authorizeRoles,
} from './modules/auth/auth.middleware.js';

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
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

  // Protected route: any authenticated user
  app.get('/api/protected', authenticateToken, (req, res) => {
    res.json({
      message: 'Access granted',
      user: (req as any).user,
    });
  });

  // Admin-only route
  app.get(
    '/api/admin/test',
    authenticateToken,
    authorizeRoles('ADMINISTRATOR'),
    (_req, res) => {
      res.json({
        message: 'Welcome Administrator',
      });
    }
  );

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
