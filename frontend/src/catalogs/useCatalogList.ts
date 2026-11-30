import { useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { errorMessage, isUnauthorized } from '../lib/errors';
import { apiRequest } from '../lib/api';

type CatalogResource = 'projects' | 'assignees';

export function useCatalogList<T>(resource: CatalogResource, statusFilter: string) {
  const { expireSession } = useAuth();
  const location = useLocation();
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    const query = statusFilter ? `?status=${encodeURIComponent(statusFilter)}` : '';
    apiRequest<T[]>(`/${resource}${query}`)
      .then((data) => {
        if (active) {
          setItems(data);
        }
      })
      .catch((cause: unknown) => {
        if (!active) {
          return;
        }
        if (isUnauthorized(cause)) {
          expireSession(`${location.pathname}${location.search}`);
          return;
        }
        setError(errorMessage(cause, `Não foi possível carregar ${resource}.`));
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [expireSession, location.pathname, location.search, reloadCount, resource, statusFilter]);

  return {
    error,
    items,
    loading,
    reload: () => setReloadCount((count) => count + 1),
  };
}
