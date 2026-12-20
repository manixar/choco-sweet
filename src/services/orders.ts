/* ─────────────────────────────────────────────
   Orders on the server.
     POST /api/v1/addresses/              → the delivery address (reused if the same one exists)
     POST /api/v1/orders/                 → the order; the server prices it (incl. «۴ = ۳»)
     GET  /api/v1/orders/{order_number}/  → status for the tracking page
   ───────────────────────────────────────────── */

import { products } from '../data/products';
import { persianStamp, rememberOrder, STATUS_FA, type Order, type OrderStatus } from '../data/order';
import { faNumber } from '../lib/format';
import { formatMobile, normalizeMobile, toEnDigits } from '../lib/persian';
import type { CartLine } from '../state/cart';
import type { ShippingInfo } from '../state/checkout';
import { api, ApiError, media } from './api';
import { loadDetail } from './catalog';

interface ApiAddress {
  id: number;
  recipient: string;
  mobile: string;
  city: string;
  line: string;
  postal_code?: string | null;
}

interface ApiOrderItem {
  product_name: string;
  variant_label?: string | null;
  image_url?: string | null;
  unit_price: number;
  qty: number;
  free_qty?: number;
  line_total: number;
}

export interface ApiOrder {
  order_number: string;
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
    if (!base?.apiId) throw new ApiError(`«${line.product.name}» فعلاً روی سرور نیست؛ از جعبه برش دار و دوباره امتحان کن.`);
    const option = optionId ? base.variants?.find((v) => v.id === optionId) : undefined;
    if (optionId && !option?.apiId) throw new ApiError(`اندازهٔ «${line.product.name}» روی سرور پیدا نشد.`);
    items.push({ product_id: base.apiId, variant_id: option?.apiId ?? null, qty: line.qty });
  }
  return items;
}

/** Find the same address in the customer's book, or add it. */
async function addressId(d: ShippingInfo, token: string): Promise<number> {
  const mobile = normalizeMobile(d.mobile);
  const postal = digits(d.postalCode) || null;
  const book = await api<ApiAddress[] | { results: ApiAddress[] }>('/addresses/', { auth: token });
  const list = Array.isArray(book) ? book : (book.results ?? []);
  const same = list.find(
    (a) => a.line.trim() === d.address.trim() && a.city.trim() === d.city.trim() && a.recipient.trim() === d.recipient.trim(),
  );
  if (same) return same.id;
  const made = await api<ApiAddress>('/addresses/', {
    method: 'POST',
    auth: token,
    body: { recipient: d.recipient.trim(), mobile, city: d.city.trim(), line: d.address.trim(), postal_code: postal },
  });
  return made.id;
}

/** Server order → what the confirmation and tracking pages show. */
export function toOrder(o: ApiOrder, delivery?: ShippingInfo | null): Order {
  const created = o.created_at ? new Date(o.created_at) : new Date();
  const discount = o.discount_total ?? 0;
  const fee = o.shipping_fee ?? 0;
  return {
    number: o.order_number,
    sample: false,
    status: o.status,
    events: o.events.map((e) => ({ status: e.status, at: e.created_at ?? '', note: e.note ?? undefined })),
    items: o.items.map((it) => ({
      name: it.variant_label ? `${it.product_name} • ${it.variant_label}` : it.product_name,
      meta: `${faNumber(it.qty)} عدد • ${toman(it.line_total)}${it.free_qty ? ` • ${faNumber(it.free_qty)} عدد مهمون ما 🎁` : ''}`,
      image: media(it.image_url) ?? 'products/thumb-croissant.png',
      qty: it.qty,
    })),
    count: o.items.reduce((n, it) => n + it.qty, 0),
    total: toman(o.total),
    breakdown:
      (discount ? `هدیهٔ ۴=۳: −${faNumber(discount)} • ` : '') +
      (o.delivery_method === 'courier'
        ? `محصولات ${faNumber(o.subtotal)} + ارسال ${faNumber(fee)} تومان`
        : `محصولات ${faNumber(o.subtotal)} تومان • دریافت حضوری`),
    paidVia: o.paid_at ? `پرداخت‌شده${o.payment_method ? ` • ${o.payment_method}` : ''}` : STATUS_FA[o.status],
    paidAt: persianStamp(o.paid_at ? new Date(o.paid_at) : created),
    deliveryWindow: delivery?.slot || o.slot,
    recipient: `${o.recipient} • ${formatMobile(o.recipient_mobile)}`,
    address:
      o.delivery_method === 'pickup'
        ? 'دریافت حضوری از کارگاه چوکوبار'
        : `${o.city ?? ''}، ${o.address_line ?? ''}${o.postal_code ? ` • کد پستی ${o.postal_code}` : ''}`,
  };
}

/** Place the order on the server and remember it for the confirmation page. */
export async function submitOrder(lines: CartLine[], delivery: ShippingInfo, token: string): Promise<Order> {
  if (!delivery.slotId) throw new ApiError('بازهٔ تحویل انتخاب نشده؛ برگرد و یکی انتخاب کن.');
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
      ...(delivery.note.trim() ? { note: delivery.note.trim().slice(0, 300) } : {}),
    },
  });
  return rememberOrder(toOrder(order, delivery));
}

/** Fresh status for the tracking page. */
export async function fetchOrder(number: string, token: string, previous?: Order): Promise<Order> {
  const order = await api<ApiOrder>(`/orders/${encodeURIComponent(number)}/`, { auth: token });
  const fresh = toOrder(order);
  // keep the friendly delivery-window wording saved at checkout
  if (previous?.number === fresh.number && previous.deliveryWindow) fresh.deliveryWindow = previous.deliveryWindow;
  return rememberOrder(fresh);
}
