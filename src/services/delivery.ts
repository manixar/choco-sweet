/* Delivery windows from the server: GET /api/v1/delivery-slots/ */

import { api } from './api';

interface ApiSlot {
  id: string;
  starts_at: string;
  ends_at: string;
  remaining: number;
}

export interface DeliverySlot {
  /** what the order sends as slot_public_id */
  id: string;
  /** «فردا، ۱ دی • ساعت ۱۰ تا ۱۲» */
  label: string;
  remaining: number;
}

const TZ = 'Asia/Tehran';
const fa = (d: Date, o: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('fa-IR-u-ca-persian', { timeZone: TZ, ...o }).format(d);
const dayKey = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(d); // 2026-12-20

/** Same wording as the built-in slots in state/checkout.ts. */
export function slotLabel(startsAt: string, endsAt: string, now = new Date()): string {
  const a = new Date(startsAt);
  const b = new Date(endsAt);
  const tomorrow = new Date(now.getTime() + 864e5);
  const day =
    dayKey(a) === dayKey(now) ? 'امروز' : dayKey(a) === dayKey(tomorrow) ? 'فردا' : fa(a, { weekday: 'long' });
  const date = `${fa(a, { day: 'numeric' })} ${fa(a, { month: 'long' })}`;
  const minute = (d: Date) => Number(new Intl.DateTimeFormat('en-US', { timeZone: TZ, minute: 'numeric' }).format(d));
  const hour = (d: Date) => fa(d, { hour: 'numeric', minute: minute(d) ? '2-digit' : undefined, hour12: false });
  return `${day}، ${date} • ساعت ${hour(a)} تا ${hour(b)}`;
}

/** Windows that still have room, earliest first. */
export async function fetchSlots(): Promise<DeliverySlot[]> {
  const rows = await api<ApiSlot[] | { results: ApiSlot[] }>('/delivery-slots/');
  const list = Array.isArray(rows) ? rows : (rows.results ?? []);
  return list
    .filter((s) => s.remaining > 0 && new Date(s.ends_at).getTime() > Date.now())
    .sort((x, y) => x.starts_at.localeCompare(y.starts_at))
    .map((s) => ({ id: s.id, label: slotLabel(s.starts_at, s.ends_at), remaining: s.remaining }));
}
