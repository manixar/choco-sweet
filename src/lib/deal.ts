/**
 * «۴ تا بخری، یکیش مهمون ماست»
 * Every price is for ONE piece / ONE slice. For each pastry separately,
 * every `buy` pieces cost only `pay` pieces: 4 → 3, 8 → 6, 5 → 4.
 * Whole rounds (focaccia, San Sebastián) are `noDeal`: only a rule with single_only = false covers them.
 *
 * The server decides the real price from its `pricing_rules` table (core/services/pricing.py, same logic).
 * The admin panel sends the same rules here (services/content.ts); this one is for before they arrive.
 */
export interface DealRule {
  title: string;
  buy: number;
  pay: number;
  /** only this product (slug) / this category; null = all */
  product: string | null;
  category: string | null;
  single_only: boolean;
  starts_at: string | null;
  ends_at: string | null;
}

/** Most important first. */
export const RULES: DealRule[] = [
  { title: '۴ تا بخری، یکیش مهمون ماست', buy: 4, pay: 3, product: null, category: null, single_only: true, starts_at: null, ends_at: null },
];

type Item = { slug: string; category: string; noDeal?: boolean };

export const liveRules = (now = Date.now()) =>
  RULES.filter((r) => (!r.starts_at || Date.parse(r.starts_at) <= now) && (!r.ends_at || Date.parse(r.ends_at) > now));

const covers = (r: DealRule, p: Item) =>
  (!r.product || r.product === p.slug.split('~')[0]) && (!r.category || r.category === p.category) && !(r.single_only && p.noDeal);

/** The offer to show for this product. */
export const dealFor = (p: Item) => liveRules().find((r) => covers(r, p));

/** The offer for everything, for general texts. */
export const mainDeal = () => liveRules().find((r) => !r.product && !r.category);

/** How many pieces of this line are free. */
export function freeUnits(qty: number, p: Item): number {
  for (const r of liveRules()) {
    const free = covers(r, p) ? Math.floor(qty / r.buy) * (r.buy - r.pay) : 0;
    if (free > 0) return free;
  }
  return 0;
}

/** How many more pieces until the next free one (0 = no offer for this product). */
export const untilNextFree = (qty: number, p: Item) => {
  const r = dealFor(p);
  return r ? r.buy - (qty % r.buy) : 0;
};
