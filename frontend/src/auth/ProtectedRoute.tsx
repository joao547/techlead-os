import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { Alert, Button } from '../components/ui';
import { ApiError } from '../lib/api';
import { useAuth } from './AuthContext';

export function ProtectedRoute() {
  const { status, refreshSession } = useAuth();
  const location = useLocation();
  const attempted = useRef(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runCheck = useCallback(async () => {
    setChecking(true);
    setError(null);
    try {
      await refreshSession();
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.message
          : 'Não foi possível verificar a sessão. Tente novamente.',
      );
    } finally {
      setChecking(false);
    }
  }, [refreshSession]);

  useEffect(() => {
    if (status === 'authenticated' || attempted.current) {
      return;
    }
    attempted.current = true;
    void runCheck();
  }, [runCheck, status]);

  if (status === 'authenticated') {
    return <Outlet />;
  }

  if (checking || status === 'checking') {
    return (
      <main className="mx-auto max-w-xl px-6 py-16" role="status">
        <p className="flex items-center gap-2 text-sm text-muted">
          <span aria-hidden="true">◌</span>
          Verificando sessão…
        </p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="mx-auto max-w-xl px-6 py-16">
        <Alert role="alert" title="Não foi possível entrar">
          <p>{error}</p>
        </Alert>
        <div className="mt-4">
          <Button onClick={() => void runCheck()} variant="secondary">
            Tentar novamente
          </Button>
        </div>
      </main>
    );
  }

  if (location.pathname === '/login') {
    return null;
  }

  return <Navigate replace state={{ from: `${location.pathname}${location.search}` }} to="/login" />;
}
