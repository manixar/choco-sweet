import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PageShell } from '../../components/layout/PageShell';
import { products, type Product } from '../../data/products';
import { fill, TEXTS } from '../../data/site';
import { SHELVES, shelvesWith, type Shelf } from '../../data/shelves';
import { faNumber } from '../../lib/format';
import { useCatalogVersion } from '../../services/catalog';
import { useDragScroll } from '../../lib/useDragScroll';
import { getFilters, ProductCard, matchesFilter, type Filter } from '../Collection/Collection';
import c from '../Collection/Collection.module.css';
import s from './AllProducts.module.css';

type Sort = 'featured' | 'newest' | 'cheap' | 'expensive';
const SORTS: { id: Sort; label: string }[] = [
  { id: 'featured', label: TEXTS.sort_featured },
  { id: 'newest', label: TEXTS.sort_newest },
  { id: 'cheap', label: TEXTS.sort_cheap },
  { id: 'expensive', label: TEXTS.sort_expensive },
];

const sortBy = (list: Product[], sort: Sort) => {
  const r = [...list];
  if (sort === 'newest') r.sort((a, b) => b.index - a.index);
  if (sort === 'cheap') r.sort((a, b) => a.price - b.price);
  if (sort === 'expensive') r.sort((a, b) => b.price - a.price);
  return r;
};

/** Old links such as /collection?cat=cafe still open a filtered list. */
const isFilter = (v: string | null): v is Filter => v !== 'all' && getFilters().some((f) => f.id === v);

// Persian/Arabic letter variants and digits normalised so search is forgiving.
const norm = (t: string) =>
  t
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[‌\s]+/g, ' ')
    .trim()
    .toLowerCase();

/** How far below the top of the window a shelf heading stops (the sticky chip bar sits above it). */
const STICKY_OFFSET = 96;

/* The «swipe me» hint shows on phones until the visitor slides any row once. */
const SWIPED_KEY = 'chocobar-swiped';
const swipedBefore = () => {
  try {
    return localStorage.getItem(SWIPED_KEY) === '1';
  } catch {
    return false;
  }
};

