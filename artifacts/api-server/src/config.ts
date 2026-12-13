import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

/** Walk up from this file until the monorepo root, so dev (`src/`) and build (`dist/src/`) agree. */
function findRepoRoot(start: string): string | null {
  let dir = start;
  for (;;) {
    if (existsSync(path.join(dir, 'pnpm-workspace.yaml'))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

const repoRoot = findRepoRoot(here) ?? path.resolve(here, '../../..');

// Load artifacts/api-server/.env when present; real environment variables win.
for (const envPath of [path.join(repoRoot, 'artifacts/api-server/.env'), path.resolve(here, '../.env')]) {
  if (!existsSync(envPath)) continue;
  try {
    process.loadEnvFile?.(envPath);
  } catch {
    // Older Node without process.loadEnvFile, or an unreadable file.
  }
  break;
}

const webDist = process.env.WEB_DIST
  ? path.resolve(repoRoot, process.env.WEB_DIST)
  : path.resolve(repoRoot, 'artifacts/ramadan-web/dist');

function int(value: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export const config = {
  port: int(process.env.PORT, 4000),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  isProduction: process.env.NODE_ENV === 'production',
  databaseUrl:
    process.env.DATABASE_URL ??
    process.env.NEON_DATABASE_URL ??
    'postgres://sakinah:sakinah@localhost:5544/sakinah',
  sessionCookie: 'sakinah_session',
  sessionDays: int(process.env.SESSION_DAYS, 30),
  webDist,
  /** Comma separated list of origins allowed to make state-changing requests. */
  allowedOrigins: (process.env.WEB_ORIGINS ?? 'http://localhost:5173,http://localhost:5178,http://127.0.0.1:5173,http://127.0.0.1:5178')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
} as const;
