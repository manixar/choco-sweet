# -*- coding: utf-8 -*-
"""Adds «نان فوکاچیا» (whole / slice) + a product story section.
Run from the project root:  python focaccia.py .
Safe to run twice: every step checks whether it was already applied."""
import io, os, sys

ROOT = sys.argv[1] if len(sys.argv) > 1 else '.'
ok, problems = [], []


def patch(rel, steps):
    path = os.path.join(ROOT, rel)
    src = io.open(path, encoding='utf-8').read().replace('\r\n', '\n')
    orig = src
    for name, done_marker, anchor, new in steps:
        if done_marker in src:
            ok.append(f'{rel}: {name} (already)')
            continue
        if anchor not in src:
            problems.append(f'{rel}: anchor not found for "{name}"')
            continue
        src = src.replace(anchor, new, 1)
        ok.append(f'{rel}: {name}')
    if src != orig:
        io.open(path, 'w', encoding='utf-8', newline='\n').write(src)


# ───────────── data ─────────────
PRODUCT = """  {
    slug: 'focaccia',
    index: 17,
    name: 'نان فوکاچیا',
    titleLines: ['نان', 'فوکاچیا'],
    price: 75_000,
    weightGrams: 180,
    category: 'classic',
    categoryLabel: 'کالکشن نان‌های دست‌ساز • ایتالیایی',
    description:
      'نان ایتالیایی پف‌دار و پرحفره با روغن زیتون، گوجه‌گیلاسی برشته، رزماری تازه و نمک دریا؛ رویه‌ای طلایی و ترد، مغزی نرم و ابری.',
    specs: { weight: 'دایرهٔ ۳۰ سانتی', serveTemp: '۴۵ درجه', proof: '۲۴ ساعت' },
    ingredients: { top: 'گوجه‌گیلاسی و رزماری تازه', bottom: 'خمیر پرآب با روغن زیتون' },
    allergens: 'حاوی گلوتن',
    badge: 'تازه از دل ایتالیا',
    images: {
      portrait: 'products/portrait-focaccia.png',
      floating: 'products/floating-focaccia.png',
      cart: 'products/thumb-focaccia.png',
      thumb: 'products/thumb-focaccia.png',
    },
    variants: [
      { id: 'whole', label: 'دایرهٔ کامل', detail: '۳۰ سانتی • برای جمع', price: 250_000, weightGrams: 750 },
      { id: 'slice', label: 'یک اسلایس', detail: 'برشی گرم • برای خودت', price: 75_000, weightGrams: 180, thumb: 'products/thumb-focaccia-slice.png' },
    ],
    defaultVariant: 'slice',
    story: {
      kicker: 'داستان فوکاچیا',
      title: 'نانی که از کنار آتش آمد',
      paragraphs: [
        'اسمش از لاتین می‌آید: «پانیس فوکاچیوس»، یعنی نانی که روی «فوکوس» پخته می‌شد؛ همان اجاق و آتشی که دل هر خانهٔ رومی بود. پیش از آنکه تنور به همهٔ خانه‌ها برسد، خمیر را روی سنگ داغِ کنار آتش پهن می‌کردند و بوی نان، خانه را گرم می‌کرد.',
        'قرن‌ها بعد، در بندرهای لیگوریا، نانواهای جنوا یاد گرفتند خمیر را با سرانگشت گود کنند تا هر چاله برکه‌ای کوچک از روغن زیتون و نمک دریا شود. هنوز هم در کوچه‌های جنوا خیلی‌ها صبحشان را با تکه‌ای فوکاچیای گرم و یک فنجان کاپوچینو شروع می‌کنند.',
        'پایین‌تر، در جنوب و در آفتاب پولیا، مادربزرگ‌ها گوجه‌گیلاسی‌های رسیده را در همین چاله‌ها فرو می‌کنند و رزماری تازه رویش می‌پاشند. فوکاچیای چوکوبار از همین سفره الهام گرفته: خمیری که آرام و با حوصله ور می‌آید، مغزی پرحفره و ابری، و رویه‌ای طلایی که زیر دندان صدا می‌دهد.',
        'یک دایرهٔ کامل را برای سفرهٔ جمع ببرید، یا یک اسلایس گرم را برای خودتان. فوکاچیا از همان اول نانی بود برای تقسیم کردن.',
      ],
      signature: 'از جنوا تا پولیا • از پولیا تا چوکوبار',
    },
    hasPage: true,
  },
];

export const getProduct"""