export default function AllProducts() {
  const [params, setParams] = useSearchParams();
  const filter = isFilter(params.get('cat')) ? (params.get('cat') as Filter) : null;
  const [sort, setSort] = useState<Sort>('featured');
  const [query, setQuery] = useState('');
  const [active, setActive] = useState<string>('all');
  const chipsRef = useRef<HTMLDivElement>(null);
  useDragScroll(chipsRef);

  const [swiped, setSwiped] = useState(swipedBefore);
  const markSwiped = useCallback(() => {
    setSwiped(true);
    try {
      localStorage.setItem(SWIPED_KEY, '1');
    } catch {
      /* private mode */
    }
  }, []);

  const catalogVersion = useCatalogVersion(); // the lists below are rebuilt when the server's products arrive
  const q = norm(query);
  const flat = Boolean(q || filter); // search or an old filter link → one plain grid

  const found = useMemo(() => {
    let r = products;
    if (filter) r = r.filter((p) => matchesFilter(p, filter));
    if (q) r = r.filter((p) => norm(`${p.name} ${p.description} ${p.categoryLabel}`).includes(q));
    return sortBy(r, sort);
  }, [filter, q, sort, catalogVersion]);

  const rows = useMemo(
    () => shelvesWith(products).map((r) => ({ ...r, items: sortBy(r.items, sort) })),
    [sort, catalogVersion],
  );

  // Scroll-spy: the chip of the shelf you are looking at lights up.
  useEffect(() => {
    if (flat) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        let current = 'all';
        for (const { shelf } of rows) {
          const el = document.getElementById(`shelf-${shelf.id}`);
          if (el && el.getBoundingClientRect().top <= STICKY_OFFSET + 40) current = shelf.id;
        }
        setActive(current);
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
    };
  }, [flat, rows]);

  // Keep the lit chip visible inside the chip bar.
  useEffect(() => {
    const bar = chipsRef.current;
    const chip = bar?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!bar || !chip) return;
    const b = bar.getBoundingClientRect();
    const r = chip.getBoundingClientRect();
    bar.scrollTo({ left: bar.scrollLeft + (r.left + r.width / 2) - (b.left + b.width / 2), behavior: 'smooth' });
  }, [active]);

  const jump = (id: string) => {
    if (flat) {
      setQuery('');
      setParams({}, { replace: true });
    }
    // wait one frame so the shelves are on the page again after leaving search
    requestAnimationFrame(() => {
      if (id === 'all') return window.scrollTo({ top: 0, behavior: 'smooth' });
      document.getElementById(`shelf-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const filterLabel = filter && getFilters().find((f) => f.id === filter)?.label;

  return (
    <PageShell>
      <nav className={s.crumbs} aria-label="مسیر">
        <Link to="/">{TEXTS.crumb_home}</Link>
        <span aria-hidden>/</span>
        <span aria-current="page">{TEXTS.meta_collection}</span>
      </nav>

      <header className={s.hero}>
        <div>
          <h1 className={s.heading}>{TEXTS.all_title}</h1>
          <p className={s.lede}>
            {fill(TEXTS.all_lede, { تعداد: faNumber(products.length) })}
          </p>
        </div>

        <div className={s.tools}>
          <label className={s.search}>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
              <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
              <path d="m20 20-4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <input
              type="search"
              placeholder={TEXTS.search_hint}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <label className={s.sort}>
            {TEXTS.sort_label}
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
              {SORTS.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </header>

      {/* Sticky category bar */}
      <div className={s.shelfBar}>
        <div ref={chipsRef} className={s.shelfChips} role="navigation" aria-label="دسته‌بندی‌ها">
          <ShelfChip
            label={TEXTS.search_everything}
            icon="▦"
            count={products.length}
            on={!flat && active === 'all'}
            onClick={() => jump('all')}
          />
          {SHELVES.filter((sh) => rows.some((r) => r.shelf.id === sh.id)).map((sh) => (
            <ShelfChip
              key={sh.id}
              label={sh.label}
              icon={sh.icon}
              count={rows.find((r) => r.shelf.id === sh.id)?.items.length ?? 0}
              on={!flat && active === sh.id}
              onClick={() => jump(sh.id)}
            />
          ))}
        </div>
      </div>

      {flat ? (
        <>
          <p className={s.resultNote}>
            {filterLabel && !q ? `${fill(TEXTS.search_in, { دسته: filterLabel })} ` : ''}
            {fill(TEXTS.search_found, { تعداد: faNumber(found.length) })}
            <button
              className={s.resultClear}
              onClick={() => {
                setQuery('');
                setParams({}, { replace: true });
              }}
            >
              {TEXTS.search_clear_filter}
            </button>
          </p>
          {found.length ? (
            <div className={c.grid}>
              {found.map((p) => (
                <ProductCard key={p.slug} product={p} />
              ))}
            </div>
          ) : (
            <div className={s.empty}>
              <p className={s.emptyIcon} aria-hidden>
                🥐
              </p>
              <p className={s.emptyTitle}>{TEXTS.search_none}</p>
              <p className={s.emptyCopy}>{TEXTS.search_none_copy}</p>
              <button className={s.more} onClick={() => setQuery('')}>
                {TEXTS.search_clear}
              </button>
            </div>
          )}
        </>
      ) : (
        rows.map(({ shelf, items }, i) => (
          <ShelfRow key={shelf.id} shelf={shelf} items={items} hint={!swiped && i === 0} onSwiped={markSwiped} />
        ))
      )}
    </PageShell>
  );
}

function ShelfChip(props: { label: string; icon: string; count: number; on: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      className={`${s.shelfChip} ${props.on ? s.shelfChipOn : ''}`}
      aria-current={props.on ? 'true' : undefined}
      onClick={props.onClick}
    >
      <span className={s.shelfChipIcon} aria-hidden>
        {props.icon}
      </span>
      {props.label}
      <span className={s.shelfChipCount}>{faNumber(props.count)}</span>
    </button>
  );
}

/** One category: a heading and a row of cards that slides sideways. */
function ShelfRow(props: { shelf: Shelf; items: Product[]; hint: boolean; onSwiped: () => void }) {
  const { shelf, items, hint, onSwiped } = props;
  const track = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const [active, setActive] = useState(0);
  useDragScroll(track, { onUserScroll: onSwiped });

  // RTL: scrollLeft is 0 at the start (right) and goes negative towards the end (left).
  const measure = () => {
    const el = track.current;
    if (!el) return;
    const travelled = Math.abs(el.scrollLeft);
    const max = el.scrollWidth - el.clientWidth;
    setEdge({ start: travelled < 4, end: travelled > max - 4 });
    setActive(max > 0 ? Math.round((travelled / max) * (items.length - 1)) : 0);
  };

  useEffect(() => {
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [items]);

  const slide = (towardsEnd: boolean) => {
    const el = track.current;
    if (!el) return;
    const step = el.clientWidth * 0.8;
    el.scrollBy({ left: towardsEnd ? -step : step, behavior: 'smooth' });
  };

  return (
    <section id={`shelf-${shelf.id}`} className={s.shelf} aria-labelledby={`shelf-title-${shelf.id}`}>
      <header className={s.shelfHead}>
        <h2 id={`shelf-title-${shelf.id}`} className={s.shelfTitle}>
          <span className={s.shelfIcon} aria-hidden>
            {shelf.icon}
          </span>
          {shelf.label}
        </h2>
        <span className={s.shelfCount}>{fill(TEXTS.shelf_count, { تعداد: faNumber(items.length) })}</span>
      </header>

      <div className={`${s.rail} ${edge.start ? '' : s.railFadeStart} ${edge.end ? '' : s.railFadeEnd}`}>
        <div ref={track} className={s.track} onScroll={measure}>
          {items.map((p) => (
            <div key={p.slug} className={s.slot}>
              <ProductCard product={p} compact />
            </div>
          ))}
        </div>
        {hint && (
          <div className={s.swipeHint} aria-hidden>
            <span className={s.swipeFinger}>👆</span>
            <span className={s.swipeText}>{TEXTS.swipe_hint}</span>
          </div>
        )}
        {!edge.start && (
          <button type="button" className={`${s.arrow} ${s.arrowStart}`} onClick={() => slide(false)} aria-label="قبلی">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden>
              <path d="m9 6 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        )}
        {!edge.end && (
          <button type="button" className={`${s.arrow} ${s.arrowEnd}`} onClick={() => slide(true)} aria-label="بعدی">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden>
              <path d="m15 6-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        )}
      </div>

      {/* phones: where you are in the row */}
      {items.length > 1 && (
        <div className={s.dots} aria-hidden>
          {items.map((p, i) => (
            <i key={p.slug} className={i === active ? s.dotOn : ''} />
          ))}
        </div>
      )}
    </section>
  );
}
