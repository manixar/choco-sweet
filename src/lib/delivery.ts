/*
 * Courier fee in the style of Snapp:
 *   (start price + price per km of road) × time and weather of the window × vehicle, less for big orders.
 * The backend decides the real fee (core/services/delivery.py, same formula). It sends its prices
 * (GET /delivery-rates/) and, for the chosen place, the distance and each window's factor (POST /delivery-quote/).
 * RATES and guessKm are for the time before the answers arrive, and for demo mode.
 */
export interface Rates {
  lat: number;
  lng: number;
  base: number;
  per_km: number;
  /** orders above this get `big_discount` percent off the courier fee */
  half_above: number;
  big_discount: number;
  /** streets are longer than the straight line */
  road: number;
  /** a birthday cake, or car_pieces pieces, goes by car: the fee is multiplied by this */
  car: number;
  car_pieces: number;
}

export interface Quote {
  km: number;
  /** window id → how much its hour and weather change the fee, and why */
  slots: Record<string, { factor: number; notes: string[] }>;
  /** goes back with the order, so the price stays as shown */
  token: string;
}

export const RATES: Rates = {
  lat: 35.7581, lng: 51.5304, base: 40_000, per_km: 8_000, half_above: 10_000_000, big_discount: 50, road: 1.35, car: 1.5, car_pieces: 30,
};

/** The birthday-cake discount; the panel sets it, the backend gives it (core/services/birthday.py). */
export const BIRTHDAY = { percent: 30, wait_days: 14 };

export function guessKm(to: { lat: number; lng: number }, r: Rates = RATES): number {
  const rad = (x: number) => (x * Math.PI) / 180;
  const h =
    Math.sin(rad(to.lat - r.lat) / 2) ** 2 +
    Math.cos(rad(r.lat)) * Math.cos(rad(to.lat)) * Math.sin(rad(to.lng - r.lng) / 2) ** 2;
  return Math.round(2 * 6371 * Math.asin(Math.sqrt(h)) * r.road * 10) / 10;
}

/** In toman, whole thousands. */
export function courierFee(km: number, subtotal: number, factor = 1, car = false, r: Rates = RATES): number {
  let fee = (r.base + r.per_km * km) * factor;
  if (car) fee *= r.car;
  if (subtotal > r.half_above) fee *= (100 - r.big_discount) / 100;
  return Math.floor(fee / 1000 + 0.5) * 1000;
}
