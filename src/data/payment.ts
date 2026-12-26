/* ─────────────────────────────────────────────
   How the customer pays.
     card    → کارت‌به‌کارت: the order waits until the shop sees the money and approves the receipt
     cod     → پرداخت موقع تحویل (or at the shop for pickup)
     online / snappay / wallet → only when BUSINESS.onlineGateway is true
   The server does not store a payment method yet, so it is also written at the start of the order's
   note («پرداخت: کارت‌به‌کارت • …»): that is what the shop sees in the admin panel.
   ───────────────────────────────────────────── */

import { BUSINESS } from './business';
import { TEXTS } from './texts';

export type PaymentMethod = 'card' | 'cod' | 'online' | 'wallet' | 'snappay';

/** the methods offered on the review page, in this order */
export const availablePayments = (): PaymentMethod[] => [
  ...(BUSINESS.card.number ? (['card'] as const) : []),
  ...(BUSINESS.payOnDelivery ? (['cod'] as const) : []),
  ...(BUSINESS.onlineGateway ? (['online', 'wallet', 'snappay'] as const) : []),
];

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  card: 'کارت‌به‌کارت',
  cod: 'پرداخت موقع تحویل',
  online: 'درگاه آنلاین',
  wallet: 'کیف پول چوکوبار',
  snappay: 'اسنپ‌پی',
};

/** paid later, by hand: the order starts as «awaiting_payment» */
export const isManual = (m?: string): boolean => m === 'card' || m === 'cod';

const NOTE_PREFIX = 'پرداخت: ';

/** The order's note with the payment method in front (the server keeps at most 300 characters). */
export function noteWithPayment(method: PaymentMethod, note: string): string {
  const head = `${NOTE_PREFIX}${PAYMENT_LABELS[method]}`;
  const rest = note.trim();
  return (rest ? `${head} • ${rest}` : head).slice(0, 300);
}

/** Read the method back from a server order (its own field first, then the note). */
export function paymentOf(field?: string | null, note?: string | null): PaymentMethod | undefined {
  if (field && field in PAYMENT_LABELS) return field as PaymentMethod;
  if (!note?.startsWith(NOTE_PREFIX)) return undefined;
  const label = note.slice(NOTE_PREFIX.length).split(' • ')[0];
  return (Object.keys(PAYMENT_LABELS) as PaymentMethod[]).find((k) => PAYMENT_LABELS[k] === label);
}

/** The customer's note without the payment part. */
export const customerNote = (note?: string | null): string =>
  note?.startsWith(NOTE_PREFIX) ? note.split(' • ').slice(1).join(' • ') : note ?? '';

/** «۶۰۳۷ ۹۹۱۲ ۳۴۵۶ ۷۸۹۰» shown left-to-right */
export const cardGroups = (n: string) => n.replace(/\D/g, '').replace(/(\d{4})(?=\d)/g, '$1 ');

/* ───────── The receipt the customer sent, remembered on this device ───────── */

export interface SentReceipt {
  ref: string;
  last4: string;
  at: string;
  /** server: the shop has it in the panel • message: the customer still has to send the text */
  via: 'server' | 'message';
}

const RECEIPTS_KEY = 'chocobar-receipts';

function readAll(): Record<string, SentReceipt> {
  try {
    return JSON.parse(localStorage.getItem(RECEIPTS_KEY) ?? '{}') as Record<string, SentReceipt>;
  } catch {
    return {};
  }
}

export const sentReceipt = (orderNumber: string): SentReceipt | undefined => readAll()[orderNumber];

export function rememberReceipt(orderNumber: string, r: SentReceipt) {
  try {
    localStorage.setItem(RECEIPTS_KEY, JSON.stringify({ ...readAll(), [orderNumber]: r }));
  } catch {
    /* private mode: the page still shows it for this visit */
  }
}

/** label for the review page's option */
export function paymentOption(m: PaymentMethod, pickup: boolean): { title: string; hint: string } {
  switch (m) {
    case 'card':
      return { title: TEXTS.pay_card, hint: TEXTS.pay_card_hint };
    case 'cod':
      return pickup
        ? { title: TEXTS.pay_cod_pickup, hint: TEXTS.pay_cod_pickup_hint }
        : { title: TEXTS.pay_cod, hint: TEXTS.pay_cod_hint };
    case 'online':
      return { title: TEXTS.rev_online, hint: TEXTS.rev_online_hint };
    case 'wallet':
      return { title: TEXTS.rev_wallet, hint: TEXTS.rev_wallet_hint };
    case 'snappay':
      return { title: TEXTS.rev_snappay, hint: TEXTS.rev_snappay_hint };
  }
}
