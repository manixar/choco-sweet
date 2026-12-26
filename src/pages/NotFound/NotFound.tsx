import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { PageShell } from '../../components/layout/PageShell';
import s from './NotFound.module.css';
import { TEXTS } from '../../data/texts';

/** A real «page not found» (search engines must not index broken links as the home page). */
export default function NotFound() {
  useEffect(() => {
    // tell crawlers not to index this address
    const tag = document.createElement('meta');
    tag.name = 'robots';
    tag.content = 'noindex';
    document.head.appendChild(tag);
    return () => tag.remove();
  }, []);

  return (
    <PageShell>
      <section className={s.box}>
        <p className={s.emoji} aria-hidden>
          🥐❓
        </p>
        <h1 className={s.title}>{TEXTS.nf_title}</h1>
        <p className={s.copy}>{TEXTS.nf_copy}</p>
        <div className={s.actions}>
          <Link to="/" className={s.primary}>
            {TEXTS.nf_home}
          </Link>
          <Link to="/collection" className={s.secondary}>
            {TEXTS.nf_all}
          </Link>
        </div>
      </section>
    </PageShell>
  );
}
