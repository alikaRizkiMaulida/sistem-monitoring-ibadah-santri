import express, { type Express } from 'express';
import { buildApiRouter } from './routes.ts';

/**
 * Membangun instance Express untuk seluruh rute /api/*
 * Digunakan baik oleh server lokal/Cloud Run (server.ts)
 * maupun Vercel Serverless Function (api/index.js).
 */
export function createApiApp(): Express {
  const app = express();

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use('/api', buildApiRouter());

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Endpoint API tidak ditemukan.' });
  });

  return app;
}
