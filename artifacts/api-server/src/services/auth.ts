import { createHash, randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { one, query } from '../db.js';
import type { AuthUser } from '../lib/user.js';

const scrypt = promisify(scryptCallback) as (
  password: string | Buffer,
  salt: string | Buffer,
  keylen: number,
) => Promise<Buffer>;

const KEY_LENGTH = 64;

export async function hashPassword(password: string): Promise<{ salt: string; hash: string }> {
  const salt = randomBytes(16).toString('base64');
  const derived = await scrypt(password.normalize('NFKC'), salt, KEY_LENGTH);
  return { salt, hash: derived.toString('base64') };
}

export async function verifyPassword(password: string, salt: string, expectedHash: string): Promise<boolean> {
  const derived = await scrypt(password.normalize('NFKC'), salt, KEY_LENGTH);
  const expected = Buffer.from(expectedHash, 'base64');
  if (expected.length !== derived.length) return false;
  return timingSafeEqual(derived, expected);
}

interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  password_salt: string;
}

export async function findUserByEmail(email: string): Promise<UserRow | null> {
  return one<UserRow>('select id, name, email, password_hash, password_salt from users where lower(email) = lower($1)', [
    email,
  ]);
}

export async function createUser(input: { name: string; email: string; password: string }): Promise<AuthUser> {
  const { salt, hash } = await hashPassword(input.password);
  const id = randomUUID();
  await query('insert into users (id, name, email, password_hash, password_salt) values ($1,$2,$3,$4,$5)', [
    id,
    input.name,
    input.email,
    hash,
    salt,
  ]);
  return { id, name: input.name, email: input.email };
}

export async function createSession(userId: string, days: number): Promise<string> {
  const token = randomBytes(32).toString('base64url');
  await query(
    `insert into sessions (token_hash, user_id, expires_at) values ($1, $2, now() + ($3 || ' days')::interval)`,
    [tokenHash(token), userId, String(days)],
  );
  return token;
}

export async function deleteSession(token: string): Promise<void> {
  await query('delete from sessions where token_hash = $1', [tokenHash(token)]);
}

export async function deleteExpiredSessions(): Promise<void> {
  await query('delete from sessions where expires_at < now()');
}

export async function userForToken(token: string | undefined): Promise<AuthUser | null> {
  if (!token) return null;
  const row = await one<{ id: string; name: string; email: string }>(
    `select u.id, u.name, u.email
       from sessions s
       join users u on u.id = s.user_id
      where s.token_hash = $1 and s.expires_at > now()`,
    [tokenHash(token)],
  );
  return row ? { id: row.id, name: row.name, email: row.email } : null;
}

function tokenHash(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
