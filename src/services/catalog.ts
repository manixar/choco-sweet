/* ─────────────────────────────────────────────
   Products from the server.

   The server is the source of truth for everything it keeps: names, texts, prices,
   categories, badges, options and the addresses of the photos.
   What the database has no column for (stories, stock badges, large photos of options)
   comes from the admin panel's file (services/content.ts), and before that from src/data/products.ts.
   Matching is by slug, and an option matches by its code (= the local option id).

   If the server is not set, unreachable, or has no products yet, the site keeps
   its built-in catalogue, so nothing breaks.
   ───────────────────────────────────────────── */

import { useSyncExternalStore } from 'react';
import { categories, products, type Category, type Product, type ProductVariant } from '../data/products';
import { EXTRAS } from '../data/site';
import { api, apiAll, hasApi, media } from './api';

interface ApiProductList {
  id: number;
  slug: string;
  name: string;
  price: number;
  category: string;
  badge?: string | null;
  thumb?: string | null;
}

interface ApiVariant {
  id: number;
  code: string;
  label: string;
  detail?: string | null;
  price: number;
  weight_grams?: number | null;
  is_single_unit?: boolean;
  is_default?: boolean;
  image_url?: string | null;
}

interface ApiProductDetail extends ApiProductList {
  title_line_1?: string | null;
  title_line_2?: string | null;
  weight_grams?: number | null;
  category_label?: string | null;
  description?: string | null;
  spec_weight?: string | null;
  spec_serve_temp?: string | null;
  spec_proof?: string | null;
  ingredient_top?: string | null;
  ingredient_bottom?: string | null;
  allergens?: string | null;
  variants: ApiVariant[];
  images: Record<string, string>;
}

const labelOf = (id: Category) => categories.find((c) => c.id === id)?.label ?? '';

/** The built-in names, kept for when the database holds unreadable text («U+FFFD» = letters already lost). */
const localLabels = new Map(categories.map((c) => [c.id, c.label]));
const readableLabel = (id: Category, label: string) =>
  label && !label.includes('\uFFFD') ? label : (localLabels.get(id) ?? id);

/** The built-in catalogue, kept so the server data can borrow its photos and stories. */
const local = new Map(products.map((p) => [p.slug, structuredClone(p)]));

