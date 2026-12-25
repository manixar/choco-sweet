import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PageShell } from '../../components/layout/PageShell';
import { Icon } from '../../components/ui/Icon';
import { categories, products, type Category, type Product } from '../../data/products';
import { useCart } from '../../state/cart';
import { useDeliveryLocation } from '../../state/location';
import { fill, GROUPS, HOME, TEXTS } from '../../data/site';
import { dealFor } from '../../lib/deal';
import { asset, faIndex, faNumber, toman } from '../../lib/format';
import { BirthdayCard, BIRTHDAY_CATEGORY } from '../../components/birthday/BirthdayCard';
import { MoreShelf } from '../../components/ui/MoreShelf';
import s from './Collection.module.css';

/** 'all', a category, or a group made in the admin panel (e.g. «سفارش کافه») */
export type Filter = 'all' | Category;

/** Built on every call, because categories and products can arrive from the server later. */
export const getFilters = (): { id: Filter; label: string }[] => [
  { id: 'all', label: `${TEXTS.filter_all} • ${faNumber(products.length)}` },
  ...categories.filter((c) => products.some((p) => p.category === c.id)).map(({ id, label }) => ({ id, label })),
  ...GROUPS.filter((g) => products.some((p) => g.slugs.includes(p.slug))).map(({ id, label }) => ({ id, label })),
];

/** Does this product belong under the chosen filter chip? */
export const matchesFilter = (p: Product, f: Filter) =>
  f === 'all' || p.category === f || Boolean(GROUPS.find((g) => g.id === f)?.slugs.includes(p.slug));

export default function Collection() {
  const [filter, setFilter] = useState<Filter>('all');
  const navigate = useNavigate();
  const visible = products.filter((p) => matchesFilter(p, filter));
  // the first look is short (its size is set in the admin panel); a chosen category shows all it has
  const shown = filter === 'all' ? visible.slice(0, HOME.limit) : visible;

  return (
    <PageShell>
      <section className={s.top}>
        <div className={s.intro}>
          <p className={s.edition}>
            <span className={s.dot} aria-hidden />
            {TEXTS.home_edition}
          </p>
          <h1 className={s.heading}>
            {fill(TEXTS.home_title_1, { تعداد: faNumber(products.length) })}
            <br />
            {TEXTS.home_title_2} <em className={s.accentWord}>{TEXTS.home_title_accent}</em>
          </h1>
          <p className={s.lede}>
            {TEXTS.home_lede}
          </p>

          <ul className={s.perks} aria-label="ویژگی‌ها">
            {HOME.perks.map((p, i) => (
              <li key={i}>
                <span aria-hidden>{p.icon}</span>{p.text}
              </li>
            ))}
          </ul>

          <div className={s.ctaRow}>
            <a href="#pastries" className={s.cta}>
              {TEXTS.home_cta}
              <span className={s.ctaArrow} aria-hidden>
                ↓
              </span>
            </a>
            <p className={s.note}>
              <Icon src="icons/truck-16-accent.svg" size={16} />
              {TEXTS.home_note}
            </p>
          </div>
        </div>

        <div className={s.showcase} aria-hidden>
          <span className={s.plate} />
          {HOME.hero.map((slug, i) => {
            const p = products.find((x) => x.slug === slug);
            return p ? <img key={slug} src={asset(p.images.floating ?? p.images.portrait)} alt="" className={s[`hero${i}`]} /> : null;
          })}
          <span className={s.sticker}>
            <strong>{faNumber(products.length)}</strong>
            {TEXTS.home_sticker}
          </span>
        </div>
      </section>

      <BirthdayCard
        onShowCakes={() => {
          setFilter(BIRTHDAY_CATEGORY);
          document.getElementById('pastries')?.scrollIntoView({ behavior: 'smooth' });
        }}
      />

      <div className={s.filters} id="pastries">
        <div className={s.categories} role="tablist" aria-label="دسته‌بندی">
          {getFilters().map((f) => (
            <button
              key={f.id}
              role="tab"
              aria-selected={filter === f.id}
              className={`${s.filter} ${filter === f.id ? s.filterActive : ''}`}
              onClick={() => (f.id === 'all' ? navigate('/collection') : setFilter(f.id))}
            >
              {f.label}
            </button>
          ))}
        </div>
        <button className={s.sort}>
          {TEXTS.sort_label} {TEXTS.sort_featured}
          <Icon src="icons/chevron-down.svg" size={16} />
        </button>
      </div>

      <div className={s.grid}>
        {shown.map((p) => (
          <ProductCard key={p.slug} product={p} />
        ))}
      </div>

      <MoreShelf
        shown={shown}
        rest={visible.slice(shown.length)}
        filter="all"
      />
    </PageShell>
  );
}

