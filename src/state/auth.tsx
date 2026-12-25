import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { birthWish, fetchProfile, keepBirthWish, logoutRemote, saveProfile, type Profile } from '../services/auth';
import { hasApi, onUnauthorized } from '../services/api';

interface Session {
  token: string;
  profile: Profile | null;
}

interface AuthValue {
  session: Session | null;
  /** logged in (name and birthday are optional) */
  ready: boolean;
  /** Run `next` now if logged in, otherwise open the login flow and run it afterwards. */
  requireLogin: (next?: () => void, onCancel?: () => void) => void;
  /** login flow state, read by <AuthFlow /> */
  flowOpen: boolean;
  finishFlow: (session: Session) => void;
  cancelFlow: () => void;
  logout: () => void;
  /** keep the profile shown on the site in step with what was saved */
  updateProfile: (p: Profile) => void;
  /** read the profile from the server again (e.g. the birthday discount was just used) */
  refreshProfile: () => void;
}

const KEY = 'chocobar-session';
const AuthContext = createContext<AuthValue | null>(null);

function load(): Session | null {
  try {
    const raw = localStorage.getItem(KEY);
    const s = raw ? (JSON.parse(raw) as Session) : null;
    // a login from demo mode is not valid on the real server
    if (s && hasApi && s.token.startsWith('demo-')) return null;
    return s;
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

  // the server said the token is no longer valid → log out here too
  useEffect(() => onUnauthorized(() => setSession(null)), []);

  const updateProfile = useCallback((p: Profile) => setSession((s) => (s ? { ...s, profile: p } : s)), []);

  // read the customer again from the server (this also notices an expired login)
  const token = session?.token;
  const [round, setRound] = useState(0);
  const refreshProfile = useCallback(() => setRound((n) => n + 1), []);
  useEffect(() => {
    if (!hasApi || !token) return;
    let alive = true;
    fetchProfile(token)
      .then(async (p) => {
        const wish = birthWish();
        if (!wish) return p;
        const saved = await saveProfile(token, { ...p, birthDate: wish });
        keepBirthWish(null);
        return saved;
      })
      .then((p) => {
        if (!alive) return;
        setSession((s) =>
          s?.token === token ? { ...s, profile: { ...p, birthDate: p.birthDate || s.profile?.birthDate || '' } } : s,
        );
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [token, round]);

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
    () => ({ session, ready, requireLogin, flowOpen, finishFlow, cancelFlow, logout: () => {
        if (session) void logoutRemote(session.token);
        setSession(null);
      }, updateProfile, refreshProfile }),
    [session, ready, requireLogin, flowOpen, finishFlow, cancelFlow, updateProfile, refreshProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
