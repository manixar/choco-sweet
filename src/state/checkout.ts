/* Delivery details from the shipping step, remembered on this device. */

export type DeliveryMethod = 'courier' | 'pickup';

export interface ShippingInfo {
  recipient: string;
  mobile: string;
  city: string;
  address: string;
  postalCode: string;
  method: DeliveryMethod;
  /** human label, e.g. «فردا، ۱ آذر • ساعت ۱۰ تا ۱۲» */
  slot: string;
  /** the window's id on the server (real mode only) */
  slotId?: string;
  /** the window's day, 2026-12-25 (real mode only) */
  day?: string;
  note: string;
}

const KEY = 'chocobar-shipping';
let cache: ShippingInfo | null = null;

export function loadShipping(): ShippingInfo | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as ShippingInfo) : null;
  } catch {
    return null;
  }
}

export function saveShipping(info: ShippingInfo) {
  try {
    localStorage.setItem(KEY, JSON.stringify(info));
  } catch {
    /* private mode */
  }
  cache = info;
}

export const currentShipping = () => cache ?? (cache = loadShipping());

export const shippingSlot = () => currentShipping()?.slotId;

/** Day of the saved window; older saves only have the id, which starts with it. */
export const shippingDay = () => {
  const i = currentShipping();
  return i?.day ?? /^\d{4}-\d{2}-\d{2}/.exec(i?.slotId ?? '')?.[0];
};

/** Delivery windows for today (if still possible) and the next 3 days. */
export function deliverySlots(now = new Date()): string[] {
  const windows: [number, number][] = [
    [10, 12],
    [12, 14],
    [16, 18],
    [18, 20],
  ];
  const fa = (d: Date, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('fa-IR-u-ca-persian', o).format(d);
  const num = (n: number) => new Intl.NumberFormat('fa-IR').format(n);
  const out: string[] = [];
  for (let i = 0; i < 4; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() + i);
    const label = i === 0 ? 'امروز' : i === 1 ? 'فردا' : fa(d, { weekday: 'long' });
    const date = `${fa(d, { day: 'numeric' })} ${fa(d, { month: 'long' })}`;
    for (const [a, b] of windows) {
      if (i === 0 && a - now.getHours() < 3) continue; // a fresh bake needs ~3 hours
      out.push(`${label}، ${date} • ساعت ${num(a)} تا ${num(b)}`);
    }
  }
  return out;
}
