import { PageShell } from '../../components/layout/PageShell';
import { Icon } from '../../components/ui/Icon';
import { Action, OrderedPastry, ui } from '../../components/ui/ui';
import { getLastOrder, isPickup } from '../../data/order';
import { faNumber } from '../../lib/format';
import { asset } from '../../lib/format';
import s from './Confirmation.module.css';
import { TEXTS, fill } from '../../data/texts';
import { CardTransfer } from '../../components/payment/CardTransfer';
import { BUSINESS } from '../../data/business';

export default function Confirmation() {
  const o = getLastOrder();
  const unpaid = o.status === 'awaiting_payment';
  const byCard = unpaid && o.payment === 'card' && Boolean(BUSINESS.card.number);
  const onDelivery = unpaid && o.payment === 'cod';
  const eyebrow = o.sample
    ? 'نمونه سفارش • پرداخت موفق'
    : byCard
      ? TEXTS.done_card
      : onDelivery
        ? TEXTS.done_cod
        : unpaid
          ? TEXTS.done_unpaid
          : TEXTS.done_paid;
  const lede = byCard
    ? TEXTS.done_copy_card
    : onDelivery
      ? isPickup(o)
        ? TEXTS.done_copy_cod_pickup
        : TEXTS.done_copy_cod
      : unpaid
        ? TEXTS.done_copy_unpaid
        : TEXTS.done_copy;
  return (
    <PageShell>
      <div className={s.grid}>
        <div className={s.content}>
          <header className={s.heading}>
            <div className={s.statement}>
              <span className={s.seal}>
                <Icon src="icons/check-32.svg" size={32} />
              </span>
              <div className={s.statementCopy}>
                <p className={s.eyebrow}>{eyebrow}</p>
                <h1 className={s.title}>{TEXTS.done_title}</h1>
              </div>
            </div>
            <p className={s.lede}>{lede}</p>
          </header>

          {byCard && <CardTransfer order={o} />}

          <section className={`${ui.card} ${s.receipt}`} aria-label="جزئیات سفارش">
            <div className={s.receiptHead}>
              <h2 className={s.receiptTitle}>{TEXTS.done_details}</h2>
              <p className={s.orderNumber} dir="ltr">
                {o.number}
              </p>
            </div>

            <div className={ui.pastryRow}>
              {o.items.map((it) => (
                <OrderedPastry key={it.name} name={it.name} meta={it.meta} image={it.image} />
              ))}
            </div>

            <div className={ui.divider} />

            <div className={s.paid}>
              <div className={s.paidStatus}>
                <p className={s.paidLabel}>{o.paidVia}</p>
                <p className={s.paidDate}>{o.paidAt}</p>
              </div>
              <div className={s.paidAmount}>
                <p className={s.amount}>{o.total}</p>
                <p className={s.breakdown}>{o.breakdown}</p>
              </div>
            </div>

            <div className={ui.divider} />

            <div className={s.delivery}>
              <p className={s.deliveryDate}>{o.deliveryWindow ? fill(TEXTS.done_window, { زمان: o.deliveryWindow }) : TEXTS.done_window_later}</p>
              <p className={s.deliveryAddress}>
                {o.recipient} • {o.address}
              </p>
              <p className={s.deliveryType}>
                {isPickup(o) ? TEXTS.sum_pickup : TEXTS.ship_courier} • {TEXTS.done_box}
              </p>
            </div>
          </section>

          <div className={s.actions}>
            <Action icon="icons/package-search.svg" to="/order/tracking" className={s.actionTrack}>
              {TEXTS.done_track}
            </Action>
            <Action icon="icons/arrow-right-light.svg" variant="secondary" to="/" className={s.actionBack}>
              {TEXTS.done_back}
            </Action>
          </div>
        </div>

        <aside className={`${ui.card} ${s.gift}`} aria-label="بسته‌بندی چوکوبار">
          <img src={asset('decor/packaging-glow.svg')} alt="" aria-hidden className={s.giftGlow} />
          <p className={s.giftBrand}>چوکوبار</p>
          <p className={s.giftOverline}>{TEXTS.done_gift_line}</p>
          <img src={asset('decor/gift-box.png')} alt="جعبه هدیه چوکوبار" className={s.giftBox} />
          <div className={s.giftMessage}>
            <p className={s.giftHeading}>{fill(TEXTS.done_gift_title, { تعداد: faNumber(o.count) })}</p>
            <p className={s.giftCopy}>{TEXTS.done_gift_copy}</p>
          </div>
        </aside>
      </div>
    </PageShell>
  );
}