GET_PRODUCT_NEW = """/** A cart slug can point at one size of a product: «focaccia~slice». */
export const getProduct = (slug: string): Product | undefined => {
  const [base, variantId] = slug.split('~');
  const product = products.find((p) => p.slug === base);
  if (!product || !variantId) return product;
  const v = product.variants?.find((x) => x.id === variantId);
  if (!v) return undefined;
  const thumb = v.thumb ?? product.images.thumb;
  return {
    ...product,
    slug,
    name: `${product.name} • ${v.label}`,
    price: v.price,
    weightGrams: v.weightGrams,
    images: { ...product.images, thumb, cart: thumb ?? product.images.cart },
    variants: undefined,
  };
};

/** Quick «add» buttons on cards add the default size of a product that has sizes. */
export const cartSlug = (slug: string) => {
  const p = products.find((x) => x.slug === slug);
  if (!p?.variants?.length) return slug;
  return `${slug}~${p.defaultVariant ?? p.variants[0].id}`;
};"""

patch('src/data/products.ts', [
    ('types', 'export interface ProductVariant', 'export interface Product {',
     """export interface ProductVariant {
  id: string;
  label: string;
  detail: string;
  price: number;
  weightGrams: number;
  thumb?: string;
}

export interface ProductStory {
  kicker: string;
  title: string;
  paragraphs: string[];
  signature?: string;
}

export interface Product {"""),
    ('fields', 'variants?: ProductVariant[]', '  hasPage: boolean;\n}',
     """  hasPage: boolean;
  /** Sizes sold separately (e.g. a whole round and a slice). `price` is the cheapest one. */
  variants?: ProductVariant[];
  defaultVariant?: string;
  /** Long story shown under the product page. */
  story?: ProductStory;
}"""),
    ('focaccia product', "slug: 'focaccia'", '];\n\nexport const getProduct', PRODUCT),
    ('getProduct with sizes', 'export const cartSlug',
     'export const getProduct = (slug: string) => products.find((p) => p.slug === slug);', GET_PRODUCT_NEW),
])

# ───────────── cart: quick add picks the default size ─────────────
patch('src/state/cart.tsx', [
    ('import cartSlug', 'cartSlug', "import { getProduct, SHIPPING_FEE, type Product } from '../data/products';",
     "import { cartSlug, getProduct, SHIPPING_FEE, type Product } from '../data/products';"),
    ('add → default size', 'const key = cartSlug(slug)',
     """  const add = useCallback((slug: string) => {
    setItems((prev) => {
      const found = prev.find((i) => i.slug === slug);
      return found
        ? prev.map((i) => (i.slug === slug ? { ...i, qty: i.qty + 1 } : i))
        : [...prev, { slug, qty: 1 }];
    });
  }, []);""",
     """  const add = useCallback((slug: string) => {
    const key = cartSlug(slug);
    setItems((prev) => {
      const found = prev.find((i) => i.slug === key);
      return found
        ? prev.map((i) => (i.slug === key ? { ...i, qty: i.qty + 1 } : i))
        : [...prev, { slug: key, qty: 1 }];
    });
  }, []);"""),
])

# ───────────── price labels «از …» on cards ─────────────
patch('src/pages/Collection/Collection.tsx', [
    ('«از» price', "product.variants ? 'از ' : ''", '<span className={s.price}>{toman(product.price)}</span>',
     "<span className={s.price}>{product.variants ? 'از ' : ''}{toman(product.price)}</span>"),
])
patch('src/components/ui/MoreShelf.tsx', [
    ('«از» price', "p.variants ? 'از ' : ''", '<span className={s.tag}>{toman(p.price)}</span>',
     "<span className={s.tag}>{p.variants ? 'از ' : ''}{toman(p.price)}</span>"),
])

