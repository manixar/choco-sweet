import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../state/auth';
import { PageShell } from '../../components/layout/PageShell';
import { Icon } from '../../components/ui/Icon';
import { Action, CheckoutProgress, OrderSummary, PageIntro, ui } from '../../components/ui/ui';
import { untilNextFree } from '../../lib/deal';
import { useCart } from '../../state/cart';
import { asset, faNumber, toman } from '../../lib/format';
import l from '../../styles/checkout-layout.module.css';
import s from './Cart.module.css';
import { TEXTS, fill } from '../../data/texts';

export default function Cart() {
  const { lines, setQty, remove, shipping, method } = useCart();
  const { requireLogin } = useAuth();
  const navigate = useNavigate();

  return (
    <PageShell>
      <div className={l.grid}>
        <div className={l.intro}>
          <PageIntro
            eyebrow={TEXTS.cart_eyebrow}
            title={TEXTS.cart_title}
            copy={TEXTS.cart_copy}
          />
        </div>
        <div className={l.fullRow}>
          <CheckoutProgress current={1} />
        </div>

        <section className={`${l.mainCol} ${s.items}`} aria-label="اقلام سبد">
          {lines.length === 0 && (
            <div className={`${ui.card} ${s.empty}`}>
              <p>{TEXTS.cart_empty}</p>
              <Action to="/" variant="secondary">
                {TEXTS.cart_empty_button}
              </Action>
            </div>
          )}

          {lines.map(({ product, qty, free, lineTotal }) => (
            <article key={product.slug} className={`${ui.card} ${s.item}`}>
              <img src={asset(product.images.cart ?? product.images.portrait)} alt={product.name} className={s.image} />
              <div className={s.info}>
                <h2 className={s.name}>{product.name}</h2>
                <p className={s.unit}>
                  هر عدد {toman(product.price)}{product.weightGrams > 0 && ` • ${faNumber(product.weightGrams)} گرم`}
                </p>
                <div className={s.qty}>
                  <button className={s.qtyButton} onClick={() => setQty(product.slug, qty + 1)} aria-label="افزایش">
                    <Icon src="icons/plus-14-light.svg" size={14} />
                  </button>
                  <span aria-live="polite">{faNumber(qty)}</span>
                  <button className={s.qtyButton} onClick={() => setQty(product.slug, qty - 1)} aria-label="کاهش">
                    <Icon src="icons/minus.svg" size={14} />
                  </button>
                </div>
              </div>
              <div className={s.lineTotal}>
                <p className={s.price}>
                  {free > 0 && <s className={s.was}>{toman(product.price * qty)}</s>}
                  {toman(lineTotal)}
                </p>
                {free > 0 ? (
                  <span className={s.gift}>{fill(TEXTS.cart_gift, { تعداد: faNumber(free) })}</span>
                ) : (
                  untilNextFree(qty, product) === 1 && (
                    <span className={s.hint}>{TEXTS.cart_gift_hint}</span>
                  )
                )}
                <button className={s.remove} onClick={() => remove(product.slug)}>
                  <Icon src="icons/trash.svg" size={14} />
                  {TEXTS.cart_remove}
                </button>
              </div>
            </article>
          ))}

          <div className={s.delivery}>
            <Icon src="icons/truck-26.svg" size={26} />
            <div className={s.deliveryText}>
              <p className={s.deliveryTitle}>{TEXTS.cart_delivery_title}</p>
              <p className={s.deliveryCopy}>{TEXTS.cart_delivery_copy}</p>
            </div>
            <p className={s.estimate}>{shipping > 0 ? fill(TEXTS.cart_fee, { مبلغ: toman(shipping) }) : method === 'pickup' ? TEXTS.cart_fee_pickup : TEXTS.cart_fee_later}</p>
          </div>

          <Link to="/" className={s.back}>
            <Icon src="icons/arrow-right-16.svg" size={16} />
            {TEXTS.cart_back}
          </Link>
        </section>

        <div className={l.asideCol}>
          <OrderSummary
            actionLabel={TEXTS.cart_next}
            onAction={lines.length ? () => requireLogin(() => navigate('/checkout/shipping')) : undefined}
          />
        </div>
      </div>
    </PageShell>
  );
}
