import { products, type ProductStory } from './products';

export { fill, TEXTS } from './texts';

/*
 * Choices of the site that the admin panel («محتوای سایت») can change.
 * These are the built-in values; services/content.ts puts the panel's values over them
 * before the pages are drawn. The texts are in texts.ts.
 */
export const HOME = {
  /** Pastries floating in the hero showcase (main, back-left, front). */
  hero: ['butter-croissant', 'pistachio-new-york-roll', 'pain-au-chocolat'],
  /** How many pastries the home page shows before the "see all" shelf. */
  limit: 6,
  /** The first «fresh from the oven» pop-up is about this one. */
  oven: 'pain-au-chocolat',
  perks: [
    { icon: '🤲', text: 'دست‌ساز' },
    { icon: '⏳', text: 'آرام‌تخمیر' },
    { icon: '🔥', text: 'تازه از فر' },
  ],
};

/** Extra filter buttons next to the categories; a product can be in several. */
export interface Group {
  id: string;
  label: string;
  slugs: string[];
}
export const GROUPS: Group[] = [
  { id: 'cafe', label: 'سفارش کافه', slugs: products.filter((p) => p.forCafe).map((p) => p.slug) },
];

/** What the database has no column for, by product slug. */
export interface ProductExtra {
  /** the number on the card; null = no badge */
  stock: number | null;
  variants_label: string;
  story: ProductStory | null;
  /** option code → its large photo */
  option_images: Record<string, string>;
}
/** Empty until the panel's file arrives; the values in data/products.ts count until then. */
export const EXTRAS: Record<string, ProductExtra> = {};