# ───────────── product page ─────────────
STORY_COMPONENT = """
function ProductStory({ story, image, name }: { story: ProductStory; image: string; name: string }) {
  return (
    <section className={s.tale} aria-labelledby="product-story-title">
      <div className={s.taleArt} aria-hidden>
        <img src={asset(image)} alt="" loading="lazy" />
      </div>
      <div className={s.taleText}>
        <p className={s.taleKicker}>
          <span className={s.accent} aria-hidden />
          {story.kicker}
        </p>
        <h2 id="product-story-title" className={s.taleTitle}>
          {story.title}
        </h2>
        {story.paragraphs.map((p, i) => (
          <p key={i} className={`${s.taleParagraph} ${i === 0 ? s.taleLead : ''}`}>
            {p}
          </p>
        ))}
        {story.signature && <p className={s.taleSignature}>{story.signature}</p>}
        <span className={s.srOnly}>{name}</span>
      </div>
    </section>
  );
}
"""

SIZES = """            {product.variants && (
              <div className={s.sizes} role="radiogroup" aria-label="انتخاب اندازه">
                {product.variants.map((v) => {
                  const on = v.id === variant?.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      className={`${s.size} ${on ? s.sizeActive : ''}`}
                      onClick={() => setVariantId(v.id)}
                    >
                      <img src={asset(v.thumb ?? product.images.thumb ?? product.images.portrait)} alt="" className={s.sizeThumb} />
                      <span className={s.sizeText}>
                        <b>{v.label}</b>
                        <small>{v.detail}</small>
                      </span>
                      <span className={s.sizePrice}>{toman(v.price)}</span>
                    </button>
                  );
                })}
              </div>
            )}
            <div className={s.purchase}>"""

patch('src/pages/Product/Product.tsx', [
    ('imports', 'type ProductStory', "import { getProduct, products } from '../../data/products';",
     "import { getProduct, products, type ProductStory } from '../../data/products';"),
    ('base slug + size state', 'const [variantId, setVariantId]', '  const product = getProduct(slug);',
     """  const baseSlug = slug.split('~')[0];
  const product = getProduct(baseSlug);
  const [variantId, setVariantId] = useState<string | undefined>(() => slug.split('~')[1]);
  const variant =
    product?.variants?.find((v) => v.id === variantId) ??
    product?.variants?.find((v) => v.id === product.defaultVariant) ??
    product?.variants?.[0];"""),
    ('size picker', 'role="radiogroup"', '            <div className={s.purchase}>', SIZES),
    ('add selected size', 'add(variant ?', 'onClick={() => add(product.slug)}>',
     'onClick={() => add(variant ? `${product.slug}~${variant.id}` : product.slug)}>'),
    ('button price', 'toman(variant?.price ?? product.price)', 'افزودن به جعبه • {toman(product.price)}',
     'افزودن به جعبه • {toman(variant?.price ?? product.price)}'),
    ('story section', '<ProductStory', '      </div>\n    </PageShell>',
     '      </div>\n      {product.story && (\n        <ProductStory story={product.story} image={product.images.portrait} name={product.name} />\n      )}\n    </PageShell>'),
    ('story component', 'function ProductStory', '\nfunction Spec(', STORY_COMPONENT + '\nfunction Spec('),
])

