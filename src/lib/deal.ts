/**
 * «۴ تا بخری، یکیش مهمون ماست»
 * Every price is for ONE piece / ONE slice. For each pastry separately,
 * every `buy` pieces cost only `pay` pieces: 4 → 3, 8 → 6, 5 → 4.
 * Whole rounds (focaccia, San Sebastián) are not included (`noDeal`).
 * Change the numbers here; the backend has the same rule in the `pricing_rules` table.
 */
export const DEAL = { buy: 4, pay: 3, title: '۴ تا بخری، یکیش مهمون ماست' };

/** How many pieces of this line are free. */
export const freeUnits = (qty: number, eligible = true) =>
  eligible ? Math.floor(qty / DEAL.buy) * (DEAL.buy - DEAL.pay) : 0;

/** How many more pieces until the next free one (0 = none needed / not eligible). */
export const untilNextFree = (qty: number, eligible = true) =>
  eligible ? DEAL.buy - (qty % DEAL.buy) : 0;
