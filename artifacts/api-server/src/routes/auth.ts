import { Router, type IRouter, type Response } from 'express';
import { config } from '../config.js';
import { asRecord, badRequest, readEmail, readString, validatePassword } from '../lib/http.js';
import { requireUser } from '../middleware/auth.js';
import {
  createSession,
  createUser,
  deleteSession,
  findUserByEmail,
  verifyPassword,
} from '../services/auth.js';
import { createPreferences, getPreferences } from '../services/preferences.js';

const router: IRouter = Router();

function setSessionCookie(res: Response, token: string): void {
  const maxAgeSeconds = config.sessionDays * 24 * 60 * 60;
  const parts = [
    `${config.sessionCookie}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (config.isProduction) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(res: Response): void {
  res.setHeader(
    'Set-Cookie',
    `${config.sessionCookie}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${config.isProduction ? '; Secure' : ''}`,
  );
}

function readCookie(req: { headers: { cookie?: string } }): string | undefined {
  const header = req.headers.cookie;
  if (!header) return undefined;
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index === -1) continue;
    if (part.slice(0, index).trim() !== config.sessionCookie) continue;
    return decodeURIComponent(part.slice(index + 1).trim());
  }
  return undefined;
}

router.post('/auth/register', async (req, res) => {
  const body = asRecord(req.body);
  const name = readString(body, 'name', { min: 2, max: 120 })!;
  const email = readEmail(body);
  const password = readString(body, 'password', { min: 8, max: 200, trim: false })!;
  validatePassword(password);

  if (await findUserByEmail(email)) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  let user;
  try {
    user = await createUser({ name, email, password });
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && (error as { code?: string }).code === '23505') {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }
    throw error;
  }

  const location = body.location;
  const initial = location && typeof location === 'object' ? (location as Record<string, unknown>) : {};
  await createPreferences(user.id, {
    city: typeof initial.city === 'string' ? initial.city : undefined,
    latitude: typeof initial.latitude === 'number' ? initial.latitude : undefined,
    longitude: typeof initial.longitude === 'number' ? initial.longitude : undefined,
    timeZone: typeof initial.timeZone === 'string' ? initial.timeZone : undefined,
  });

  const token = await createSession(user.id, config.sessionDays);
  setSessionCookie(res, token);
  res.status(201).json({ user });
});

router.post('/auth/login', async (req, res) => {
  const body = asRecord(req.body);
  const email = readEmail(body);
  const password = readString(body, 'password', { min: 1, max: 200, trim: false })!;

  const account = await findUserByEmail(email);
  if (!account || !(await verifyPassword(password, account.password_salt, account.password_hash))) {
    res.status(401).json({ error: 'Email or password is incorrect.' });
    return;
  }

  const token = await createSession(account.id, config.sessionDays);
  setSessionCookie(res, token);
  res.json({ user: { id: account.id, name: account.name, email: account.email } });
});

router.post('/auth/logout', async (req, res) => {
  const token = readCookie(req);
  if (token) await deleteSession(token);
  clearSessionCookie(res);
  res.json({ ok: true });
});

router.get('/auth/me', async (req, res) => {
  res.json({ user: req.auth?.user ?? null });
});

router.patch('/auth/profile', async (req, res) => {
  const { user } = requireUser(req);
  const body = asRecord(req.body);
  const name = readString(body, 'name', { min: 2, max: 120, optional: true });
  if (!name) throw badRequest('Nothing to update.');
  await getPreferences(user.id);
  const { query } = await import('../db.js');
  await query('update users set name = $2 where id = $1', [user.id, name]);
  res.json({ user: { ...user, name } });
});

export default router;
