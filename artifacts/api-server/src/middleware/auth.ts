import type { NextFunction, Request, Response } from 'express';
import { userForToken } from '../services/auth.js';

export function parseCookies(header: string | undefined): Record<string, string> {
  if (!header) return {};
  const result: Record<string, string> = {};
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index === -1) continue;
    const name = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (!name) continue;
    try {
      result[name] = decodeURIComponent(value);
    } catch {
      result[name] = value;
    }
  }
  return result;
}

/** Attaches the signed-in user to the request when a valid session cookie is present. */
export async function attachUser(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const token = parseCookies(req.headers.cookie)[req.app.locals.sessionCookieName as string];
    if (token) {
      const user = await userForToken(token);
      if (user) req.auth = { user };
    }
    next();
  } catch (error) {
    next(error);
  }
}

export function requireUser(req: Request): { user: { id: string; name: string; email: string } } {
  if (!req.auth?.user) {
    const error = new Error('Please sign in to continue.') as Error & { status?: number };
    error.status = 401;
    throw error;
  }
  return req.auth;
}
