import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Profile } from '../services/auth';

interface Session {
  token: string;
  profile: Profile | null;
}

interface AuthValue {
  session: Session | null;
  /** logged in and profile complete */
  ready: boolean;
  /** Run `next` now if logged in, otherwise open the login flow and run it afterwards. */
  requireLogin: (next?: () => void, onCancel?: () => void) => void;
  /** login flow state, read by <AuthFlow /> */
  flowOpen: boolean;
  finishFlow: (session: Session) => void;
  cancelFlow: () => void;
  logout: () => void;
}

const KEY = 'chocobar-session';
const AuthContext = createContext<AuthValue | null>(null);

function load(): Session | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(load);
  const [flowOpen, setFlowOpen] = useState(false);
  const pending = useRef<{ next?: () => void; onCancel?: () => void }>({});

  useEffect(() => {
    try {
      if (session) localStorage.setItem(KEY, JSON.stringify(session));
      else localStorage.removeItem(KEY);
    } catch {
      /* private mode */
    }
  }, [session]);

  const ready = Boolean(session?.token && session.profile);

  const requireLogin = useCallback(
    (next?: () => void, onCancel?: () => void) => {
      if (ready) return next?.();
      pending.current = { next, onCancel };
      setFlowOpen(true);
    },
    [ready],
  );

  const finishFlow = useCallback((s: Session) => {
    setSession(s);
    setFlowOpen(false);
    const { next } = pending.current;
    pending.current = {};
    if (next) window.setTimeout(next, 250); // let the modal close first
  }, []);

  const cancelFlow = useCallback(() => {
    setFlowOpen(false);
    const { onCancel } = pending.current;
    pending.current = {};
    onCancel?.();
  }, []);

  const value = useMemo<AuthValue>(
    () => ({ session, ready, requireLogin, flowOpen, finishFlow, cancelFlow, logout: () => setSession(null) }),
    [session, ready, requireLogin, flowOpen, finishFlow, cancelFlow],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
