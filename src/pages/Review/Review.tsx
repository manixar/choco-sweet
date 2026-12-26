import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { PageShell } from '../../components/layout/PageShell';
import { Icon } from '../../components/ui/Icon';
import { CheckoutProgress, OptionTile, OrderedPastry, OrderSummary, PageIntro, ui } from '../../components/ui/ui';
import { useCart } from '../../state/cart';
import { placeOrder } from '../../data/order';
import { useAuth } from '../../state/auth';
import { ApiError, hasApi } from '../../services/api';
import { submitOrder } from '../../services/orders';
import { currentShipping } from '../../state/checkout';
import { formatMobile } from '../../lib/persian';
import { asset, faNumber, toman } from '../../lib/format';
import l from '../../styles/checkout-layout.module.css';
import s from './Review.module.css';
import { TEXTS, fill } from '../../data/texts';

export default function Review() {
  const navigate = useNavigate();
  const { lines, subtotal, discount, shipping, total, clear, location, needsPlace, quoting, quoteToken, requote } = useCart();
  const [payment, setPayment] = useState<'online' | 'wallet' | 'snappay'>('online');
  const [accepted, setAccepted] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { session, requireLogin, refreshProfile } = useAuth();
  const delivery = currentShipping();
  if (!delivery || needsPlace) return <Navigate to="/checkout/shipping" replace />;

  return (
    <PageShell>
      <div className={l.grid}>
        <div className={l.intro}>
          <PageIntro
            eyebrow={TEXTS.rev_eyebrow}
            title={TEXTS.rev_title}
            copy={TEXTS.rev_copy}
          />
        </div>
        <div className={l.fullRow}>
          <CheckoutProgress current={3} />
        </div>

        <div className={`${l.mainCol} ${s.column}`}>
          <section className={`${ui.card} ${s.shipping}`} aria-label="اطلاعات تحویل">
            <div className={s.shippingHead}>
              <h2 className={s.recipient}>{fill(TEXTS.rev_to, { نام: delivery.recipient })}</h2>
              <Link to="/checkout/shipping" className={s.edit}>
                {TEXTS.rev_edit}
              </Link>
            </div>
            <p className={s.address}>
              {delivery.method === 'pickup' ? TEXTS.rev_pickup : `${delivery.city}، ${delivery.address}`}
            </p>
            <div className={s.preview}>
              <p className={s.schedule}>
                <Icon src="icons/truck-18-accent.svg" size={18} />
                {delivery.method === 'pickup' ? TEXTS.sum_pickup : TEXTS.ship_courier} • {delivery.slot}
              </p>
              <p className={s.phone}>
                {TEXTS.rev_mobile} <bdi dir="ltr">{formatMobile(delivery.mobile)}</bdi>
              </p>
            </div>
            {delivery.note && <p className={s.note}>{TEXTS.rev_note} {delivery.note}</p>}
          </section>

          <div className={ui.pastryRow}>
            {lines.map(({ product, qty }) => (
              <OrderedPastry
                key={product.slug}
                name={product.name}
                meta={`${faNumber(qty)} عدد • ${toman(product.price * qty)}`}
                image={product.images.thumb ?? product.images.portrait}
              />
            ))}
          </div>

          <section className={`${ui.card} ${s.payment}`} aria-label={TEXTS.rev_payment}>
            <h2 className={s.paymentHeading}>{TEXTS.rev_payment}</h2>
            <div className={s.options}>
              <OptionTile name="payment" selected={payment === 'online'} onSelect={() => setPayment('online')} className={s.option}>
                <span className={s.optionText}>
                  <span className={`${s.optionTitle} ${payment === 'online' ? s.optionSelectedTitle : ''}`}>
                    {TEXTS.rev_online}
                  </span>
                  <span className={`${s.optionHint} ${payment === 'online' ? s.optionSelectedHint : ''}`}>
                    {TEXTS.rev_online_hint}
                  </span>
                </span>
              </OptionTile>
              <OptionTile name="payment" selected={payment === 'wallet'} onSelect={() => setPayment('wallet')} className={s.option}>
                <span className={s.optionText}>
                  <span className={`${s.optionTitle} ${payment === 'wallet' ? s.optionSelectedTitle : ''}`}>
                    {TEXTS.rev_wallet}
                  </span>
                  <span className={`${s.optionHint} ${payment === 'wallet' ? s.optionSelectedHint : ''}`}>
                    {TEXTS.rev_wallet_hint}
                  </span>
                </span>
              </OptionTile>
              <OptionTile name="payment" selected={payment === 'snappay'} onSelect={() => setPayment('snappay')} className={s.option}>
                <span className={s.optionText}>
                  <span className={`${s.optionTitle} ${payment === 'snappay' ? s.optionSelectedTitle : ''}`}>
                    {TEXTS.rev_snappay}
                  </span>
                  <span className={`${s.optionHint} ${payment === 'snappay' ? s.optionSelectedHint : ''}`}>
                    {TEXTS.rev_snappay_hint}
                  </span>
                </span>
                <img src={asset('logo/snappay.webp')} alt="اسنپ‌پی" className={s.optionLogo} width={40} height={40} />
              </OptionTile>
            </div>
            <label className={s.terms}>
              <input
                type="checkbox"
                className="visually-hidden"
                checked={accepted}
                onChange={(e) => setAccepted(e.target.checked)}
              />
              <span className={`${s.checkbox} ${accepted ? '' : s.checkboxOff}`} aria-hidden>
                ✓
              </span>
              {TEXTS.rev_terms}
            </label>
          </section>
        </div>

        <div className={l.asideCol}>
          <OrderSummary
            actionLabel={busy ? TEXTS.rev_busy : TEXTS.rev_submit}
            onAction={async () => {
              if (!accepted || !lines.length || busy || quoting) return;
              setError('');
              if (!hasApi) {
                // demo mode: the order lives only in this browser
                placeOrder(lines, { subtotal, shipping, total, discount }, payment, delivery);
                clear();
                navigate('/order/confirmed');
                return;
              }
              if (!session?.token) return requireLogin();
              setBusy(true);
              try {
                await submitOrder(lines, delivery, session.token, location, total, quoteToken);
                refreshProfile();
                clear();
                navigate('/order/confirmed');
              } catch (e) {
                if (e instanceof ApiError && e.code === 'price_changed') {
                  requote(); // show the new price
                  refreshProfile(); // the birthday discount may have changed
                }
                setError(e instanceof Error ? e.message : TEXTS.rev_error);
              } finally {
                setBusy(false);
              }
            }}
          />
          {error && (
            <p className={s.orderError} role="alert">
              {error}
            </p>
          )}
        </div>
      </div>
    </PageShell>
  );
}
