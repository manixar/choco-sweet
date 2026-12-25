import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { useDragScroll } from '../../lib/useDragScroll';
import { products, type Product } from '../../data/products';
import { fill, TEXTS } from '../../data/site';
import { asset, faNumber, toman } from '../../lib/format';
import s from './MoreShelf.module.css';

type Props = {
  /** Pastries already on the page (left out of the conveyor when possible). */
  shown: Product[];
  /** Pastries the visitor hasn't seen yet in the current filter. */
  rest: Product[];
  /** Current category filter, forwarded to the full collection page. */
  filter: string;
};

/**
 * A little bakery "conveyor belt" of the pastries that didn't fit on the
 * home page, with a playful call to open the full collection.
 */
export function MoreShelf({ shown, rest, filter }: Props) {
  // slides by itself; a finger swipes it, a mouse drags it, both ways
  const beltRef = useRef<HTMLDivElement>(null);
  useDragScroll(beltRef, { autoplay: 34, loop: true });

  const shownSlugs = new Set(shown.map((p) => p.slug));
  // Prefer the unseen pastries of this filter; fall back to everything else.
  const belt = rest.length ? rest : products.filter((p) => !shownSlugs.has(p.slug));
  const total = rest.length || products.length;

  // Repeat so the conveyor is always wider than the screen, then double it
  // for a seamless loop (the position wraps at exactly half the width).
  const loop: Product[] = [];
  while (belt.length && loop.length < 14) loop.push(...belt);
  const track = [...loop, ...loop];

  const to = filter === 'all' ? '/collection' : `/collection?cat=${filter}`;

  return (
    <section className={s.shelf} aria-labelledby="more-shelf-title">
      <div ref={beltRef} className={s.belt} aria-hidden>
        <div className={s.track}>
          {track.map((p, i) => (
            <Link
              key={`${p.slug}-${i}`}
              to={`/product/${p.slug}`}
              className={s.plate}
              style={{ ['--i' as string]: i % 5 }}
              tabIndex={-1}
              draggable={false}
            >
              <img src={asset(p.images.thumb ?? p.images.portrait)} alt="" loading="lazy" draggable={false} />
              <span className={s.tag}>{p.variants ? 'از ' : ''}{toman(p.price)}</span>
            </Link>
          ))}
        </div>
      </div>

      <div className={s.copy}>
        <p className={s.kicker}>
          <span className={s.steam} aria-hidden>
            <i />
            <i />
            <i />
          </span>
          {TEXTS.more_kicker}
        </p>
        <h2 id="more-shelf-title" className={s.title}>
          {TEXTS.more_title}
        </h2>
        <p className={s.lede}>
          {fill(rest.length ? TEXTS.more_lede : TEXTS.more_lede_all, { تعداد: faNumber(total) })}
        </p>
        <Link to={to} className={s.cta}>
          {TEXTS.more_cta}
          <span className={s.ctaArrow} aria-hidden>
            ←
          </span>
        </Link>
      </div>
    </section>
  );
}
