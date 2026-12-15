import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import { registerHooks, stripTypeScriptTypes } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createIntakeRateLimiter } from './src/lib/intake-rate-limit.ts';
import { executeIntake } from './src/lib/intake-server.ts';

let nodeTsHooksRegistered = false;

async function ensureNodeTsResolution() {
  if (nodeTsHooksRegistered) {
    return;
  }
  nodeTsHooksRegistered = true;

  const isTsx =
    process.execArgv.some((arg) => arg.includes('tsx')) ||
    process.argv.some((arg) => arg.includes('tsx'));
  if (isTsx) {
    return;
  }

  let esbuildTransform:
    | ((code: string, options: { loader: 'ts'; format: 'esm'; sourcefile?: string }) => { code: string })
    | null = null;
  try {
    const esbuild = await import('esbuild');
    esbuildTransform = esbuild.transformSync;
  } catch {
    esbuildTransform = null;
  }

  const projectSrcRoot = path.resolve(import.meta.dirname, 'src') + path.sep;

  registerHooks({
    resolve(specifier, context, nextResolve) {
      if (
        specifier.startsWith('.') &&
        !path.extname(specifier) &&
        context.parentURL?.startsWith('file:')
      ) {
        const parentPath = fileURLToPath(context.parentURL);
        if (parentPath.startsWith(projectSrcRoot)) {
          const parentDir = path.dirname(parentPath);
          const asTsFile = path.resolve(parentDir, `${specifier}.ts`);
          if (fs.existsSync(asTsFile)) {
            return nextResolve(pathToFileURL(asTsFile).href, context);
          }
          const asIndexTs = path.resolve(parentDir, specifier, 'index.ts');
          if (fs.existsSync(asIndexTs)) {
            return nextResolve(pathToFileURL(asIndexTs).href, context);
          }
        }
      }
      return nextResolve(specifier, context);
    },
    load(url, context, nextLoad) {
      if (url.startsWith('file:') && url.endsWith('.ts')) {
        const filePath = fileURLToPath(url);
        if (filePath.startsWith(projectSrcRoot)) {
          const source = fs.readFileSync(filePath, 'utf8');
          const transformed = esbuildTransform
            ? esbuildTransform(source, {
                loader: 'ts',
                format: 'esm',
                sourcefile: filePath,
              }).code
            : stripTypeScriptTypes(source, {
                mode: 'transform',
                sourceUrl: url,
              });
          return {
            format: 'module',
            source: transformed,
            shortCircuit: true,
          };
        }
      }
      return nextLoad(url, context);
    },
  });
}

function getStorageEnv() {
  return {
    supabaseUrl: process.env.SUPABASE_URL,
    supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
    resendApiKey: process.env.RESEND_API_KEY,
    resendFromEmail: process.env.RESEND_FROM_EMAIL,
    appUrl: process.env.APP_URL,
    vercelUrl: process.env.VERCEL_URL,
  };
}

export async function createServerApp() {
  await ensureNodeTsResolution();
  const { executeGetReport, executeSaveReport, executeSubmitLead } =
    await import('./src/lib/reports-server.ts');

  const app = express();
  const intakeLimiter = createIntakeRateLimiter();

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  app.use(
    (err: unknown, _req: Request, res: Response, next: NextFunction): void => {
      if (err instanceof SyntaxError && 'body' in err) {
        res.status(400).json({
          error: 'Invalid JSON request payload. Please try again.',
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
      limiter: intakeLimiter,
    });

    if (result.status !== 200 && result.headers) {
      for (const [headerName, headerValue] of Object.entries(result.headers)) {
        res.setHeader(headerName, headerValue);
      }
    }

    res.status(result.status).json(result.body);
  });

  app.post('/api/save-report', async (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const result = await executeSaveReport({
      body: req.body,
      clientIp,
      env: getStorageEnv(),
    });
    res.status(result.status).json(result.body);
  });

  app.get('/api/reports/:id', async (req: Request, res: Response) => {
    const reportId = typeof req.params.id === 'string' ? req.params.id : '';
    const result = await executeGetReport({
      id: reportId,
      env: getStorageEnv(),
    });
    res.status(result.status).json(result.body);
  });

  app.post('/api/lead', async (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const result = await executeSubmitLead({
      body: req.body,
      clientIp,
      env: getStorageEnv(),
    });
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
