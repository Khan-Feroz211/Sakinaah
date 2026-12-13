export class HttpError extends Error {
  status: number;
  details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.details = details;
  }
}

export const badRequest = (message: string, details?: unknown) => new HttpError(400, message, details);
export const unauthorized = (message = 'Please sign in to continue.') => new HttpError(401, message);
export const forbidden = (message = 'You do not have access to this resource.') => new HttpError(403, message);
export const notFound = (message = 'Not found.') => new HttpError(404, message);

export function asRecord(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw badRequest('A JSON object body is required.');
  }
  return value as Record<string, unknown>;
}

export function readString(
  object: Record<string, unknown>,
  key: string,
  options: { min?: number; max?: number; optional?: boolean; trim?: boolean } = {},
): string | undefined {
  const raw = object[key];
  if (raw === undefined || raw === null || raw === '') {
    if (options.optional) return undefined;
    throw badRequest(`${key} is required.`);
  }
  if (typeof raw !== 'string') throw badRequest(`${key} must be a string.`);
  const value = options.trim === false ? raw : raw.trim();
  if (value.length < (options.min ?? 1)) throw badRequest(`${key} is too short.`);
  if (value.length > (options.max ?? 500)) throw badRequest(`${key} is too long.`);
  return value;
}

export function readBoolean(object: Record<string, unknown>, key: string): boolean | undefined {
  const raw = object[key];
  if (raw === undefined) return undefined;
  if (typeof raw !== 'boolean') throw badRequest(`${key} must be true or false.`);
  return raw;
}

export function readNumber(
  object: Record<string, unknown>,
  key: string,
  options: { min?: number; max?: number; optional?: boolean } = {},
): number | undefined {
  const raw = object[key];
  if (raw === undefined || raw === null || raw === '') {
    if (options.optional) return undefined;
    throw badRequest(`${key} is required.`);
  }
  const value = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(value)) throw badRequest(`${key} must be a number.`);
  if (options.min !== undefined && value < options.min) throw badRequest(`${key} is too small.`);
  if (options.max !== undefined && value > options.max) throw badRequest(`${key} is too large.`);
  return value;
}

export function readEnum<T extends string>(
  object: Record<string, unknown>,
  key: string,
  allowed: readonly T[],
  fallback?: T,
): T | undefined {
  const raw = object[key];
  if (raw === undefined || raw === null || raw === '') return fallback;
  if (typeof raw !== 'string' || !allowed.includes(raw as T)) {
    throw badRequest(`${key} must be one of: ${allowed.join(', ')}.`);
  }
  return raw as T;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function readEmail(object: Record<string, unknown>, key = 'email'): string {
  const email = readString(object, key, { max: 254 })!;
  if (!EMAIL_PATTERN.test(email)) throw badRequest('Enter a valid email address.');
  return email.toLowerCase();
}

export function validatePassword(password: string): void {
  if (password.length < 8) throw badRequest('Password must be at least 8 characters long.');
  if (password.length > 200) throw badRequest('Password is too long.');
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    throw badRequest('Password must include at least one letter and one number.');
  }
}
