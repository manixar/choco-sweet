import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { PageShell } from '../../components/layout/PageShell';
import { Icon } from '../../components/ui/Icon';
import { CheckoutProgress, OptionTile, OrderedPastry, OrderSummary, PageIntro, ui } from '../../components/ui/ui';
import { useCart } from '../../state/cart';
import { placeOrder } from '../../data/order';
import { useAuth } from '../../state/auth';
import { hasApi } from '../../services/api';
import { submitOrder } from '../../services/orders';
import { currentShipping } from '../../state/checkout';
import { formatMobile } from '../../lib/persian';
import { asset, faNumber, toman } from '../../lib/format';
import l from '../../styles/checkout-layout.module.css';
import s from './Review.module.css';

export default function Review() {
  const navigate = useNavigate();
  const { lines, subtotal, discount, shipping, total, clear } = useCart();
  const [payment, setPayment] = useState<'online' | 'wallet' | 'snappay'>('online');
  const [accepted, setAccepted] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { session, requireLogin } = useAuth();
  const delivery = currentShipping();
  if (!delivery) return <Navigate to="/checkout/shipping" replace />;

  return (
    <PageShell>
      <div className={l.grid}>
        <div className={l.intro}>
          <PageIntro
            eyebrow="بازبینی نهایی جعبه شما"
            title="یک قدم تا اولین گاز"
            copy="نشانی، زمان تحویل و انتخاب‌ها را بررسی کنید؛ سپس روش پرداخت را انتخاب کنید."
          />
        </div>
        <div className={l.fullRow}>
          <CheckoutProgress current={3} />
        </div>

        <div className={`${l.mainCol} ${s.column}`}>
          <section className={`${ui.card} ${s.shipping}`} aria-label="اطلاعات تحویل">
            <div className={s.shippingHead}>
              <h2 className={s.recipient}>تحویل به {delivery.recipient}</h2>
              <Link to="/checkout/shipping" className={s.edit}>
                ویرایش اطلاعات
              </Link>
            </div>
            <p className={s.address}>
              {delivery.method === 'pickup' ? 'دریافت حضوری از کارگاه چوکوبار' : `${delivery.city}، ${delivery.address}`}
            </p>
            <div className={s.preview}>
              <p className={s.schedule}>
                <Icon src="icons/truck-18-accent.svg" size={18} />
                {delivery.method === 'pickup' ? 'دریافت حضوری' : 'پیک محافظ تازگی'} • {delivery.slot}
              </p>
              <p className={s.phone}>
                همراه: <bdi dir="ltr">{formatMobile(delivery.mobile)}</bdi>
              </p>
            </div>
            {delivery.note && <p className={s.note}>یادداشت شما: {delivery.note}</p>}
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

          <section className={`${ui.card} ${s.payment}`} aria-label="روش پرداخت">
            <h2 className={s.paymentHeading}>روش پرداخت</h2>
            <div className={s.options}>
              <OptionTile name="payment" selected={payment === 'online'} onSelect={() => setPayment('online')} className={s.option}>
                <span className={s.optionText}>
                  <span className={`${s.optionTitle} ${payment === 'online' ? s.optionSelectedTitle : ''}`}>
                    پرداخت آنلاین امن
                  </span>
                  <span className={`${s.optionHint} ${payment === 'online' ? s.optionSelectedHint : ''}`}>
                    با کارت‌های عضو شتاب
                  </span>
                </span>
              </OptionTile>
              <OptionTile name="payment" selected={payment === 'wallet'} onSelect={() => setPayment('wallet')} className={s.option}>
                <span className={s.optionText}>
                  <span className={`${s.optionTitle} ${payment === 'wallet' ? s.optionSelectedTitle : ''}`}>
                    کیف پول چوکوبار
                  </span>
                  <span className={`${s.optionHint} ${payment === 'wallet' ? s.optionSelectedHint : ''}`}>
                    موجودی: ۰ تومان • نیاز به شارژ
                  </span>
                </span>
              </OptionTile>
              <OptionTile name="payment" selected={payment === 'snappay'} onSelect={() => setPayment('snappay')} className={s.option}>
                <span className={s.optionText}>
                  <span className={`${s.optionTitle} ${payment === 'snappay' ? s.optionSelectedTitle : ''}`}>
                    پرداخت با اسنپ‌پی
                  </span>
                  <span className={`${s.optionHint} ${payment === 'snappay' ? s.optionSelectedHint : ''}`}>
                    الان بخر، در ۴ قسط پرداخت کن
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
              شرایط خرید و ارسال چوکوبار را می‌پذیرم.
            </label>
          </section>
        </div>

        <div className={l.asideCol}>
          <OrderSummary
            actionLabel={busy ? 'در حال ثبت سفارش…' : 'ثبت سفارش و پرداخت'}
            onAction={async () => {
              if (!accepted || !lines.length || busy) return;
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
                await submitOrder(lines, delivery, session.token);
                clear();
                navigate('/order/confirmed');
              } catch (e) {
                setError(e instanceof Error ? e.message : 'ثبت سفارش انجام نشد؛ دوباره امتحان کن.');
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
