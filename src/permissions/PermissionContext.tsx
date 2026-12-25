import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { accessControlApi } from '../services/accessControlService';
import { useAppSelector } from '../stores/hooks';
import {
  canOpenPath,
  matchCatalogPath,
  type PermissionActionKey,
} from './routeAccess';

type PermissionContextValue = {
  ready: boolean;
  unrestricted: boolean;
  error: string | null;
  can: (path: string, action?: PermissionActionKey) => boolean;
  canView: (path: string) => boolean;
  canOpen: (pathname: string) => boolean;
  reload: () => Promise<void>;
};

const PermissionContext = createContext<PermissionContextValue | null>(null);

const keyOf = (path: string, action: string) => `${path}::${action}`;

export function PermissionProvider({ children }: { children: ReactNode }) {
  const token = useAppSelector((state) => state.auth.token);
  const user = useAppSelector((state) => state.auth.user);
  const [ready, setReady] = useState(!token);
  const [unrestricted, setUnrestricted] = useState(Boolean(user?.isAdmin));
  const [allowed, setAllowed] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!token) {
      setAllowed(new Set());
      setUnrestricted(false);
      setReady(true);
      setError(null);
      return;
    }
    setReady(false);
    try {
      const access = await accessControlApi.getMyAccess();
      const next = new Set<string>();
      for (const item of access.permissions ?? []) {
        if (item.path) next.add(keyOf(item.path, item.actionKey));
      }
      setAllowed(next);
      setUnrestricted(Boolean(access.unrestricted || user?.isAdmin));
      setError(null);
    } catch {
      setAllowed(new Set());
      setUnrestricted(Boolean(user?.isAdmin) || String(user?.role ?? '').toLowerCase() === 'admin');
      setError('Permissions could not be loaded.');
    } finally {
      setReady(true);
    }
  }, [token, user?.isAdmin, user?.role]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const can = useCallback(
    (path: string, action: PermissionActionKey = 'view') => {
      if (!ready || unrestricted) return true;
      const matched = matchCatalogPath(path) ?? path;
      if (allowed.has(keyOf(matched, action))) return true;
      if (action !== 'view' && allowed.has(keyOf(path, action))) return true;
      return false;
    },
    [allowed, ready, unrestricted]
  );

  const canView = useCallback((path: string) => can(path, 'view'), [can]);

  const canOpen = useCallback((pathname: string) => canOpenPath(pathname, can), [can]);

  const value = useMemo(
    () => ({ ready, unrestricted, error, can, canView, canOpen, reload }),
    [ready, unrestricted, error, can, canView, canOpen, reload]
  );

  return <PermissionContext.Provider value={value}>{children}</PermissionContext.Provider>;
}

export const usePermissions = () => {
  const value = useContext(PermissionContext);
  if (!value) {
    return {
      ready: true,
      unrestricted: true,
      error: null,
      can: () => true,
      canView: () => true,
      canOpen: () => true,
      reload: async () => undefined,
    } satisfies PermissionContextValue;
  }
  return value;
};
