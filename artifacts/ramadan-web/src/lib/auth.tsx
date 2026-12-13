import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { authApi, type AuthUser } from '@workspace/api-client-react';
import { useLiveLocation } from './location';

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  isSigningOut: boolean;
  login: (input: { email: string; password: string }) => Promise<void>;
  register: (input: { name: string; email: string; password: string }) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function browserTimeZone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { geo } = useLiveLocation();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSigningOut, setIsSigningOut] = useState(false);

  useEffect(() => {
    let cancelled = false;
    authApi
      .me()
      .then((account) => {
        if (!cancelled) setUser(account);
      })
      .catch(() => {
        if (!cancelled) setUser(null);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    const onUnauthorized = () => setUser(null);
    window.addEventListener('sakinah:unauthorized', onUnauthorized);
    return () => {
      cancelled = true;
      window.removeEventListener('sakinah:unauthorized', onUnauthorized);
    };
  }, []);

  const login = useCallback(async ({ email, password }: { email: string; password: string }) => {
    const account = await authApi.login({ email: email.trim(), password });
    setUser(account);
  }, []);

  const register = useCallback(
    async ({ name, email, password }: { name: string; email: string; password: string }) => {
      const account = await authApi.register({
        name: name.trim(),
        email: email.trim(),
        password,
        location:
          geo.lat !== null && geo.lng !== null
            ? {
                city: geo.city ?? undefined,
                latitude: geo.lat,
                longitude: geo.lng,
                timeZone: browserTimeZone(),
              }
            : { timeZone: browserTimeZone() },
      });
      setUser(account);
    },
    [geo.city, geo.lat, geo.lng],
  );

  const logout = useCallback(async () => {
    setIsSigningOut(true);
    try {
      await authApi.logout().catch(() => undefined);
      setUser(null);
    } finally {
      setIsSigningOut(false);
    }
  }, []);

  const value = useMemo(
    () => ({ user, isLoading, isSigningOut, login, register, logout }),
    [user, isLoading, isSigningOut, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used within AuthProvider.');
  return value;
}

export function extractAuthError(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

export type { AuthUser };
