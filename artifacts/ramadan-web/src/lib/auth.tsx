import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

const ACCOUNT_KEY = 'sakinah-local-accounts-v1';
const SESSION_KEY = 'sakinah-local-session-v1';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
}

interface LocalAccount extends AuthUser {
  salt: string;
  passwordHash: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  isSigningOut: boolean;
  login: (input: { email: string; password: string }) => Promise<void>;
  register: (input: { name: string; email: string; password: string }) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readAccounts(): LocalAccount[] {
  const raw = localStorage.getItem(ACCOUNT_KEY);
  if (!raw) return [];
  const accounts: unknown = JSON.parse(raw);
  if (!Array.isArray(accounts)) throw new Error('Local account data is invalid. Clear this browser’s Sakinah data and try again.');
  return accounts as LocalAccount[];
}

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

async function hashPassword(password: string, salt: string): Promise<string> {
  if (!crypto.subtle) throw new Error('Password hashing is unavailable in this browser.');
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: Uint8Array.from(atob(salt), (char) => char.charCodeAt(0)), iterations: 120_000, hash: 'SHA-256' },
    key,
    256,
  );
  return toBase64(new Uint8Array(bits));
}

function readSession(): AuthUser | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const session: unknown = JSON.parse(raw);
    if (
      !session ||
      typeof session !== 'object' ||
      typeof (session as AuthUser).id !== 'string' ||
      typeof (session as AuthUser).name !== 'string' ||
      typeof (session as AuthUser).email !== 'string'
    ) {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
    return session as AuthUser;
  } catch {
    localStorage.removeItem(SESSION_KEY);
    return null;
  }
}

function equalHash(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return difference === 0;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => readSession());
  const [isSigningOut, setIsSigningOut] = useState(false);

  const setSession = useCallback((account: AuthUser) => {
    localStorage.setItem(SESSION_KEY, JSON.stringify(account));
    setUser(account);
  }, []);

  const login = useCallback(async ({ email, password }: { email: string; password: string }) => {
    const account = readAccounts().find((item) => item.email.toLowerCase() === email.toLowerCase());
    if (!account || !equalHash(await hashPassword(password, account.salt), account.passwordHash)) {
      throw new Error('Email or password is incorrect.');
    }
    setSession({ id: account.id, name: account.name, email: account.email });
  }, [setSession]);

  const register = useCallback(async ({ name, email, password }: { name: string; email: string; password: string }) => {
    const accounts = readAccounts();
    if (accounts.some((item) => item.email.toLowerCase() === email.toLowerCase())) {
      throw new Error('An account with this email already exists on this browser.');
    }
    const salt = toBase64(crypto.getRandomValues(new Uint8Array(16)));
    const account: LocalAccount = {
      id: crypto.randomUUID(),
      name,
      email,
      salt,
      passwordHash: await hashPassword(password, salt),
    };
    localStorage.setItem(ACCOUNT_KEY, JSON.stringify([...accounts, account]));
    setSession({ id: account.id, name: account.name, email: account.email });
  }, [setSession]);

  const logout = useCallback(async () => {
    setIsSigningOut(true);
    try {
      localStorage.removeItem(SESSION_KEY);
      setUser(null);
    } finally {
      setIsSigningOut(false);
    }
  }, []);

  const value = useMemo(
    () => ({ user, isLoading: false, isSigningOut, login, register, logout }),
    [user, isSigningOut, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used within AuthProvider.');
  return value;
}

export function extractAuthError(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}
