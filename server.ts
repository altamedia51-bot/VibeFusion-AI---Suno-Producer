import express, { Request, Response } from 'express';
import path from 'path';
import { executeMusicFusion, BackendError } from './services/fusionBackend.js';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Health check endpoint
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok' });
  });

  // Music fusion generation endpoint
  app.post('/api/music-fusion', async (req: Request, res: Response) => {
    try {
      const customKeyHeader = req.headers['x-gemini-api-key'];
      const apiKey =
        typeof customKeyHeader === 'string' && customKeyHeader.trim()
          ? customKeyHeader.trim()
          : typeof req.body?.apiKey === 'string' && req.body.apiKey.trim()
          ? req.body.apiKey.trim()
          : undefined;

      const result = await executeMusicFusion({
        ...req.body,
        apiKey,
      });
      res.json(result);
    } catch (err: unknown) {
      console.error('Error generating music fusion:', err);
      if (err instanceof BackendError) {
        res.status(err.statusCode).json({
          error: err.message,
          retryAfter: err.retryAfter,
        });
        return;
      }

      const message = err instanceof Error ? err.message : 'An error occurred processing the music fusion';
      res.status(500).json({ error: message });
    }
  });

  // Vite middleware in dev or static files in prod
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*all', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
