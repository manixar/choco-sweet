import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../state/auth';
import s from './AccountButton.module.css';
import { TEXTS } from '../../data/texts';

/** «ورود» before login; the customer's first name (with a small menu) after. */
export function AccountButton() {
  const { session, ready, requireLogin, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  if (!ready) {
    return (
      <button className={s.button} onClick={() => requireLogin()}>
        <span aria-hidden></span> {TEXTS.nav_login}
      </button>
    );
  }

  return (
    <div className={s.wrap} ref={ref}>
      <button className={s.button} onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span className={s.avatar} aria-hidden>
          {session?.profile?.firstName.slice(0, 1) || '🧁'}
        </span>
        <span className={s.name}>{session?.profile?.firstName || TEXTS.nav_account}</span>
      </button>
      {open && (
        <div className={s.menu} role="menu">
          <button
            role="menuitem"
            onClick={() => {
              navigate('/account');
              setOpen(false);
            }}
          >
            {TEXTS.nav_orders}
          </button>
          <button
            role="menuitem"
            onClick={() => {
              logout();
              setOpen(false);
            }}
          >
            {TEXTS.nav_logout}
          </button>
        </div>
      )}
    </div>
  );
}