/** `compact`: the smaller card used in sideways rows on phones */
export function ProductCard({ product, compact = false }: { product: Product; compact?: boolean }) {
  const { add } = useCart();
  const { ensure } = useDeliveryLocation();
  /** «دونه‌ای» = 1 piece, «۴ عدد» = as many as the offer needs */
  const [pack, setPack] = useState<'one' | 'four'>('one');
  const stock = product.stock;
  const soldOut = stock === 0;
  const low = stock !== undefined && stock > 0 && stock <= 3;
  const deal = dealFor(product);
  const fourOk = Boolean(deal) && (stock === undefined || stock >= deal!.buy);
  const howMany = deal && pack === 'four' && fourOk ? deal.buy : 1;
  return (
    <article className={`${s.card} ${compact ? s.cardCompact : ''}`}>
      <div className={s.stage}>
        <img src={asset('decor/stage-glow.svg')} alt="" className={s.glow} />
        <img src={asset(product.images.portrait)} alt={product.name} className={s.portrait} draggable={false} />
        <span className={s.number}>{faIndex(product.index)}</span>
        {product.badge && <span className={s.badge}>{product.badge}</span>}
        {stock !== undefined && (
          <span className={`${s.stock} ${low ? s.stockLow : ''} ${soldOut ? s.stockOut : ''}`}>
            <i aria-hidden />
            {soldOut ? TEXTS.card_sold_out : low ? fill(TEXTS.card_low, { تعداد: faNumber(stock) }) : fill(TEXTS.card_stock, { تعداد: faNumber(stock) })}
          </span>
        )}
      </div>
      <div className={s.info}>
        <h2 className={s.title}>
          {product.hasPage ? (
            <Link to={`/product/${product.slug}`} className={s.titleLink}>
              {product.name}
            </Link>
          ) : (
            product.name
          )}
        </h2>
        {deal && (
          <div className={s.packs} role="radiogroup" aria-label="تعداد">
            <button
              type="button"
              role="radio"
              aria-checked={pack === 'one' || !fourOk}
              className={`${s.pack} ${pack === 'one' || !fourOk ? s.packOn : ''}`}
              onClick={() => setPack('one')}
            >
              <span className={s.packLabel}>{product.variants?.some((v) => v.id === 'slice') ? TEXTS.card_slice : TEXTS.card_one}:</span>
              <PackPrice value={product.price} />
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={pack === 'four' && fourOk}
              disabled={!fourOk}
              className={`${s.pack} ${pack === 'four' && fourOk ? s.packOn : ''}`}
              onClick={() => setPack('four')}
            >
              <span className={s.packLabel}>{faNumber(deal.buy)} عدد:</span>
              <PackPrice value={product.price * deal.pay} />
            </button>
          </div>
        )}
        {!deal && (
          <div className={s.purchase}>
            <span className={s.price}>{toman(product.price)}</span>
          </div>
        )}
        <button
          type="button"
          className={s.buy}
          disabled={soldOut}
          onClick={() => {
            ensure(() => {
              for (let i = 0; i < howMany; i++) add(product.slug);
            });
          }}
        >
          {soldOut ? TEXTS.sold_out_button : TEXTS.buy_button}
          {!soldOut && howMany > 1 && <span className={s.buyQty}>{faNumber(howMany)} تا</span>}
        </button>
      </div>
    </article>
  );
}

/** 75000 → big «۷۵» + small «٬۰۰۰» + «تومان» */
function PackPrice({ value }: { value: number }) {
  const round = value % 1000 === 0;
  return (
    <span className={s.packPrice}>
      <span className={s.packNumber} dir="ltr">
        <b>{faNumber(round ? value / 1000 : value)}</b>
        {round && <small>٬۰۰۰</small>}
      </span>
      <small className={s.packToman}>تومان</small>
    </span>
  );
}


