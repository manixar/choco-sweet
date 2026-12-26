/* ─────────────────────────────────────────────
   Orders on the server.
     /api/v1/addresses/                   → see services/addresses.ts (reused if the same one exists)
     GET  /api/v1/orders/                 → the customer's orders, newest first
     POST /api/v1/orders/                 → the order; the server prices it (incl. «۴ = ۳»)
     GET  /api/v1/orders/{order_number}/  → status for the tracking page
     GET  /api/v1/track/{number}/{code}/  → the same without login, for the link in the SMS (/t/…)
   ───────────────────────────────────────────── */

import { products } from '../data/products';
import { persianStamp, rememberOrder, STATUS_FA, type Order, type OrderStatus } from '../data/order';
import { faNumber } from '../lib/format';
import { formatMobile, normalizeMobile, toEnDigits } from '../lib/persian';
import type { CartLine } from '../state/cart';
import type { PickedLocation } from '../lib/geo';
import type { ShippingInfo } from '../state/checkout';
import { createAddress, fetchAddresses } from './addresses';
import { api, apiAll, ApiError, media } from './api';
import { loadDetail } from './catalog';
import { slotIdLabel } from './delivery';
import { TEXTS, fill } from '../data/texts';
import { isManual, noteWithPayment, PAYMENT_LABELS, paymentOf, type PaymentMethod } from '../data/payment';

interface ApiOrderItem {
  product_id: number;
  product_name: string;
  variant_label?: string | null;
  image_url?: string | null;
  unit_price: number;
  qty: number;
  free_qty?: number;
  discount?: number;
  line_total: number;
}

export interface ApiOrder {
  order_number: string;
  /** «CH-1001/abc…»: the order's public page is /t/<this> */
  track?: string;
  status: OrderStatus;
  delivery_method: 'courier' | 'pickup';
  slot: string;
  recipient: string;
  recipient_mobile: string;
  city?: string | null;
  address_line?: string | null;
  postal_code?: string | null;
  note?: string | null;
  subtotal: number;
  discount_total?: number;
  shipping_fee?: number;
  total: number;
  payment_method?: string | null;
  paid_at?: string | null;
  created_at?: string;
  items: ApiOrderItem[];
  events: { status: OrderStatus; note?: string | null; created_at?: string }[];
}

const toman = (n: number) => `${faNumber(n)} تومان`;
const slugOf = (id: number) => products.find((p) => p.apiId === id)?.slug;
const digits = (v: string) => toEnDigits(v).replace(/\D/g, '');

/** The server needs product and option ids; read them for any line that lacks them. */
async function orderItems(lines: CartLine[]) {
  const items = [];
  for (const line of lines) {
    const [baseSlug, optionId] = line.product.slug.split('~');
    let base = products.find((p) => p.slug === baseSlug);
    if (optionId && !base?.variants?.find((v) => v.id === optionId)?.apiId) {
      await loadDetail(baseSlug).catch(() => undefined);
      base = products.find((p) => p.slug === baseSlug);
    }
    if (!base?.apiId) throw new ApiError(fill(TEXTS.order_gone, { محصول: line.product.name }));
    if (!optionId) {
      await loadDetail(baseSlug).catch(() => undefined);
      if (base.variants?.length) throw new ApiError(fill(TEXTS.order_pick_size, { محصول: line.product.name }));
    }
    const option = optionId ? base.variants?.find((v) => v.id === optionId) : undefined;
    if (optionId && !option?.apiId) throw new ApiError(fill(TEXTS.order_no_size, { محصول: line.product.name }));
    items.push({ product_id: base.apiId, variant_id: option?.apiId ?? null, qty: line.qty });
  }
  return items;
}

/** Find the same address in the customer's book, or add it. */
async function addressId(d: ShippingInfo, token: string): Promise<number> {
  const mobile = normalizeMobile(d.mobile);
  const postal = digits(d.postalCode) || null;
  const list = await fetchAddresses(token);
  const same = list.find(
    (a) =>
      a.line.trim() === d.address.trim() &&
      a.city.trim() === d.city.trim() &&
      a.recipient.trim() === d.recipient.trim() &&
      a.mobile === mobile &&
      (a.postal_code || null) === postal,
  );
  if (same) return same.id;
  const made = await createAddress(token, {
    recipient: d.recipient.trim(),
    mobile,
    city: d.city.trim(),
    line: d.address.trim(),
    postal_code: postal,
  });
  return made.id;
}

