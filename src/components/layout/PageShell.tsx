import { Link } from 'react-router-dom';
import { BUSINESS } from '../../data/business';
import { TEXTS } from '../../data/site';
import { INFO_PAGES } from '../../pages/Info/content';
import type { ReactNode } from 'react';
import { Header } from './Header';
import { asset } from '../../lib/format';
import s from './PageShell.module.css';

interface PageShellProps {
  children: ReactNode;
  /** soft = checkout/collection pages, bold = product pages */
  watermark?: 'soft' | 'bold';
  ambient?: string;
  footer?: boolean;
  mainClassName?: string;
}

export function PageShell({
  children,
  watermark = 'soft',
  ambient = 'decor/ambient.svg',
  footer = true,
  mainClassName,
}: PageShellProps) {
  return (
    <div className={s.frame}>
      <img src={asset(ambient)} alt="" aria-hidden className={s.ambient} />
      <p aria-hidden className={`${s.watermark} ${watermark === 'bold' ? s.watermarkBold : s.watermarkSoft}`}>
        چوکوبار
      </p>

      <Header />
      <main className={`${s.main} ${mainClassName ?? ''}`}>{children}</main>
      {footer && <ServiceFooter />}
    </div>
  );
}

export function ServiceFooter() {
  return (
    <footer className={s.footer}>
      <div className={s.footerTop}>
        <div className={s.promises}>
          <span className={s.promiseAccent}>{TEXTS.footer_promise_1}</span>
          <span>{TEXTS.footer_promise_2}</span>
          <span>{TEXTS.footer_promise_3}</span>
        </div>
        <span className={s.signature}>{TEXTS.signature}</span>
      </div>
      <div className={s.footerBottom}>
        <nav className={s.footerLinks} aria-label="راهنمای خرید">
          {INFO_PAGES.map((p) => (
            <Link key={p.id} to={p.path}>
              {p.label}
            </Link>
          ))}
        </nav>
        {BUSINESS.enamadHtml && (
          // the badge code from enamad.ir, pasted in the admin panel (or data/business.ts)
          <div className={s.trust} dangerouslySetInnerHTML={{ __html: BUSINESS.enamadHtml }} />
        )}
      </div>
    </footer>
  );
}
