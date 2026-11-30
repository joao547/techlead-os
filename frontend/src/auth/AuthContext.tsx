import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useLocation, useNavigate } from 'react-router';
import { ApiError, apiRequest } from '../lib/api';
import type { AuthUser } from '../types/api';

type AuthStatus = 'checking' | 'authenticated' | 'anonymous';

interface AuthContextValue {
  user: AuthUser | null;
  status: AuthStatus;
  sessionExpiredFrom: string | null;
  signIn: (username: string, password: string) => Promise<AuthUser>;
  signOut: () => Promise<void>;
  refreshSession: () => Promise<AuthUser | null>;
  expireSession: (from?: string) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>('checking');
  const [sessionExpiredFrom, setSessionExpiredFrom] = useState<string | null>(null);
  const navigate = useNavigate();
  const location = useLocation();

  const refreshSession = useCallback(async () => {
    try {
      const current = await apiRequest<AuthUser>('/auth/me');
      setUser(current);
      setStatus('authenticated');
      setSessionExpiredFrom(null);
      return current;
    } catch (error) {
      setUser(null);
      setStatus('anonymous');
      if (error instanceof ApiError && error.status === 401) {
        return null;
      }
      throw error;
    }
  }, []);

  const signIn = useCallback(async (username: string, password: string) => {
    const current = await apiRequest<AuthUser>('/auth/login', {
      method: 'POST',
      body: { username, password },
    });
    setUser(current);
    setStatus('authenticated');
    setSessionExpiredFrom(null);
    return current;
  }, []);

  const signOut = useCallback(async () => {
    await apiRequest<void>('/auth/logout', { method: 'POST' });
    setUser(null);
    setStatus('anonymous');
  }, []);

  const expireSession = useCallback(
    (from?: string) => {
      const destination = from ?? `${location.pathname}${location.search}`;
      setUser(null);
      setStatus('anonymous');
      setSessionExpiredFrom(destination);
      navigate('/login', {
        replace: true,
        state: {
          from: destination,
          sessionExpired: true,
        },
      });
    },
    [location.pathname, location.search, navigate],
  );

  const value = useMemo(
    () => ({
      user,
      status,
      sessionExpiredFrom,
      signIn,
      signOut,
      refreshSession,
      expireSession,
    }),
    [user, status, sessionExpiredFrom, signIn, signOut, refreshSession, expireSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth precisa ser usado dentro de AuthProvider.');
  }
  return context;
}
