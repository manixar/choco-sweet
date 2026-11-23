import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../state/auth';
import s from './AccountButton.module.css';

/** «ورود» before login; the customer's first name (with a small menu) after. */
export function AccountButton() {
  const { session, ready, requireLogin, logout } = useAuth();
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
        <span aria-hidden>👋</span> ورود
      </button>
    );
  }

  return (
    <div className={s.wrap} ref={ref}>
      <button className={s.button} onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span className={s.avatar} aria-hidden>
          {session?.profile?.firstName.slice(0, 1)}
        </span>
        <span className={s.name}>{session?.profile?.firstName}</span>
      </button>
      {open && (
        <div className={s.menu} role="menu">
          <button
            role="menuitem"
            onClick={() => {
              logout();
              setOpen(false);
            }}
          >
            خروج از حساب
          </button>
        </div>
      )}
    </div>
  );
}