/** Server order → what the confirmation and tracking pages show. */
export function toOrder(o: ApiOrder, delivery?: ShippingInfo | null): Order {
  const created = o.created_at ? new Date(o.created_at) : new Date();
  const discount = o.items.reduce((n, it) => n + (it.discount ?? 0), 0);
  const payment = paymentOf(o.payment_method, o.note);
  const birthday = (o.discount_total ?? 0) - discount;
  const fee = o.shipping_fee ?? 0;
  return {
    number: o.order_number,
    track: o.track,
    sample: false,
    status: o.status,
    events: o.events.map((e) => ({ status: e.status, at: e.created_at ?? '', note: e.note ?? undefined })),
    items: o.items.map((it) => ({
      name: it.variant_label ? `${it.product_name} • ${it.variant_label}` : it.product_name,
      meta: `${faNumber(it.qty)} عدد • ${toman(it.line_total)}${it.free_qty ? ` • ${faNumber(it.free_qty)} عدد مهمون ما 🎁` : ''}`,
      image: media(it.image_url) ?? products.find((p) => p.apiId === it.product_id)?.images.thumb ?? 'products/thumb-croissant.png',
      qty: it.qty,
      slug: slugOf(it.product_id),
    })),
    count: o.items.reduce((n, it) => n + it.qty, 0),
    total: toman(o.total),
    breakdown:
      (discount ? `هدیه: −${faNumber(discount)} • ` : '') +
      (birthday > 0 ? `تخفیف کیک تولد: −${faNumber(birthday)} • ` : '') +
      (o.delivery_method === 'courier'
        ? `محصولات ${faNumber(o.subtotal)} + ارسال ${faNumber(fee)} تومان`
        : `محصولات ${faNumber(o.subtotal)} تومان • دریافت حضوری`),
    payment,
    amount: o.total,
    paidVia: o.paid_at
      ? `پرداخت‌شده${payment ? ` • ${PAYMENT_LABELS[payment]}` : ''}`
      : payment && isManual(payment) && o.status === 'awaiting_payment'
        ? `${PAYMENT_LABELS[payment]} • ${TEXTS.pay_waiting}`
        : STATUS_FA[o.status],
    paidAt: persianStamp(o.paid_at ? new Date(o.paid_at) : created),
    deliveryWindow: delivery?.slot || slotIdLabel(o.slot),
    pickup: o.delivery_method === 'pickup',
    recipient: `${o.recipient} • ${formatMobile(o.recipient_mobile)}`,
    address:
      o.delivery_method === 'pickup'
        ? TEXTS.rev_pickup
        : `${o.city ?? ''}، ${o.address_line ?? ''}${o.postal_code ? ` • کد پستی ${o.postal_code}` : ''}`,
  };
}

/** Place the order on the server and remember it for the confirmation page. */
export async function submitOrder(
  lines: CartLine[],
  delivery: ShippingInfo,
  token: string,
  place: PickedLocation | null,
  total: number,
  quote?: string,
  payment: PaymentMethod = 'card',
): Promise<Order> {
  if (!delivery.slotId) throw new ApiError(TEXTS.order_no_slot);
  const items = await orderItems(lines);
  const courier = delivery.method === 'courier';
  const order = await api<ApiOrder>('/orders/', {
    method: 'POST',
    auth: token,
    body: {
      items,
      slot_public_id: delivery.slotId,
      delivery_method: delivery.method,
      recipient: delivery.recipient.trim(),
      recipient_mobile: normalizeMobile(delivery.mobile),
      address_id: courier ? await addressId(delivery, token) : null,
      ...(courier && place ? { lat: place.lat, lng: place.lng, ...(quote ? { quote } : {}) } : {}),
      expected_total: total, // the server refuses the order if its own price is different
      // the server has no payment field yet: the method also goes at the start of the note for the panel
      payment_method: payment,
      note: noteWithPayment(payment, delivery.note),
    },
  });
  const placed = toOrder(order, delivery);
  placed.payment ??= payment;
  return rememberOrder(placed);
}

/** The customer's orders, newest first. */
export async function fetchOrders(token: string): Promise<Order[]> {
  return (await apiAll<ApiOrder>('/orders/', { auth: token })).map((o) => toOrder(o));
}

/** Fresh status for the tracking page. */
export async function fetchOrder(number: string, token: string, previous?: Order): Promise<Order> {
  const order = await api<ApiOrder>(`/orders/${encodeURIComponent(number)}/`, { auth: token });
  const fresh = toOrder(order);
  if (previous?.number !== fresh.number) return fresh; // an older order: just show it
  // keep the friendly delivery-window wording saved at checkout
  if (previous.deliveryWindow) fresh.deliveryWindow = previous.deliveryWindow;
  fresh.payment ??= previous.payment;
  return rememberOrder(fresh);
}

export type Spot = [number, number];
interface ApiTrack extends Pick<ApiOrder, 'order_number' | 'status' | 'delivery_method' | 'slot' | 'recipient' | 'created_at' | 'events'> {
  track: string;
  items: Pick<ApiOrderItem, 'product_id' | 'product_name' | 'variant_label' | 'image_url' | 'qty'>[];
  shop: Spot;
  /** the customer's door; null when picked up at the shop */
  spot: Spot | null;
}
export interface Tracked {
  order: Order;
  shop: Spot;
  spot: Spot | null;
}

/** The order behind the link of the SMS. No login, so also no phone, address or price. */
export async function fetchTracked(track: string): Promise<Tracked> {
  const o = await api<ApiTrack>(`/track/${track.split('/').map(encodeURIComponent).join('/')}/`);
  return {
    shop: o.shop,
    spot: o.spot,
    order: {
      number: o.order_number,
      track: o.track,
      sample: false,
      status: o.status,
      events: o.events.map((e) => ({ status: e.status, at: e.created_at ?? '' })),
      items: o.items.map((it) => ({
        name: it.variant_label ? `${it.product_name} • ${it.variant_label}` : it.product_name,
        meta: `${faNumber(it.qty)} عدد`,
        image: media(it.image_url) ?? products.find((p) => p.apiId === it.product_id)?.images.thumb ?? 'products/thumb-croissant.png',
        qty: it.qty,
        slug: slugOf(it.product_id),
      })),
      count: o.items.reduce((n, it) => n + it.qty, 0),
      total: '',
      breakdown: '',
      paidVia: STATUS_FA[o.status],
      paidAt: persianStamp(o.created_at ? new Date(o.created_at) : new Date()),
      deliveryWindow: slotIdLabel(o.slot),
      pickup: o.delivery_method === 'pickup',
      recipient: o.recipient,
      address: o.delivery_method === 'pickup' ? TEXTS.rev_pickup : '',
    },
  };
}

export const fetchRoute = async (track: string): Promise<Spot[]> =>
  (await api<{ route: Spot[] }>(`/track/${track.split('/').map(encodeURIComponent).join('/')}/route/`)).route;
