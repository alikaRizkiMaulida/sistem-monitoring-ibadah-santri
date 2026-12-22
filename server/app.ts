import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import { buildApiRouter } from './routes.ts';

/**
 * Membangun instance Express untuk seluruh rute /api/*
 * Digunakan baik oleh server lokal/Cloud Run (server.ts)
 * maupun Vercel Serverless Function (api/index.js).
 */
export function createApiApp(): Express {
  const app = express();
  const jsonParser = express.json({ limit: '1mb' });

  app.set('trust proxy', 1);

  // Hindari hang jika runtime serverless (Vercel) sudah mem-parsing req.body
  app.use((req, res, next) => {
    if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
      next();
      return;
    }
    jsonParser(req, res, next);
  });

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use('/api', buildApiRouter());

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Endpoint API tidak ditemukan.' });
  });

  // Handler error JSON agar tidak pernah mengembalikan HTML error page mentah
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('API Error:', err);
    if (res.headersSent) return;
    res.status(500).json({ error: 'Terjadi kesalahan internal pada server API.' });
  });

  return app;
}
