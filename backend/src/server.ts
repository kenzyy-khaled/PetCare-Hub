import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { db } from './prisma/db.js';
import authRoutes from './modules/auth/auth.routes.js';
import { authenticateToken } from './modules/auth/auth.middleware.js';

const app = express();

app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
}));

app.use(express.json({ limit: '1mb' }));
app.use('/api/auth', authRoutes);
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

const PORT = Number(process.env.PORT) || 5000;

app.listen(PORT, () => {
  console.log(`PetCare Hub API running on http://localhost:${PORT}`);
});