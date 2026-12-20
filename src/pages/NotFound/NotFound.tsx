import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { PageShell } from '../../components/layout/PageShell';
import s from './NotFound.module.css';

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
        <h1 className={s.title}>این شیرینی توی ویترین ما نیست!</h1>
        <p className={s.copy}>شاید آدرس اشتباه تایپ شده، یا این صفحه دیگه وجود نداره.</p>
        <div className={s.actions}>
          <Link to="/" className={s.primary}>
            برگشت به خانه
          </Link>
          <Link to="/collection" className={s.secondary}>
            دیدن همهٔ شیرینی‌ها
          </Link>
        </div>
      </section>
    </PageShell>
  );
}
