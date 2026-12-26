import type { CartLine } from '../state/cart';
import { faNumber } from '../lib/format';
import { formatMobile } from '../lib/persian';
import type { ShippingInfo } from '../state/checkout';
import { TEXTS } from '../data/texts';
import { isManual, PAYMENT_LABELS, type PaymentMethod } from './payment';

/** What the confirmation and tracking pages show. */
export interface Order {
  number: string;
  /** true for the built-in demo order (nothing was bought yet) */
  sample: boolean;
  /** «CH-1001/abc…»: its public page is /t/<this> (real mode) */
  track?: string;
  items: { name: string; meta: string; image: string; qty: number; slug?: string }[];
  count: number;
  total: string;
  breakdown: string;
  paidVia: string;
  paidAt: string;
  deliveryWindow: string;
  recipient: string;
  address: string;
  /** picked up at the shop (missing in orders saved before this existed) */
  pickup?: boolean;
  /** server status (real mode): awaiting_payment, paid, baking, … */
  status?: OrderStatus;
  /** how the customer pays (missing in orders saved before this existed) */
  payment?: PaymentMethod;
  /** the total in toman, for the card-to-card amount */
  amount?: number;
  /** when each status was reached, newest last (real mode) */
  events?: { status: OrderStatus; at: string; note?: string }[];
}

export type OrderStatus =
  | 'awaiting_payment'
  | 'paid'
  | 'baking'
  | 'ready_for_pickup'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export const STATUS_FA: Record<OrderStatus, string> = {
  awaiting_payment: TEXTS.status_awaiting_payment,
  paid: TEXTS.status_paid,
  baking: TEXTS.status_baking,
  ready_for_pickup: TEXTS.status_ready_for_pickup,
  out_for_delivery: TEXTS.status_out_for_delivery,
  delivered: TEXTS.status_delivered,
  cancelled: TEXTS.status_cancelled,
};

const toman = (n: number) => `${faNumber(n)} تومان`;

/** Demo order from the original design, shown only before anything was ordered. */
export const sampleOrder: Order = {
  number: 'CH-2048',
  sample: true,
  items: [
    { name: 'نیویورک رول پسته', meta: '۱ عدد • ۲۴۰٬۰۰۰ تومان', image: 'products/portrait-pistachio.png', qty: 1 },
    { name: 'کروسان • کره‌ای', meta: '۲ عدد • ۲۴۰٬۰۰۰ تومان', image: 'products/thumb-croissant.png', qty: 2 },
  ],
  count: 3,
  total: '۵۴۰٬۰۰۰ تومان',
  breakdown: 'محصولات ۴۸۰٬۰۰۰ + ارسال ۶۰٬۰۰۰ تومان',
  paidVia: 'پرداخت‌شده • درگاه آنلاین',
  paidAt: 'جمعه ۱ آبان ۱۴۰۵ • ساعت ۰۹:۱۰',
  deliveryWindow: 'جمعه ۱ آبان • ساعت ۱۰ تا ۱۲',
  recipient: 'مشتری نمونه',
  address: 'تهران، خیابان نمونه، پلاک ۱۲، واحد ۳ (آدرس نمایشی)',
};

export const isPickup = (o: Order) => o.pickup ?? o.address.startsWith('دریافت حضوری');

const KEY = 'chocobar-last-order';


const persianDate = (d: Date, opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('fa-IR-u-ca-persian', { timeZone: 'Asia/Tehran', ...opts }).format(d);

/** e.g. «شنبه ۳۰ آبان ۱۴۰۵» */
const persianDay = (d: Date) => {
  const part = (o: Intl.DateTimeFormatOptions) => persianDate(d, o);
  return `${part({ weekday: 'long' })} ${part({ day: 'numeric' })} ${part({ month: 'long' })} ${part({ year: 'numeric' }).replace(/[^۰-۹]/g, '')}`;
};

let lastOrderCache: Order | null = null;

/** Turn the current cart into an order and remember it on this device. */
export function placeOrder(
  lines: CartLine[],
  totals: { subtotal: number; shipping: number; total: number; discount?: number },
  payment: PaymentMethod = 'online',
  delivery?: ShippingInfo | null,
): Order {
  const now = new Date();
  const manual = isManual(payment);
  const order: Order = {
    payment,
    amount: totals.total,
    ...(manual ? { status: 'awaiting_payment' as const } : {}),
    number: `CH-${1000 + Math.floor(Math.random() * 9000)}`,
    sample: false,
    items: lines.map((l) => ({
      name: l.product.name,
      meta: `${faNumber(l.qty)} عدد • ${toman(l.lineTotal ?? l.product.price * l.qty)}${l.free ? ` • ${faNumber(l.free)} عدد مهمون ما 🎁` : ''}`,
      image: l.product.images.cart ?? l.product.images.thumb ?? l.product.images.portrait,
      qty: l.qty,
    })),
    count: lines.reduce((n, l) => n + l.qty, 0),
    total: toman(totals.total),
    breakdown: (totals.discount ? `هدیه: −${faNumber(totals.discount)} • ` : '') + (totals.shipping
      ? `محصولات ${faNumber(totals.subtotal)} + ارسال ${faNumber(totals.shipping)} تومان`
      : `محصولات ${faNumber(totals.subtotal)} تومان • دریافت حضوری`),
    paidVia: manual ? `${PAYMENT_LABELS[payment]} • ${TEXTS.pay_waiting}` : `پرداخت‌شده • ${PAYMENT_LABELS[payment] ?? payment}`,
    paidAt: `${persianDay(now)} • ساعت ${persianDate(now, { hour: '2-digit', minute: '2-digit', hour12: false })}`,
    deliveryWindow: delivery?.slot ?? '',
    recipient: delivery ? `${delivery.recipient} • ${formatMobile(delivery.mobile)}` : '',
    pickup: delivery?.method === 'pickup',
    address:
      delivery?.method === 'pickup'
        ? TEXTS.rev_pickup
        : delivery
          ? `${delivery.city}، ${delivery.address}${delivery.postalCode ? ` • کد پستی ${delivery.postalCode}` : ''}`
          : '',
  };
  try {
    localStorage.setItem(KEY, JSON.stringify(order));
  } catch {
    /* private mode: the order still shows for this visit */
  }
  lastOrderCache = order;
  return order;
}

/** «شنبه ۳۰ آذر ۱۴۰۵ • ساعت ۱۰:۱۵» */
export const persianStamp = (d: Date) =>
  `${persianDay(d)} • ساعت ${persianDate(d, { hour: '2-digit', minute: '2-digit', hour12: false })}`;

/** Remember an order that the server created (see services/orders.ts). */
export function rememberOrder(order: Order): Order {
  try {
    localStorage.setItem(KEY, JSON.stringify(order));
  } catch {
    /* private mode */
  }
  lastOrderCache = order;
  return order;
}

/** The customer's last order on this device, or the demo order if there is none. */
export function getLastOrder(): Order {
  if (lastOrderCache) return lastOrderCache;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const saved = JSON.parse(raw) as Order;
      // orders saved before the change had Persian digits: «CH-۳۴۴۹» → «CH-3449»
      saved.number = saved.number.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
      return (lastOrderCache = saved);
    }
  } catch {
    /* ignore */
  }
  return sampleOrder;
}
