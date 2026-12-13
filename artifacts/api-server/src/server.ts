import express, { type NextFunction, type Request, type Response } from 'express';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { config } from './config.js';
import { pool } from './db.js';
import { migrate } from './schema.js';
import { attachUser } from './middleware/auth.js';
import routes from './routes/index.js';
import { deleteExpiredSessions } from './services/auth.js';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.locals.sessionCookieName = config.sessionCookie;

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'DENY');

  const origin = req.headers.origin;
  if (origin && config.allowedOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  }
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
});

// Reject cross-site state-changing requests from origins we do not know about.
app.use('/api', (req, res, next) => {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    next();
    return;
  }
  const origin = req.headers.origin;
  if (origin && !config.allowedOrigins.includes(origin)) {
    res.status(403).json({ error: 'Origin not allowed.' });
    return;
  }
  next();
});

app.use(express.json({ limit: '256kb' }));
app.use(attachUser);
app.use('/api', routes);

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API route not found.' });
});

if (existsSync(config.webDist)) {
  app.use(express.static(config.webDist, { index: false, maxAge: '1h' }));
  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      next();
      return;
    }
    res.sendFile(path.join(config.webDist, 'index.html'));
  });
}

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  const status =
    error && typeof error === 'object' && 'status' in error && typeof (error as { status?: unknown }).status === 'number'
      ? (error as { status: number }).status
      : 500;
  const message =
    error instanceof Error ? error.message : typeof error === 'string' ? error : 'Something went wrong.';
  if (status >= 500) console.error('[api] unhandled error', error);
  if (res.headersSent) return;
  res.status(status).json({ error: status >= 500 ? 'Something went wrong. Please try again.' : message });
});

async function start(): Promise<void> {
  await migrate();
  await deleteExpiredSessions();
  setInterval(() => {
    void deleteExpiredSessions().catch((error) => console.error('[api] session cleanup failed', error));
  }, 6 * 60 * 60 * 1000).unref();

  const server = app.listen(config.port, () => {
    console.log(`[api] listening on http://localhost:${config.port}`);
  });

  const shutdown = async (signal: string) => {
    console.log(`[api] ${signal} received, shutting down`);
    server.close();
    await pool.end().catch(() => undefined);
    process.exit(0);
  };
  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

start().catch((error) => {
  console.error('[api] failed to start', error);
  process.exit(1);
});

export { app };
