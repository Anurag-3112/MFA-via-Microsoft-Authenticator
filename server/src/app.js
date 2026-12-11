import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import mfaRoutes from './routes/mfa.js';
import { connectDB, isDbConnected } from './config/db.js';

export function createApp() {
  const app = express();

  const allowedOrigin =
    process.env.CLIENT_URL || 'http://localhost:5173';

  app.use(
    cors({
      origin: allowedOrigin,
      credentials: true,
    })
  );

  app.use(express.json());

  app.get('/', (_req, res) => {
    res.status(200).json({
      ok: true,
      message: 'MFA Backend is running',
    });
  });

  app.use('/api', async (_req, res, next) => {
    const connected = await connectDB();

    if (!connected) {
      return res.status(503).json({
        ok: false,
        database: 'disconnected',
        message: 'Database connection unavailable.',
      });
    }

    next();
  });

  app.get('/api/health', (_req, res) => {
    const connected = isDbConnected();

    res.status(connected ? 200 : 503).json({
      ok: connected,
      database: connected ? 'connected' : 'disconnected',
      message: connected
        ? 'Server and MongoDB ready'
        : 'Database connection unavailable.',
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/mfa', mfaRoutes);

  app.use((_req, res) => {
    res.status(404).json({
      error: 'API route not found.',
    });
  });

  app.use((err, _req, res, _next) => {
    console.error('[server] Unhandled error:', err);

    res.status(500).json({
      error: 'Internal server error.',
    });
  });

  return app;
}

export default createApp();