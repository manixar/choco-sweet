import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { cartSlug, getProduct, SHIPPING_FEE, type Product } from '../data/products';
import type { DeliveryMethod } from './checkout';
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
  shipping: number;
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
        const free = freeUnits(qty, !product.noDeal);
        return { product, qty, free, lineTotal: (qty - free) * product.price };
      });
    const count = lines.reduce((s, l) => s + l.qty, 0);
    const subtotal = lines.reduce((s, l) => s + l.qty * l.product.price, 0);
    const shipping = lines.length && method === 'courier' ? SHIPPING_FEE : 0;
    const discount = lines.reduce((s, l) => s + l.free * l.product.price, 0);
    return { lines, count, subtotal, discount, shipping, total: subtotal - discount + shipping, add, setQty, remove, clear, method, setMethod };
  }, [items, add, setQty, remove, clear, method, setMethod, catalogVersion]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>');
  return ctx;
}
