import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PageShell } from '../../components/layout/PageShell';
import { Icon } from '../../components/ui/Icon';
import { products, type Category, type Product } from '../../data/products';
import { useCart } from '../../state/cart';
import { useDeliveryLocation } from '../../state/location';
import { DEAL } from '../../lib/deal';
import { asset, faIndex, faNumber, toman } from '../../lib/format';
import { MoreShelf } from '../../components/ui/MoreShelf';
import s from './Collection.module.css';

export type Filter = 'all' | Category | 'cafe';

/** How many pastries the home page shows before the "see all" shelf. */
const HOME_LIMIT = 6;

/** Pastries floating in the hero showcase (main, back-left, front). */
const HERO_PASTRIES = ['butter-croissant', 'pistachio-new-york-roll', 'pain-au-chocolat'];

export const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: `همه شیرینی‌ها • ${faNumber(products.length)}` },
  { id: 'classic', label: 'کلاسیک' },
  { id: 'chocolate', label: 'شکلاتی' },
  { id: 'fruit', label: 'میوه‌ای' },
  { id: 'cafe', label: 'سفارش کافه' },
];

/** Does this product belong under the chosen filter chip? */
export const matchesFilter = (p: Product, f: Filter) =>
  f === 'all' ? true : f === 'cafe' ? Boolean(p.forCafe) : p.category === f;

export default function Collection() {
  const [filter, setFilter] = useState<Filter>('all');
  const visible = products.filter((p) => matchesFilter(p, filter));

  return (
    <PageShell>
      <section className={s.top}>
        <div className={s.intro}>
          <p className={s.edition}>
            <span className={s.dot} aria-hidden />
            کالکشن وینوازری ۲۰۲۶ • پخت محدود روزانه
          </p>
          <h1 className={s.heading}>
            {faNumber(products.length)} روایت
            <br />
            از یک <em className={s.accentWord}>وسوسه</em>
          </h1>
          <p className={s.lede}>
            اینجا هر شیرینی داستان زندگی خودشو داره؛ از لایه اول تا آخرین خرده. جعبه دلخواهت را بساز.
          </p>

          <ul className={s.perks} aria-label="ویژگی‌ها">
            <li>
              <span aria-hidden>🤲</span>دست‌ساز
            </li>
            <li>
              <span aria-hidden>⏳</span>آرام‌تخمیر
            </li>
            <li>
              <span aria-hidden>🔥</span>تازه از فر
            </li>
          </ul>

          <div className={s.ctaRow}>
            <a href="#pastries" className={s.cta}>
              جعبه‌ات رو بچین
              <span className={s.ctaArrow} aria-hidden>
                ↓
              </span>
            </a>
            <p className={s.note}>
              <Icon src="icons/truck-16-accent.svg" size={16} />
              ارسال با جعبه محافظ در بازه انتخابی شما
            </p>
          </div>
        </div>

        <div className={s.showcase} aria-hidden>
          <span className={s.plate} />
          {HERO_PASTRIES.map((slug, i) => {
            const p = products.find((x) => x.slug === slug);
            return p ? <img key={slug} src={asset(p.images.floating ?? p.images.portrait)} alt="" className={s[`hero${i}`]} /> : null;
          })}
          <span className={s.sticker}>
            <strong>{faNumber(products.length)}</strong>
            طعم تازه
          </span>
        </div>
      </section>

      <div className={s.filters} id="pastries">
        <div className={s.categories} role="tablist" aria-label="دسته‌بندی">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              role="tab"
              aria-selected={filter === f.id}
              className={`${s.filter} ${filter === f.id ? s.filterActive : ''}`}
              onClick={() => setFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>
        <button className={s.sort}>
          مرتب‌سازی: پیشنهاد چوکوبار
          <Icon src="icons/chevron-down.svg" size={16} />
        </button>
      </div>

      <div className={s.grid}>
        {visible.slice(0, HOME_LIMIT).map((p) => (
          <ProductCard key={p.slug} product={p} />
        ))}
      </div>

      <MoreShelf
        shown={visible.slice(0, HOME_LIMIT)}
        rest={visible.slice(HOME_LIMIT)}
        filter={filter}
      />
    </PageShell>
  );
}

/** `compact`: the smaller card used in sideways rows on phones */
export function ProductCard({ product, compact = false }: { product: Product; compact?: boolean }) {
  const { add } = useCart();
  const { ensure } = useDeliveryLocation();
  /** «دونه‌ای» = 1 piece, «۴ عدد» = a pack of DEAL.buy */
  const [pack, setPack] = useState<'one' | 'four'>('one');
  const stock = product.stock;
  const soldOut = stock === 0;
  const low = stock !== undefined && stock > 0 && stock <= 3;
  const fourOk = stock === undefined || stock >= DEAL.buy;
  const showPacks = !product.noDeal;
  const howMany = showPacks && pack === 'four' && fourOk ? DEAL.buy : 1;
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
            {soldOut ? 'امروز تموم شد' : low ? `فقط ${faNumber(stock)} تا مونده` : `موجودی: ${faNumber(stock)} عدد`}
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
        {showPacks && (
          <div className={s.packs} role="radiogroup" aria-label="تعداد">
            <button
              type="button"
              role="radio"
              aria-checked={pack === 'one' || !fourOk}
              className={`${s.pack} ${pack === 'one' || !fourOk ? s.packOn : ''}`}
              onClick={() => setPack('one')}
            >
              <span className={s.packLabel}>{product.variants?.some((v) => v.id === 'slice') ? 'اسلایسی' : 'دونه‌ای'}:</span>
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
              <span className={s.packLabel}>{faNumber(DEAL.buy)} عدد:</span>
              <PackPrice value={product.price * DEAL.pay} />
            </button>
          </div>
        )}
        {!showPacks && (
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
          {soldOut ? 'فردا دوباره می‌پزیم' : 'میخرمش'}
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


