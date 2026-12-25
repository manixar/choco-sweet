import { Link, NavLink } from 'react-router-dom';
import { PageShell } from '../../components/layout/PageShell';
import { BUSINESS } from '../../data/business';
import { INFO_PAGES, infoById, type InfoId } from './content';
import s from './Info.module.css';
import { TEXTS } from '../../data/texts';

/** «دربارهٔ ما»، «تماس با ما»، «شرایط ارسال»، … — one layout, words from content.ts */
export default function InfoPage({ id }: { id: InfoId }) {
  const page = infoById(id);

  return (
    <PageShell>
      <nav className={s.crumbs} aria-label="مسیر">
        <Link to="/">{TEXTS.crumb_home}</Link>
        <span aria-hidden>/</span>
        <span aria-current="page">{page.label}</span>
      </nav>

      <div className={s.layout}>
        <article className={s.main}>
          <header className={s.hero}>
            <span className={s.heroIcon} aria-hidden>
              {page.icon}
            </span>
            <div>
              <h1 className={s.title}>{page.title}</h1>
              <p className={s.lede}>{page.lede}</p>
            </div>
          </header>

          {id === 'contact' && <ContactCards />}

          {page.blocks.map((b, i) => (
            <section key={i} className={s.block}>
              <h2 className={s.blockTitle}>{b.title}</h2>
              {b.paragraphs?.map((p) => (
                <p key={p} className={s.paragraph}>
                  {p}
                </p>
              ))}
              {!!b.list?.length && (
                <ul className={s.list}>
                  {b.list.map((li) => (
                    <li key={li}>{li}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </article>

        <aside className={s.side} aria-label="صفحه‌های راهنما">
          <p className={s.sideTitle}>{TEXTS.info_side}</p>
          {INFO_PAGES.map((p) => (
            <NavLink key={p.id} to={p.path} className={({ isActive }) => `${s.sideLink} ${isActive ? s.sideLinkOn : ''}`}>
              <span aria-hidden>{p.icon}</span>
              {p.label}
            </NavLink>
          ))}
        </aside>
      </div>
    </PageShell>
  );
}

function ContactCards() {
  const tel = (n: string) => `tel:${n.replace(/[^\d+]/g, '')}`;
  const cards = [
    BUSINESS.phone && { icon: '☎️', label: TEXTS.info_phone, value: BUSINESS.phone, href: tel(BUSINESS.phone), ltr: true },
    BUSINESS.supportMobile && {
      icon: '💬',
      label: TEXTS.info_chat,
      value: BUSINESS.supportMobile,
      href: tel(BUSINESS.supportMobile),
      ltr: true,
    },
    BUSINESS.email && { icon: '✉️', label: TEXTS.info_email, value: BUSINESS.email, href: `mailto:${BUSINESS.email}`, ltr: true },
    BUSINESS.instagram && {
      icon: '📸',
      label: TEXTS.info_instagram,
      value: `@${BUSINESS.instagram}`,
      href: `https://instagram.com/${BUSINESS.instagram}`,
      ltr: true,
    },
    BUSINESS.address && {
      icon: '📍',
      label: TEXTS.info_address,
      value: `${BUSINESS.address}${BUSINESS.postalCode ? ` • کد پستی ${BUSINESS.postalCode}` : ''}`,
    },
    BUSINESS.hours && { icon: '🕗', label: TEXTS.info_hours, value: BUSINESS.hours },
  ].filter(Boolean) as { icon: string; label: string; value: string; href?: string; ltr?: boolean }[];

  return (
    <div className={s.cards}>
      {cards.map((c) => {
        const body = (
          <>
            <span className={s.cardIcon} aria-hidden>
              {c.icon}
            </span>
            <span className={s.cardText}>
              <small>{c.label}</small>
              <b dir={c.ltr ? 'ltr' : undefined}>{c.value}</b>
            </span>
          </>
        );
        return c.href ? (
          <a key={c.label} href={c.href} className={s.card} target={c.href.startsWith('http') ? '_blank' : undefined} rel="noreferrer">
            {body}
          </a>
        ) : (
          <div key={c.label} className={s.card}>
            {body}
          </div>
        );
      })}
    </div>
  );
}
