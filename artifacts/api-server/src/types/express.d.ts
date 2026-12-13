import type { AuthUser } from '../lib/user.js';

declare global {
  namespace Express {
    interface Request {
      auth?: { user: AuthUser };
    }
  }
}

export {};
