import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createIntakeRateLimiter } from './src/lib/intake-rate-limit.ts';
import { executeIntake } from './src/lib/intake-server.ts';

export async function createServerApp() {
  const app = express();
  const limiter = createIntakeRateLimiter();

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '16kb' }));

  app.use(
    (err: unknown, _req: Request, res: Response, next: NextFunction): void => {
      if (err instanceof SyntaxError && 'body' in err) {
        res.status(400).json({
          error: 'Invalid JSON request payload. Please use the manual form.',
          code: 'invalid_request_json',
          fallbackToManual: true,
        });
        return;
      }
      next(err);
    },
  );

  app.post('/api/intake', async (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const result = await executeIntake({
      body: req.body,
      clientIp,
      apiKey: process.env.GEMINI_API_KEY,
      limiter,
    });

    if (result.status !== 200 && result.headers) {
      for (const [headerName, headerValue] of Object.entries(result.headers)) {
        res.setHeader(headerName, headerValue);
      }
    }

    res.status(result.status).json(result.body);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(import.meta.dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  return app;
}

const isMainEntry =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMainEntry) {
  const port = Number(process.env.PORT) || 3000;
  createServerApp()
    .then((app) => {
      app.listen(port, '0.0.0.0', () => {
        console.log(`TokenLedger server listening on http://0.0.0.0:${port}`);
      });
    })
    .catch((err) => {
      console.error('Failed to start TokenLedger server:', err);
      process.exit(1);
    });
}