/* ---------- a tiny store so React re-renders when prices/options arrive ---------- */
let version = 0;
const listeners = new Set<() => void>();
const bump = () => {
  version++;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
/** Changes whenever the catalogue is updated from the server. */
export const useCatalogVersion = () => useSyncExternalStore(subscribe, () => version);

/** Where the current catalogue came from. */
export let catalogSource: 'local' | 'server' = 'local';
/** Why the built-in catalogue is showing although a server is set. */
export let catalogProblem: '' | 'empty' | 'unreachable' = '';

const text = (v: string | null | undefined, fallback: string) => (v && v.trim() ? v : fallback);

/** Put the admin panel's stock badge, story and large option photos on a product. */
function withExtras(p: Product): Product {
  const e = EXTRAS[p.slug];
  if (!e) return p;
  p.stock = e.stock ?? undefined;
  p.variantsLabel = e.variants_label || undefined;
  p.story = e.story ?? undefined;
  p.variants?.forEach((v) => {
    v.image = e.option_images[v.id] || undefined;
  });
  return p;
}
/** The panel's file arrived (services/content.ts). */
export function refreshExtras() {
  products.forEach(withExtras);
  bump();
}

function fromList(p: ApiProductList, index: number): Product {
  const base = local.get(p.slug);
  const category = p.category || base?.category || 'classic';
  const thumb = media(p.thumb);
  if (base) {
    return {
      ...structuredClone(base),
      apiId: p.id,
      name: p.name || base.name,
      price: p.price,
      category,
      badge: p.badge || undefined,
      images: thumb ? { ...base.images, thumb, cart: thumb } : { ...base.images },
    };
  }
  // a product that exists only on the server
  const photo = thumb ?? 'products/thumb-croissant.png';
  return {
    slug: p.slug,
    apiId: p.id,
    index,
    name: p.name,
    titleLines: [p.name, ''],
    price: p.price,
    weightGrams: 0,
    category,
    categoryLabel: labelOf(category),
    description: '',
    specs: { weight: '—', serveTemp: '—', proof: '—' },
    ingredients: { top: '', bottom: '' },
    allergens: '',
    badge: p.badge || undefined,
    images: { portrait: photo, floating: photo, thumb: photo, cart: photo },
    hasPage: true,
  };
}

/** Fill in options, ids and texts. An empty text in the database is empty on the site too. */
function applyDetail(target: Product, d: ApiProductDetail) {
  const base = local.get(target.slug);
  const img = (k: string) => media(d.images?.[k]);
  const fa = (n?: number | null) => (n ? `${new Intl.NumberFormat('fa-IR').format(n)} گرم` : '—');
  target.titleLines = [
    text(d.title_line_1, d.name),
    text(d.title_line_2, ''),
  ];
  target.weightGrams = d.weight_grams ?? base?.weightGrams ?? 0;
  target.categoryLabel = text(d.category_label, labelOf(target.category));
  target.description = text(d.description, '');
  target.specs = {
    weight: text(d.spec_weight, fa(d.weight_grams)),
    serveTemp: text(d.spec_serve_temp, '—'),
    proof: text(d.spec_proof, '—'),
  };
  target.ingredients = {
    top: text(d.ingredient_top, ''),
    bottom: text(d.ingredient_bottom, ''),
  };
  target.allergens = text(d.allergens, '');
  target.images = {
    portrait: img('portrait') ?? target.images.portrait,
    floating: img('floating') ?? img('portrait') ?? target.images.floating,
    thumb: img('thumb') ?? target.images.thumb,
    cart: img('thumb') ?? target.images.cart,
  };

  const active = d.variants ?? [];
  if (active.length === 0) {
    // no options on the server → sold as one thing
    target.variants = undefined;
    target.defaultVariant = undefined;
    return;
  }
  const mine = new Map((base?.variants ?? []).map((v) => [v.id, v]));
  target.variants = active.map<ProductVariant>((v) => {
    const own = mine.get(v.code);
    const photo = media(v.image_url);
    return {
      id: v.code,
      apiId: v.id,
      label: v.label || own?.label || v.code,
      detail: v.detail ?? own?.detail ?? '',
      price: v.price,
      weightGrams: v.weight_grams ?? own?.weightGrams ?? 0,
      noDeal: v.is_single_unit === undefined ? own?.noDeal : !v.is_single_unit,
      thumb: photo ?? own?.thumb,
      // the database keeps one small photo per option; the large one comes from the site
      image: own ? own.image : photo,
    };
  });
  target.defaultVariant = active.find((v) => v.is_default)?.code ?? target.variants[0].id;
  target.price = Math.min(...target.variants.map((v) => v.price));
  // whole cakes only: «۴ عدد» must not promise a gift the server does not give
  target.noDeal = target.variants.every((v) => v.noDeal);
  withExtras(target);
}

const details = new Map<string, Promise<void>>();

/** Load one product's options from the server (once). Needed before ordering it. */
export function loadDetail(slug: string): Promise<void> {
  if (!hasApi || catalogSource !== 'server') return Promise.resolve();
  let p = details.get(slug);
  if (!p) {
    p = api<ApiProductDetail>(`/products/${encodeURIComponent(slug)}/`)
      .then((d) => {
        const target = products.find((x) => x.slug === slug);
        if (target) {
          applyDetail(target, d);
          bump();
        }
      })
      .catch((e) => {
        details.delete(slug); // try again next time
        throw e;
      });
    details.set(slug, p);
  }
  return p;
}

/** Run at most `n` jobs at a time. */
async function pool<T>(items: T[], n: number, job: (t: T) => Promise<unknown>) {
  const queue = [...items];
  await Promise.all(
    Array.from({ length: Math.min(n, queue.length) }, async () => {
      while (queue.length) await job(queue.shift()!).catch(() => undefined);
    }),
  );
}

/**
 * Called once before the site is drawn. Waits at most `waitMs` for the product list;
 * a slower answer is still used when it arrives, and the options and prices of each
 * product keep arriving in the background.
 */
/** Sizes and flavours come after the list; until then a box may hold options the site does not know yet. */
export let optionsLoading = false;

export async function hydrateCatalog(waitMs = 3500): Promise<void> {
  if (!hasApi) return;
  const load = async () => {
    try {
      const [list, cats] = await Promise.all([
        apiAll<ApiProductList>('/products/'),
        apiAll<{ id: string; label: string }>('/categories/').catch(() => []),
      ]);
      if (cats.length) categories.splice(0, categories.length, ...cats.map(({ id, label }) => ({ id, label: readableLabel(id, label) })));
      if (!list.length) {
        console.warn('[chocobar] the server has no products yet — showing the built-in catalogue');
        catalogProblem = 'empty';
        bump();
        return;
      }
      // numbered in the order set in the admin panel
      const merged = list.map((p, i) => withExtras(fromList(p, i + 1)));
      products.splice(0, products.length, ...merged);
      catalogSource = 'server';
      bump();
      optionsLoading = true;
      void pool(
        merged.map((p) => p.slug),
        4,
        loadDetail,
      ).finally(() => {
        optionsLoading = false;
        bump();
      });
    } catch (e) {
      console.warn('[chocobar] product list from the server failed — showing the built-in catalogue', e);
      catalogProblem = 'unreachable';
      bump();
    }
  };
  await Promise.race([load(), new Promise((r) => setTimeout(r, waitMs))]);
}
