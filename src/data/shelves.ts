import { products, type Product } from './products';
import { TEXTS } from './site';

/** One row on the «همهٔ شیرینی‌ها» page. */
export interface Shelf {
  id: string;
  label: string;
  /** small emoji shown in the chip and the heading */
  icon: string;
  slugs: string[];
}

/**
 * Every product goes on exactly one shelf.
 * A new product that is not listed here shows up under «بقیهٔ ویترین» until you add it.
 */
/** Its products come from the category, so a cake added in the admin panel lands here by itself. */
const BIRTHDAY = 'birthday';

export const SHELVES: Shelf[] = [
  { id: BIRTHDAY, label: 'کیک تولد', icon: '🎂', slugs: [] },
  {
    id: 'viennoiserie',
    label: 'کروسان و وینوازری',
    icon: '🥐',
    slugs: [
      'butter-croissant',
      'pain-au-chocolat',
      'pistachio-new-york-roll',
      'apple-cinnamon-strudel',
      'strawberry-danish',
      'caramel-cinnamon-roll',
    ],
  },
  {
    id: 'sweets',
    label: 'دسر، کیک و دونات',
    icon: '🍰',
    slugs: ['san-sebastian-cheesecake', 'chocolate-babka', 'chocolate-sprinkle-donut'],
  },
  {
    id: 'savory',
    label: 'لقمه و نان شور',
    icon: '🥪',
    slugs: ['pizza-bite-bread', 'sesame-triangle', 'seeded-milk-roll', 'pumpkin-seed-knot'],
  },
  {
    id: 'bread',
    label: 'نان‌های دست‌ساز',
    icon: '🍞',
    slugs: [
      'focaccia',
      'sesame-simit',
      'ramadan-pide',
      'poppy-flower-bun',
      'sesame-swirl-brioche',
      'soft-shirmal',
      'protein-toast',
    ],
  },
];

const OTHERS = { id: 'others', icon: '✨', slugs: [] };

/** Shelves with their products, in shelf order; empty shelves are dropped. */
export function shelvesWith(list: Product[]): { shelf: Shelf; items: Product[] }[] {
  const onShelf = new Set(SHELVES.flatMap((s) => s.slugs));
  // cakes not put on another shelf in the panel
  const cakes = SHELVES.some((s) => s.id === BIRTHDAY) ? list.filter((p) => p.category === BIRTHDAY && !onShelf.has(p.slug)) : [];
  const placed = new Set([...onShelf, ...cakes.map((p) => p.slug)]);
  const rows = SHELVES.map((shelf) => ({
    shelf,
    items: [
      ...shelf.slugs.map((slug) => list.find((p) => p.slug === slug)).filter((p): p is Product => Boolean(p)),
      ...(shelf.id === BIRTHDAY ? cakes : []),
    ],
  }));
  rows.push({ shelf: { ...OTHERS, label: TEXTS.shelf_others }, items: list.filter((p) => !placed.has(p.slug)) });
  return rows.filter((r) => r.items.length > 0);
}

/** How many products a shelf holds (for the chip badge). */
export const shelfCount = (id: string) =>
  shelvesWith(products).find((r) => r.shelf.id === id)?.items.length ?? 0;
