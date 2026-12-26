import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from './Icon';
import { liveRules } from '../../lib/deal';
import { useCart } from '../../state/cart';
import { useAuth } from '../../state/auth';
import { birthdayText } from '../../lib/format';
import { asset, faNumber, toman } from '../../lib/format';
import s from './ui.module.css';
import { TEXTS, fill } from '../../data/texts';
import { BIRTHDAY } from '../../lib/delivery';

export { s as ui };

/* ---------- Action ---------- */
interface ActionProps {
  children: ReactNode;
  icon?: string;
  variant?: 'primary' | 'secondary';
  block?: boolean;
  to?: string;
  onClick?: () => void;
  className?: string;
  type?: 'button' | 'submit';
}

/** Pill button. The icon sits on the inline end (left in RTL), as in the design. */
export function Action({ children, icon, variant = 'primary', block, to, onClick, className, type = 'button' }: ActionProps) {
  const cls = [s.action, variant === 'primary' ? s.primary : s.secondary, block ? s.block : '', className ?? ''].join(' ');
  const content = (
    <>
      <span>{children}</span>
      {icon && <Icon src={icon} size={18} />}
    </>
  );
  return to ? (
    <Link to={to} className={cls} onClick={onClick}>
      {content}
    </Link>
  ) : (
    <button type={type} className={cls} onClick={onClick}>
      {content}
    </button>
  );
}

/* ---------- Page intro ---------- */
export function PageIntro({ eyebrow, title, copy }: { eyebrow: string; title: string; copy: string }) {
  return (
    <div className={s.intro}>
      <p className={s.introEyebrow}>{eyebrow}</p>
      <h1 className={s.introTitle}>{title}</h1>
      <p className={s.introCopy}>{copy}</p>
    </div>
  );
}

/* ---------- Checkout progress ---------- */
const STEPS = [TEXTS.step_1, TEXTS.step_2, TEXTS.step_3];

export function CheckoutProgress({ current }: { current: 1 | 2 | 3 }) {
  return (
    <ol className={s.progress} aria-label="مراحل خرید">
      {STEPS.map((label, i) => {
        const n = i + 1;
        const state = n < current ? 'done' : n === current ? 'current' : 'todo';
        const cls = state === 'done' ? s.stepDone : state === 'current' ? s.stepCurrent : s.stepTodo;
        return (
          <li key={label} className={`${s.step} ${cls}`} aria-current={state === 'current' ? 'step' : undefined}>
            <span className={s.stepIndicator}>{state === 'done' ? '✓' : faNumber(n)}</span>
            <span>{label}</span>
          </li>
        );
      })}
    </ol>
  );
}

/* ---------- Order summary ---------- */
export function OrderSummary({ actionLabel, to, onAction }: { actionLabel: string; to?: string; onAction?: () => void }) {
  const { lines, count, subtotal, discount, birthdayDiscount, hasCake, shipping, needsPlace, halfShipping, bigDiscount, shippingNotes, quoting, total, method } = useCart();
  const birthday = useAuth().session?.profile?.birthday;
  const percent = `${faNumber(birthday?.percent ?? BIRTHDAY.percent)}٪`;
  return (
    <aside className={`${s.card} ${s.glass} ${s.summary}`} aria-label="خلاصهٔ سفارش">
      <h2 className={s.summaryHeading}>{TEXTS.sum_title}</h2>
      <p className={s.summaryCount}>
        {fill(TEXTS.sum_count, { تعداد: faNumber(count), نوع: faNumber(lines.length) })}
      </p>
      <div className={s.totalRow}>
        <span className={s.totalLabel}>{TEXTS.sum_products}</span>
        <span className={s.totalAmount}>{toman(subtotal)}</span>
      </div>
      {discount > 0 && (
        <div className={`${s.totalRow} ${s.giftRow}`}>
          <span className={s.totalLabel}>🎁 {liveRules().length === 1 ? liveRules()[0].title : TEXTS.sum_gift}</span>
          <span className={s.totalAmount}>− {toman(discount)}</span>
        </div>
      )}
      {birthdayDiscount > 0 && (
        <div className={`${s.totalRow} ${s.giftRow}`}>
          <span className={s.totalLabel}>{fill(TEXTS.sum_birthday, { درصد: percent })}</span>
          <span className={s.totalAmount}>− {toman(birthdayDiscount)}</span>
        </div>
      )}
      <div className={s.totalRow}>
        <span className={s.totalLabel}>
          {method === 'pickup' ? TEXTS.sum_pickup : halfShipping ? fill(TEXTS.sum_ship_less, { درصد: `${faNumber(bigDiscount)}٪` }) : TEXTS.sum_ship}
        </span>
        <span className={s.totalAmount}>{method === 'pickup' ? TEXTS.sum_free : needsPlace ? TEXTS.sum_need_place : toman(shipping)}</span>
      </div>
      {method !== 'pickup' && shippingNotes.length > 0 && (
        <p className={s.hint}>🛵 {quoting ? TEXTS.sum_quoting : shippingNotes.join(' • ')}</p>
      )}
      {hasCake && !birthdayDiscount && BIRTHDAY.percent > 0 && (
        <p className={s.hint}>
          {birthday
            ? birthday.discount_date === birthday.date
              ? fill(TEXTS.sum_cake_open, { روز: birthdayText(birthday.discount_date), درصد: percent })
              : fill(TEXTS.sum_cake_next, { درصد: percent })
            : fill(TEXTS.sum_cake_ask, { درصد: percent })}
        </p>
      )}
      <div className={s.divider} />
      <div className={s.totalRow}>
        <span className={s.totalLabel}>{TEXTS.sum_total}</span>
        <span className={s.totalPayable}>
          {faNumber(total)} <small className={s.currency}>تومان</small>
        </span>
      </div>
      <Action icon="icons/arrow-left-dark.svg" block to={to} onClick={onAction}>
        {actionLabel}
      </Action>
      <p className={s.assurance}>
        <Icon src="icons/shield-check.svg" size={15} />
        {TEXTS.sum_note}
      </p>
    </aside>
  );
}

/* ---------- Ordered pastry ---------- */
export function OrderedPastry({ name, meta, image }: { name: string; meta: string; image: string }) {
  return (
    <div className={s.pastry}>
      <img src={asset(image)} alt="" className={s.pastryImage} />
      <div className={s.pastryInfo}>
        <p className={s.pastryName}>{name}</p>
        <p className={s.pastryMeta}>{meta}</p>
      </div>
    </div>
  );
}

/* ---------- Radio option tile ---------- */
export function OptionTile({
  selected,
  onSelect,
  children,
  name,
  className,
}: {
  selected: boolean;
  onSelect: () => void;
  children: ReactNode;
  name: string;
  className?: string;
}) {
  return (
    <label className={`${s.option} ${selected ? s.optionSelected : ''} ${className ?? ''}`}>
      <input type="radio" name={name} checked={selected} onChange={onSelect} className="visually-hidden" />
      <Icon src={selected ? 'icons/radio-selected.svg' : 'icons/radio.svg'} size={16} />
      {children}
    </label>
  );
}
