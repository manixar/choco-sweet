import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { cartSlug, getProduct, type Product } from '../data/products';
import { shippingDay, shippingSlot, type DeliveryMethod } from './checkout';
import { useAuth } from './auth';
import { courierFee, guessKm, RATES, type Quote } from '../lib/delivery';
import type { PickedLocation } from '../lib/geo';
import { hasApi } from '../services/api';
import { fetchQuote, fetchRates } from '../services/delivery';
import { freeUnits } from '../lib/deal';
import { useCatalogVersion } from '../services/catalog';

export interface CartLine {
  product: Product;
  qty: number;
  /** pieces that are free under «۴ = ۳» */
  free: number;
  /** what this line costs after the gift */
  lineTotal: number;
}

interface CartValue {
  lines: CartLine[];
  count: number;
  subtotal: number;
  /** «۴ = ۳» gift, in toman */
  discount: number;
  /** courier fee from the shop to `location`; 0 until a place is picked */
  shipping: number;
  /** courier chosen, but no place on the map yet */
  needsPlace: boolean;
  /** big order: the courier fee is already lower */
  halfShipping: boolean;
  /** % off the courier fee of a big order */
  bigDiscount: number;
  /** off one birthday cake, when delivered on the customer's birthday */
  birthdayDiscount: number;
  /** there is a birthday cake in the box */
  hasCake: boolean;
  location: PickedLocation | null;
  setLocation: (l: PickedLocation) => void;
  /** chosen delivery window: its day (2026-12-25) and id */
  setWindow: (day?: string, slotId?: string) => void;
  /** why the courier fee is what it is: «۱۹ کیلومتر», «ساعت شلوغ», … */
  shippingNotes: string[];
  /** the distance and the weather are being asked */
  quoting: boolean;
  /** ask them again (the server said the price has changed) */
  requote: () => void;
  quoteToken?: string;
  total: number;
  add: (slug: string) => void;
  setQty: (slug: string, qty: number) => void;
  remove: (slug: string) => void;
  clear: () => void;
  method: DeliveryMethod;
  setMethod: (m: DeliveryMethod) => void;
}

const CartContext = createContext<CartValue | null>(null);

const STORAGE_KEY = 'chocobar-cart';

// The box starts empty and is remembered on this device between visits.
function loadCart(): { slug: string; qty: number }[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((i) => i && typeof i.slug === 'string' && i.qty > 0) : [];
  } catch {
    return [];
  }
}

const PLACE_KEY = 'chocobar-location';
function loadPlace(): PickedLocation | null {
  try {
    const raw = localStorage.getItem(PLACE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState(loadCart);
  const [method, setMethodState] = useState<DeliveryMethod>(() => {
    try {
      return localStorage.getItem('chocobar-method') === 'pickup' ? 'pickup' : 'courier';
    } catch {
      return 'courier';
    }
  });
  const setMethod = useCallback((m: DeliveryMethod) => {
    setMethodState(m);
    try {
      localStorage.setItem('chocobar-method', m);
    } catch {
      /* ignore */
    }
  }, []);

  const [location, setPlace] = useState(loadPlace);
  const setLocation = useCallback((l: PickedLocation) => {
    setPlace(l);
    try {
      localStorage.setItem(PLACE_KEY, JSON.stringify(l));
    } catch {
      /* private mode */
    }
  }, []);
  const [picked, setPicked] = useState(() => ({ day: shippingDay(), slotId: shippingSlot() }));
  const { day, slotId } = picked;
  const setWindow = useCallback((d?: string, id?: string) => setPicked({ day: d, slotId: id }), []);
  const [rates, setRates] = useState(RATES);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [round, setRound] = useState(0);
  const requote = useCallback(() => setRound((n) => n + 1), []);
  // again with every requote: the shop may have changed its prices
  useEffect(() => {
    if (hasApi) fetchRates().then((r) => setRates({ ...RATES, ...r })).catch(() => undefined);
  }, [round]);
  const wanted = hasApi && method === 'courier' && items.length > 0;
  useEffect(() => {
    setQuote(null);
    setQuoting(false);
    if (!wanted || !location) return;
    let alive = true;
    setQuoting(true);
    fetchQuote(location)
      .then((q) => alive && setQuote(q))
      .catch(() => undefined) // the estimate stays; the server checks the price anyway
      .finally(() => alive && setQuoting(false));
    return () => {
      alive = false;
    };
  }, [wanted, location, round]);
  const birthday = useAuth().session?.profile?.birthday;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* private mode / storage full: the cart still works for this visit */
    }
  }, [items]);

  const add = useCallback((slug: string) => {
    const key = cartSlug(slug);
    setItems((prev) => {
      const found = prev.find((i) => i.slug === key);
      return found
        ? prev.map((i) => (i.slug === key ? { ...i, qty: i.qty + 1 } : i))
        : [...prev, { slug: key, qty: 1 }];
    });
  }, []);

  const setQty = useCallback((slug: string, qty: number) => {
    setItems((prev) =>
      qty <= 0 ? prev.filter((i) => i.slug !== slug) : prev.map((i) => (i.slug === slug ? { ...i, qty } : i)),
    );
  }, []);

  const remove = useCallback((slug: string) => setItems((prev) => prev.filter((i) => i.slug !== slug)), []);
  const clear = useCallback(() => setItems([]), []);

  // prices and options can arrive from the server after the page is drawn
  const catalogVersion = useCatalogVersion();

  const value = useMemo<CartValue>(() => {
    const lines: CartLine[] = items
      .map((i) => ({ product: getProduct(i.slug)!, qty: i.qty }))
      .filter((l) => Boolean(l.product))
      .map(({ product, qty }) => {
        const free = freeUnits(qty, product);
        return { product, qty, free, lineTotal: (qty - free) * product.price };
      });
    const count = lines.reduce((s, l) => s + l.qty, 0);
    const subtotal = lines.reduce((s, l) => s + l.qty * l.product.price, 0);
    const courier = lines.length > 0 && method === 'courier';
    const window = slotId ? quote?.slots[slotId] : undefined;
    const km = location ? (quote?.km ?? guessKm(location, rates)) : 0;
    const car = count >= rates.car_pieces || lines.some((l) => l.product.category === 'birthday');
    const shipping = courier && location ? courierFee(km, subtotal, window?.factor, car, rates) : 0;
    const shippingNotes = shipping
      ? [`${new Intl.NumberFormat('fa-IR').format(km)} کیلومتر`, ...(window?.notes ?? []), ...(car ? ['با خودرو'] : [])]
      : [];
    const cakes = lines.filter((l) => l.product.category === 'birthday').map((l) => l.product.price);
    const birthdayDiscount =
      cakes.length && birthday && birthday.discount_date === day ? Math.floor((Math.max(...cakes) * birthday.percent) / 100) : 0;
    const discount = lines.reduce((s, l) => s + l.free * l.product.price, 0);
    return {
      lines, count, subtotal, discount, shipping, birthdayDiscount,
      needsPlace: courier && !location, halfShipping: courier && subtotal > rates.half_above && rates.big_discount > 0, bigDiscount: rates.big_discount, hasCake: cakes.length > 0,
      location, setLocation, setWindow, shippingNotes, quoting, requote, quoteToken: quote?.token, total: subtotal - discount - birthdayDiscount + shipping,
      add, setQty, remove, clear, method, setMethod,
    };
  }, [items, add, setQty, remove, clear, method, setMethod, location, setLocation, setWindow, day, slotId, quote, quoting, requote, rates, birthday, catalogVersion]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>');
  return ctx;
}
