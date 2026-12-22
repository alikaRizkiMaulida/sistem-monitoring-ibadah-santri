import type { Request, Response } from 'express';
import { createApiApp } from './app.ts';

const app = createApiApp();

/**
 * Vercel Serverless Function handler (/api/index.js).
 * Mendukung pemanggilan langsung (/api/...) maupun hasil rewrite Vercel.
 */
export default function handler(req: Request, res: Response) {
  try {
    const currentUrl = req.url || '/';

    // Normalisasi bila URL direwrite dengan query parameter __path
    const urlObj = new URL(currentUrl, 'http://localhost');
    const rewrittenPath = urlObj.searchParams.get('__path');
    if (rewrittenPath !== null) {
      urlObj.searchParams.delete('__path');
      const cleanPath = rewrittenPath.replace(/^\/+/, '');
      const qs = urlObj.searchParams.toString();
      req.url = `/api/${cleanPath}${qs ? `?${qs}` : ''}`;
    } else if (!currentUrl.startsWith('/api')) {
      req.url = `/api${currentUrl.startsWith('/') ? '' : '/'}${currentUrl}`;
    }

    return app(req, res);
  } catch (err) {
    console.error('Vercel handler error:', err);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Gagal memproses permintaan API di serverless handler.' }));
    }
  }
}