CSS = """
/* the hero keeps its own height when the story section follows it */
.viewport {
  flex: 1 0 auto;
}

/* ---------- Sizes (whole / slice) ---------- */
.sizes {
  width: 100%;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}
.size {
  position: relative;
  display: grid;
  grid-template-columns: 44px 1fr;
  grid-template-rows: auto auto;
  align-items: center;
  column-gap: 10px;
  row-gap: 2px;
  padding: 10px 12px;
  border-radius: 18px;
  border: 1.5px solid var(--color-border);
  background: var(--color-panel);
  color: var(--color-text);
  font: inherit;
  text-align: right;
  cursor: pointer;
  transition: border-color 0.2s, box-shadow 0.2s, transform 0.2s;
}
.size:hover {
  transform: translateY(-1px);
}
.sizeActive {
  border-color: var(--color-accent);
  background: var(--color-accent-tint, #fbe9ea);
  box-shadow: 0 10px 20px -14px rgba(163, 36, 59, 0.9);
}
.sizeActive::after {
  content: '✓';
  position: absolute;
  top: -7px;
  left: -7px;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-size: 11px;
  font-weight: 800;
  background: var(--color-accent);
  color: var(--color-on-accent);
}
.sizeThumb {
  grid-row: 1 / 3;
  width: 44px;
  height: 44px;
  object-fit: contain;
}
.sizeText {
  display: flex;
  flex-direction: column;
  line-height: 1.5;
}
.sizeText b {
  font-size: 14px;
  font-weight: 800;
}
.sizeText small {
  font-size: 10.5px;
  color: var(--color-muted);
}
.sizePrice {
  grid-column: 2;
  font-size: 12.5px;
  font-weight: 800;
  color: var(--color-accent);
}

/* ---------- Product story ---------- */
.tale {
  position: relative;
  margin: 56px auto 120px;
  max-width: 1120px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr);
  align-items: center;
  gap: 56px;
  padding: 48px 56px;
  border-radius: 36px;
  background:
    radial-gradient(120% 90% at 0% 100%, rgba(163, 36, 59, 0.08), transparent 60%),
    var(--color-panel);
  border: 1px solid var(--color-border);
  box-shadow: 0 30px 60px -40px rgba(59, 31, 26, 0.45);
  overflow: hidden;
}
.tale::before {
  content: '';
  position: absolute;
  inset: 0 0 auto 0;
  height: 10px;
  background: repeating-linear-gradient(90deg, var(--color-accent) 0 28px, #fcefdc 28px 56px);
  opacity: 0.9;
}
.taleArt {
  order: 2;
  display: grid;
  place-items: center;
}
.taleArt img {
  width: 100%;
  height: auto;
  filter: drop-shadow(0 26px 30px rgba(59, 31, 26, 0.25));
  transform: rotate(-4deg);
}
.taleText {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.taleKicker {
  display: flex;
  align-items: center;
  gap: 9px;
  font-size: 13px;
  font-weight: 700;
  color: var(--color-accent);
}
.taleTitle {
  font-size: 34px;
  font-weight: 800;
  line-height: 1.5;
}
.taleParagraph {
  font-size: 15px;
  line-height: 2.1;
  color: var(--color-muted);
  text-align: justify;
}
.taleLead {
  font-size: 16px;
  color: var(--color-text);
}
.taleSignature {
  margin-top: 6px;
  font-size: 13px;
  font-weight: 700;
  color: var(--color-accent);
  font-style: italic;
}
.srOnly {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
}

@media (max-width: 900px) {
  .tale {
    grid-template-columns: 1fr;
    gap: 20px;
    margin: 8px 0 120px;
    padding: 34px 20px 28px;
    border-radius: 28px;
  }
  .taleArt {
    order: 0;
  }
  .taleArt img {
    width: 86%;
  }
  .taleTitle {
    font-size: 26px;
  }
  .taleParagraph {
    font-size: 14.5px;
    text-align: right;
  }
}
"""

css_path = os.path.join(ROOT, 'src/pages/Product/Product.module.css')
css = io.open(css_path, encoding='utf-8').read()
if '.tale {' in css:
    ok.append('Product.module.css: styles (already)')
else:
    io.open(css_path, 'a', encoding='utf-8', newline='\n').write(CSS)
    ok.append('Product.module.css: styles')

for f in ['portrait-focaccia.png', 'floating-focaccia.png', 'thumb-focaccia.png', 'thumb-focaccia-slice.png']:
    if not os.path.exists(os.path.join(ROOT, 'public/assets/products', f)):
        problems.append(f'missing image public/assets/products/{f}')

print('\n'.join('OK  ' + x for x in ok))
print('\n'.join('!!  ' + x for x in problems) or 'all good ✓')
