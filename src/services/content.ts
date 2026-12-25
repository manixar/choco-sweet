/* ─────────────────────────────────────────────
   What the admin panel manages besides the database: texts, filter buttons, shelves,
   help pages, business details, stock badges, stories and the live offers.
   The panel writes them to assets/site-content.json. If the file is missing or broken,
   the built-in values stay.
   ───────────────────────────────────────────── */
import { BUSINESS } from '../data/business';
import { EXTRAS, GROUPS, HOME, TEXTS, type Group, type ProductExtra } from '../data/site';
import { SHELVES, type Shelf } from '../data/shelves';
import { RULES, type DealRule } from '../lib/deal';
import { BIRTHDAY, RATES, type Rates } from '../lib/delivery';
import { asset } from '../lib/format';
import { INFO_PAGES, type InfoPageContent } from '../pages/Info/content';
import { refreshExtras } from './catalog';

interface SiteContent {
  texts: Partial<typeof TEXTS>;
  home: Partial<typeof HOME>;
  groups: Group[];
  shelves: Shelf[];
  business: Partial<typeof BUSINESS>;
  pages: Pick<InfoPageContent, 'id' | 'label' | 'icon' | 'title' | 'lede' | 'blocks'>[];
  products: Record<string, ProductExtra>;
  delivery: Partial<Rates>;
  birthday: Partial<typeof BIRTHDAY>;
  /** null = the panel could not read them yet */
  deals: DealRule[] | null;
}

const replace = <T>(list: T[], next: unknown) => {
  if (Array.isArray(next)) list.splice(0, list.length, ...(next as T[]));
};

function apply(c: Partial<SiteContent>) {
  Object.assign(TEXTS, c.texts);
  Object.assign(HOME, c.home);
  Object.assign(BUSINESS, c.business);
  Object.assign(BIRTHDAY, c.birthday);
  Object.assign(RATES, c.delivery);
  Object.assign(EXTRAS, c.products);
  replace(GROUPS, c.groups);
  replace(SHELVES, c.shelves);
  replace(RULES, c.deals);
  for (const page of c.pages ?? []) {
    const mine = INFO_PAGES.find((p) => p.id === page.id);
    if (mine) Object.assign(mine, page, { path: mine.path });
  }
  refreshExtras();
}

/** Called once before the site is drawn; a late answer is still used. */
export async function hydrateContent(waitMs = 2500): Promise<void> {
  const load = async () => {
    try {
      const res = await fetch(asset('site-content.json'), { cache: 'no-cache' });
      if (res.ok && res.headers.get('content-type')?.includes('json')) apply(await res.json());
    } catch (e) {
      console.warn('[chocobar] site-content.json could not be read, showing the built-in texts', e);
    }
  };
  await Promise.race([load(), new Promise((r) => setTimeout(r, waitMs))]);
}
