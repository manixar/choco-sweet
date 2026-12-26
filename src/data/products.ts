/** A category id. The list comes from the server (GET /categories/) when there is one. */
export type Category = string;

export const categories: { id: Category; label: string }[] = [
  { id: 'classic', label: 'کلاسیک' },
  { id: 'chocolate', label: 'شکلاتی' },
  { id: 'fruit', label: 'میوه‌ای' },
];

export interface ProductVariant {
  id: string;
  label: string;
  detail: string;
  price: number;
  weightGrams: number;
  /** true = not part of «۴ = ۳» (whole rounds). */
  noDeal?: boolean;
  thumb?: string;
  /** Big floating photo on the product page for this option. */
  image?: string;
  /** id of this option on the server (filled in by services/catalog.ts) */
  apiId?: number;
}

export interface ProductStory {
  kicker: string;
  title: string;
  paragraphs: string[];
  signature?: string;
}

export interface Product {
  slug: string;
  /** id on the server (filled in by services/catalog.ts); needed to place an order */
  apiId?: number;
  index: number;
  name: string;
  titleLines: [string, string];
  price: number;
  weightGrams: number;
  category: Category;
  categoryLabel: string;
  description: string;
  specs: { weight: string; serveTemp: string; proof: string };
  ingredients: { top: string; bottom: string };
  allergens: string;
  badge?: string;
  images: {
    portrait: string;
    floating?: string;
    cart?: string;
    thumb?: string;
  };
  ambient?: string;
  /** Only products with a product page in the Figma file get one. */
  hasPage: boolean;
  /** How many are left today (shown on the card). 0 = sold out. */
  stock?: number;
  /** Excluded from «۴ = ۳». */
  noDeal?: boolean;
  /** Shown under the «سفارش کافه» filter. */
  forCafe?: boolean;
  /** Sizes sold separately (e.g. a whole round and a slice). `price` is the cheapest one. */
  variants?: ProductVariant[];
  defaultVariant?: string;
  /** What the option picker on the product page chooses (default: size). */
  variantsLabel?: string;
  /** Long story shown under the product page. */
  story?: ProductStory;
}

export const products: Product[] = [
  {
    slug: 'butter-croissant',
    forCafe: true,
    index: 1,
    stock: 10,
    name: 'کروسان',
    titleLines: ['کروسان', 'فرانسوی'],
    price: 150_000,
    weightGrams: 90,
    category: 'classic',
    categoryLabel: 'کالکشن وینوازری • کلاسیک فرانسوی',
    description: 'هلالی از هزار لایهٔ طلایی؛ با کرهٔ خالص، پوسته‌ای ترد و قلبی سبک و ابری.',
    specs: { weight: '۹۰ گرم', serveTemp: '۲۶ درجه', proof: '۴۸ ساعت' },
    ingredients: { top: 'کرهٔ خالص فرانسوی', bottom: 'خمیر هزارلای دست‌ساز' },
    allergens: 'حاوی گلوتن، شیر و تخم‌مرغ',
    images: {
      portrait: 'products/portrait-croissant.png',
      floating: 'products/floating-croissant.png',
      cart: 'products/cart-croissant.png',
      thumb: 'products/thumb-croissant.png',
    },
    variantsLabel: 'انتخاب طعم',
    variants: [
      { id: 'butter', label: 'کره‌ای', detail: 'کلاسیک فرانسوی • کرهٔ خالص', price: 150_000, weightGrams: 90, thumb: 'products/thumb-croissant.png', image: 'products/floating-croissant.png' },
      { id: 'nutella', label: 'شکلاتی با دل نوتلا', detail: 'شکلات فندقی • فندق برشته', price: 185_000, weightGrams: 120, thumb: 'products/thumb-croissant-nutella.png', image: 'products/floating-croissant-nutella.png' },
      { id: 'pistachio', label: 'با دل پسته', detail: 'کرم پسته • پستهٔ ایرانی', price: 210_000, weightGrams: 120, thumb: 'products/thumb-croissant-pistachio.png', image: 'products/floating-croissant-pistachio.png' },
      { id: 'almond', label: 'با چهرهٔ بادام', detail: 'فرانژیپان • بادام برشته', price: 175_000, weightGrams: 110, thumb: 'products/thumb-croissant-almond.png', image: 'products/floating-croissant-almond.png' },
    ],
    defaultVariant: 'butter',
    hasPage: true,
  },
  {
    slug: 'apple-cinnamon-strudel',
    forCafe: true,
    index: 2,
    stock: 10,
    name: 'اشترودل سیب و دارچین',
    titleLines: ['اشترودل', 'سیب و دارچین'],
    price: 165_000,
    weightGrams: 150,
    category: 'fruit',
    categoryLabel: 'کالکشن وینوازری • میوه‌ای و معطر',
    description: 'لایه‌های نازک و برشته، آغوشی برای سیب کاراملی و عطر گرم دارچین سیلان.',
    specs: { weight: '۱۵۰ گرم', serveTemp: '۳۰ درجه', proof: '۲۴ ساعت' },
    ingredients: { top: 'سیب کاراملی و دارچین', bottom: 'خمیر نازک و برشته' },
    allergens: 'حاوی گلوتن، شیر و گردو',
    images: {
      portrait: 'products/portrait-strudel.png',
      floating: 'products/floating-strudel.png',
    },
    hasPage: true,
  },
  {
    slug: 'pain-au-chocolat',
    forCafe: true,
    index: 3,
    stock: 10,
    name: 'پن شکلات',
    titleLines: ['پن', 'شکلات'],
    price: 150_000,
    weightGrams: 110,
    category: 'chocolate',
    categoryLabel: 'کالکشن وینوازری • شکلاتی و عمیق',
    description: 'خمیر کره‌ای آرام‌تخمیر با دو رگه شکلات تلخ؛ تردی ظریف، پایانی عمیق و مخملی.',
    specs: { weight: '۱۱۰ گرم', serveTemp: '۲۶ درجه', proof: '۴۸ ساعت' },
    ingredients: { top: 'شکلات تلخ ۷۰ درصد', bottom: 'لایه‌های کره‌ای طلایی' },
    allergens: 'حاوی گلوتن، شیر و تخم‌مرغ',
    images: {
      portrait: 'products/portrait-pain.png',
      floating: 'products/floating-pain.png',
    },
    hasPage: true,
  },
  {
    slug: 'pistachio-new-york-roll',
    forCafe: true,
    index: 4,
    stock: 10,
    name: 'نیویورک رول پسته',
    titleLines: ['نیویورک رول', 'پسته'],
    price: 240_000,
    weightGrams: 180,
    category: 'chocolate',
    categoryLabel: 'کالکشن وینوازری',
    description: 'حلقه‌ای از صدها لایهٔ کره‌ای ترد که دور خودش پیچیده؛ لبریز از کرم پستهٔ ابریشمی، با روکش شکلات سفید پسته‌ای و خردهٔ پسته و گلبرگ گل‌محمدی.',
    specs: { weight: '۱۸۰ گرم', serveTemp: '۱۸ درجه', proof: '۴۸ ساعت' },
    ingredients: { top: 'روکش پسته و گلبرگ گل‌محمدی', bottom: 'لایه‌های کره‌ای مارپیچ' },
    allergens: 'حاوی گلوتن، شیر، تخم‌مرغ و پسته',
    badge: 'امضای چوکوبار',
    images: {
      portrait: 'products/portrait-pistachio.png',
      floating: 'products/portrait-pistachio.png',
      cart: 'products/portrait-pistachio.png',
      thumb: 'products/portrait-pistachio.png',
    },
    hasPage: true,
  },
  {
    slug: 'strawberry-danish',
    forCafe: true,
    index: 5,
    stock: 10,
    name: 'دانمارکی توت‌فرنگی',
    titleLines: ['دانمارکی', 'توت‌فرنگی'],
    price: 185_000,
    weightGrams: 140,
    category: 'fruit',
    categoryLabel: 'کالکشن وینوازری • تازه و میوه‌ای',
    description: 'توت‌فرنگی‌های براق بر بستری از کرم وانیل؛ قاب طلایی خمیر، لطیف و ترد در هر گاز.',
    specs: { weight: '۱۴۰ گرم', serveTemp: '۲۰ درجه', proof: '۴۸ ساعت' },
    ingredients: { top: 'توت‌فرنگی تازه و براق', bottom: 'کرم وانیل ماداگاسکار' },
    allergens: 'حاوی گلوتن، شیر و تخم‌مرغ',
    images: {
      portrait: 'products/portrait-strawberry.png',
      floating: 'products/floating-strawberry.png',
    },
    ambient: 'decor/ambient-strawberry.svg',
    hasPage: true,
  },
  {
    slug: 'caramel-cinnamon-roll',
    forCafe: true,
    index: 6,
    stock: 10,
    name: 'رول دارچین کاراملی',
    titleLines: ['رول دارچین', 'کاراملی'],
    price: 175_000,
    weightGrams: 160,
    category: 'classic',
    categoryLabel: 'کالکشن وینوازری • گرم و دلنشین',
    description: 'مارپیچی نرم از دارچین، پوشیده در کارامل کره‌ای و گردوی برشته؛ یک آغوش شیرین.',
    specs: { weight: '۱۶۰ گرم', serveTemp: '۳۰ درجه', proof: '۲۴ ساعت' },
    ingredients: { top: 'کارامل کره‌ای و گردو', bottom: 'مارپیچ دارچین سیلان' },
    allergens: 'حاوی گلوتن، شیر و گردو',
    images: {
      portrait: 'products/portrait-cinnamon.png',
      floating: 'products/floating-cinnamon.png',
    },
    hasPage: true,
  },
  {
    slug: 'sesame-simit',
    index: 7,
    stock: 10,
    name: 'نان سیمیت کنجدی',
    titleLines: ['نان سیمیت', 'کنجدی'],
    price: 200_000,
    weightGrams: 120,
    category: 'classic',
    categoryLabel: 'کالکشن نان‌های دست‌ساز • کلاسیک استانبولی',
    description: 'حلقه‌ای تابیده و برشته، غلتیده در شیرهٔ انگور و کنجد طلایی؛ پوسته‌ای ترد و مغزی نرم و گرم.',
    specs: { weight: '۱۲۰ گرم', serveTemp: '۴۰ درجه', proof: '۱۲ ساعت' },
    ingredients: { top: 'کنجد برشتهٔ طلایی', bottom: 'خمیر تابیده با شیرهٔ انگور' },
    allergens: 'حاوی گلوتن و کنجد',
    images: {
      portrait: 'products/portrait-simit.png',
      floating: 'products/floating-simit.png',
      cart: 'products/thumb-simit.png',
      thumb: 'products/thumb-simit.png',
    },
    hasPage: true,
  },
  {
    slug: 'ramadan-pide',
    index: 8,
    stock: 10,
    name: 'نان پیده',
    titleLines: ['نان پیده', 'ترکی'],
    price: 150_000,
    weightGrams: 250,
    category: 'classic',
    categoryLabel: 'کالکشن نان‌های دست‌ساز • سنتی ترکی',
    description: 'قرصی پف‌دار و طلایی با نقش شبکه‌ای، براق از زردهٔ تخم‌مرغ و پوشیده از کنجد سفید و سیاه‌دانه؛ گرم و نرم از دل تنور.',
    specs: { weight: '۲۵۰ گرم', serveTemp: '۴۵ درجه', proof: '۶ ساعت' },
    ingredients: { top: 'کنجد سفید و سیاه‌دانه', bottom: 'خمیر نرم با رویهٔ زرده' },
    allergens: 'حاوی گلوتن، تخم‌مرغ و کنجد',
    images: {
      portrait: 'products/portrait-pide.png',
      floating: 'products/floating-pide.png',
      cart: 'products/thumb-pide.png',
      thumb: 'products/thumb-pide.png',
    },
    hasPage: true,
  },
  {
    slug: 'sesame-triangle',
    index: 9,
    stock: 10,
    name: 'نون مثلثی بامواد پیتزا',
    titleLines: ['نان مثلثی', 'کنجدی'],
    price: 70_000,
    weightGrams: 90,
    category: 'classic',
    categoryLabel: 'کالکشن نان‌های دست‌ساز • نان چای',
    description: 'سه‌گوشی پف‌دار با رویهٔ براق زرده، پوشیده از کنجد سفید و چند دانه سیاه‌دانه؛ نرم و کره‌ای از اولین گاز.',
    specs: { weight: '۹۰ گرم', serveTemp: '۴۰ درجه', proof: '۴ ساعت' },
    ingredients: { top: 'کنجد سفید و سیاه‌دانه', bottom: 'خمیر کره‌ای نرم' },
    allergens: 'حاوی گلوتن، تخم‌مرغ، لبنیات و کنجد',
    images: {
      portrait: 'products/portrait-triangle.png',
      floating: 'products/floating-triangle.png',
      cart: 'products/thumb-triangle.png',
      thumb: 'products/thumb-triangle.png',
    },
    hasPage: true,
  },
  {
    slug: 'poppy-flower-bun',
    index: 10,
    stock: 10,
    name: 'نان فطیر',
    titleLines: ['نان گل', 'خشخاشی'],
    price: 70_000,
    weightGrams: 130,
    category: 'classic',
    categoryLabel: 'کالکشن نان‌های دست‌ساز • نان‌های نقش‌دار',
    description: 'گِردی طلایی با نقش گل برجسته، براق و لطیف؛ با قلبی از دانه‌های خشخاش و عطر ملایم زعفران.',
    specs: { weight: '۱۳۰ گرم', serveTemp: '۴۰ درجه', proof: '۵ ساعت' },
    ingredients: { top: 'دانه‌های خشخاش', bottom: 'خمیر زعفرانی نقش گل' },
    allergens: 'حاوی گلوتن، تخم‌مرغ و لبنیات',
    images: {
      portrait: 'products/portrait-flower.png',
      floating: 'products/floating-flower.png',
      cart: 'products/thumb-flower.png',
      thumb: 'products/thumb-flower.png',
    },
    hasPage: true,
  },
  {
    slug: 'sesame-swirl-brioche',
    index: 11,
    stock: 10,
    name: 'بریوش حلزونی کنجدی',
    titleLines: ['بریوش حلزونی', 'کنجدی'],
    price: 50_000,
    weightGrams: 110,
    category: 'classic',
    categoryLabel: 'کالکشن نان‌های دست‌ساز • بریوش کره‌ای',
    description: 'رشته‌ای از خمیر بریوش که دور خودش پیچیده و برشته شده؛ رویه‌ای کاراملی و براق با کنجد و سیاه‌دانه.',
    specs: { weight: '۱۱۰ گرم', serveTemp: '۳۵ درجه', proof: '۸ ساعت' },
    ingredients: { top: 'کنجد سفید و سیاه‌دانه', bottom: 'بریوش کره‌ای پیچیده' },
    allergens: 'حاوی گلوتن، تخم‌مرغ، لبنیات و کنجد',
    images: {
      portrait: 'products/portrait-spiral.png',
      floating: 'products/floating-spiral.png',
      cart: 'products/thumb-spiral.png',
      thumb: 'products/thumb-spiral.png',
    },
    hasPage: true,
  },
  {
    slug: 'chocolate-sprinkle-donut',
    forCafe: true,
    index: 12,
    stock: 10,
    name: 'دونات شکلاتی رنگین‌کمانی',
    titleLines: ['دونات شکلاتی', 'رنگین‌کمانی'],
    price: 60_000,
    weightGrams: 95,
    category: 'chocolate',
    categoryLabel: 'کالکشن شکلاتی • دونات تازه',
    description: 'دوناتی پف‌دار و طلایی، غوطه‌ور در گاناش شکلات تلخ و پوشیده از ترافل‌های رنگی؛ شیرینی همیشه‌جوان.',
    specs: { weight: '۹۵ گرم', serveTemp: 'دمای اتاق', proof: '۳ ساعت' },
    ingredients: { top: 'گاناش شکلات و ترافل رنگی', bottom: 'خمیر دونات سرخ‌شده' },
    allergens: 'حاوی گلوتن، تخم‌مرغ، لبنیات و شکلات',
    images: {
      portrait: 'products/portrait-donut.png',
      floating: 'products/floating-donut.png',
      cart: 'products/thumb-donut.png',
      thumb: 'products/thumb-donut.png',
    },
    hasPage: true,
  },
  {
    slug: 'seeded-milk-roll',
    index: 13,
    stock: 10,
    name: 'نان پنیر گردو',
    titleLines: ['نان شیرمال', 'کنجدی'],
    price: 70_000,
    weightGrams: 100,
    category: 'classic',
    categoryLabel: 'کالکشن نان‌های دست‌ساز • نان شیری',
    description: 'نانی ابری و کِشدار که از کنار هم جدا می‌شود؛ رویهٔ طلایی با کنجد و سیاه‌دانه و مغزی سفید و پنبه‌ای.',
    specs: { weight: '۱۰۰ گرم', serveTemp: '۴۰ درجه', proof: '۶ ساعت' },
    ingredients: { top: 'کنجد و سیاه‌دانه', bottom: 'مغز شیری پنبه‌ای' },
    allergens: 'حاوی گلوتن، تخم‌مرغ، لبنیات و کنجد',
    images: {
      portrait: 'products/portrait-roll.png',
      floating: 'products/floating-roll.png',
      cart: 'products/thumb-roll.png',
      thumb: 'products/thumb-roll.png',
    },
    hasPage: true,
  },
  {
    slug: 'pumpkin-seed-knot',
    index: 14,
    stock: 10,
    name: 'نون پیچک مغز دار',
    titleLines: ['نان گره‌ای', 'تخمه‌کدو'],
    price: 70_000,
    weightGrams: 110,
    category: 'classic',
    categoryLabel: 'کالکشن نان‌های دست‌ساز • نان‌های دانه‌دار',
    description: 'گره‌ای نرم و براق با تخمه‌کدوی سبز، کنجد و سیاه‌دانه؛ ترکیبی مغزدار و خوش‌عطر برای صبحانه.',
    specs: { weight: '۱۱۰ گرم', serveTemp: '۴۰ درجه', proof: '۶ ساعت' },
    ingredients: { top: 'تخمه‌کدو، کنجد و سیاه‌دانه', bottom: 'خمیر نرم گره‌خورده' },
    allergens: 'حاوی گلوتن، تخم‌مرغ و کنجد',
    images: {
      portrait: 'products/portrait-knot.png',
      floating: 'products/floating-knot.png',
      cart: 'products/thumb-knot.png',
      thumb: 'products/thumb-knot.png',
    },
    hasPage: true,
  },
  {
    slug: 'chocolate-babka',
    forCafe: true,
    index: 15,
    stock: 10,
    name: 'نان بابکا شکلاتی',
    titleLines: ['نان بابکا', 'شکلاتی'],
    price: 50_000,
    weightGrams: 450,
    category: 'chocolate',
    categoryLabel: 'کالکشن شکلاتی • بابکای دست‌باف',
    description: 'خمیر بریوش کره‌ای که با شکلات تلخ پیچ‌وتاب خورده و بافته شده؛ رویه‌ای کاراملی با کرامبل ترد و برشی پر از رگه‌های شکلات.',
    specs: { weight: '۴۵۰ گرم', serveTemp: '۳۵ درجه', proof: '۱۲ ساعت' },
    ingredients: { top: 'کرامبل کره‌ای ترد', bottom: 'رگه‌های شکلات تلخ' },
    allergens: 'حاوی گلوتن، تخم‌مرغ، لبنیات و شکلات',
    images: {
      portrait: 'products/portrait-babka.png',
      floating: 'products/floating-babka.png',
      cart: 'products/thumb-babka.png',
      thumb: 'products/thumb-babka.png',
    },
    hasPage: true,
  },
  {
    slug: 'pizza-bite-bread',
    index: 16,
    stock: 10,
    name: 'لقمه نان پیتزایی',
    titleLines: ['لقمه نان', 'پیتزایی'],
    price: 70_000,
    weightGrams: 90,
    category: 'classic',
    categoryLabel: 'کالکشن نان‌های دست‌ساز • لقمه‌ای و کم‌کالری',
    description: 'نانی نرم و لقمه‌ای با مغز مواد پیتزا؛ رویهٔ طلایی با کنجد و سیاه‌دانه. خوشمزه، سبک و کم‌کالری.',
    specs: { weight: '۹۰ گرم', serveTemp: '۴۵ درجه', proof: '۴ ساعت' },
    ingredients: { top: 'کنجد و سیاه‌دانه', bottom: 'مغز مواد پیتزا' },
    allergens: 'حاوی گلوتن، تخم‌مرغ، لبنیات و کنجد',
    images: {
      portrait: 'products/portrait-pizza-bite.png',
      floating: 'products/floating-pizza-bite.png',
      cart: 'products/thumb-pizza-bite.png',
      thumb: 'products/thumb-pizza-bite.png',
    },
    hasPage: true,
  },
  {
    slug: 'focaccia',
    forCafe: true,
    index: 17,
    stock: 10,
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
      { id: 'whole', label: 'دایرهٔ کامل', detail: '۳۰ سانتی • برای جمع', price: 250_000, weightGrams: 750, noDeal: true },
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
  {
    slug: 'san-sebastian-cheesecake',
    index: 18,
    stock: 10,
    name: 'چیزکیک سن‌سباستین',
    titleLines: ['چیزکیک', 'سن‌سباستین'],
    price: 70_000,
    weightGrams: 150,
    category: 'classic',
    forCafe: true,
    categoryLabel: 'کالکشن کافه • باسکی',
    description:
      'چیزکیک باسکی با رویهٔ کاراملیِ عمداً سوخته و مغزی خامه‌ای و لطیف؛ بدون کف بیسکویتی، پخته در حرارت بالا تا لبه‌ها تیره و وسطش نرم و لرزان بماند.',
    specs: { weight: 'کیک کامل گرد', serveTemp: 'دمای اتاق', proof: 'بدون تخمیر' },
    ingredients: { top: 'رویهٔ کاراملی سوخته', bottom: 'مغز خامه‌ای و لرزان' },
    allergens: 'حاوی لبنیات، تخم‌مرغ و گلوتن',
    badge: 'محبوب کافه‌ها',
    images: {
      portrait: 'products/portrait-san-sebastian.png',
      floating: 'products/floating-san-sebastian.png',
      cart: 'products/thumb-san-sebastian.png',
      thumb: 'products/thumb-san-sebastian.png',
    },
    variants: [
      { id: 'whole', label: 'گردی کامل', detail: 'برای کافه و جمع', price: 1_200_000, weightGrams: 1600, noDeal: true },
      { id: 'slice', label: 'یک اسلایس', detail: 'برشی خامه‌ای • کنار قهوه', price: 70_000, weightGrams: 150, thumb: 'products/thumb-san-sebastian-slice.png' },
    ],
    defaultVariant: 'slice',
    story: {
      kicker: 'داستان سن‌سباستین',
      title: 'کیکی که قرار بود بسوزد',
      paragraphs: [
        'سن‌سباستین شهری ساحلی در سرزمین باسک اسپانیاست؛ شهری که کوچه‌های قدیمی‌اش پر از بارهای کوچک و بشقاب‌های رنگارنگ پینچوس است. اوایل دههٔ ۱۹۹۰، سانتیاگو ریورا در بار کوچکش «لا وینیا» دنبال چیزکیکی بود که شبیه هیچ چیزکیک دیگری نباشد.',
        'به‌جای حرارت ملایم و حمام آب، کیک را در فری بسیار داغ گذاشت و اجازه داد رویه‌اش تا مرز سوختن برود. نتیجه همان شد که امروز دنیا می‌شناسد: رویه‌ای تیره و کاراملی با تلخی دلنشین، لبه‌هایی ناصاف که از کاغذ روغنی بیرون زده‌اند، و مغزی که هنوز خامه‌ای و لرزان است.',
        'کیکی که در نگاه اول «ناقص» به نظر می‌رسید، کم‌کم از پیشخوان یک بار کوچک به منوی کافه‌های سراسر دنیا رسید. چیزکیک چوکوبار هم به همان روش پخته می‌شود: بدون کف بیسکویتی، با پنیر خامه‌ای، تخم‌مرغ و خامه، در حرارت بالا.',
        'یک برش را کنار قهوه‌تان بگذارید، یا کیک کامل را برای کافه یا مهمانی‌تان سفارش دهید.',
      ],
      signature: 'از باسک تا تهران • از سن‌سباستین تا چوکوبار',
    },
    hasPage: true,
  },
  {
    slug: 'protein-toast',
    index: 19,
    stock: 10,
    name: 'نان تست پروتئینی',
    titleLines: ['نان تست', 'پروتئینی'],
    price: 400_000,
    weightGrams: 650,
    category: 'classic',
    categoryLabel: 'کالکشن نان‌های دست‌ساز • سالم و پروتئینی',
    description:
      'نان تست پروتئینی با امگا۳ و انواع ویتامین؛ رویه‌ای طلایی پر از تخمهٔ کدو، آفتابگردان و دانهٔ کتان، و مغزی نرم و سیرکننده. برای صبحانه‌ای سالم، تست‌شده یا ساده.',
    specs: { weight: 'یک قالب کامل', serveTemp: 'تست‌شده یا دمای اتاق', proof: '۴ ساعت' },
    ingredients: { top: 'تخمهٔ کدو، آفتابگردان و کتان', bottom: 'مغز نرم و پروتئینی' },
    allergens: 'حاوی گلوتن و دانه‌ها',
    badge: 'نان سالم با عشق',
    images: {
      portrait: 'products/portrait-protein-toast.png',
      floating: 'products/floating-protein-toast.png',
      cart: 'products/thumb-protein-toast.png',
      thumb: 'products/thumb-protein-toast.png',
    },
    hasPage: true,
  },
  {
    slug: 'soft-shirmal',
    index: 20,
    stock: 10,
    name: 'نان شیرمال نرم',
    titleLines: ['نان شیرمال', 'نرم'],
    price: 50_000,
    weightGrams: 50,
    category: 'classic',
    forCafe: true,
    categoryLabel: 'کالکشن نان‌های دست‌ساز • شیرمال',
    description:
      'شیرمال نرم و پفکی با رویهٔ براق و طلایی، کنجد و سیاه‌دانه؛ شیرینی ملایم و عطر شیر و کره. کنار چای عصرانه یا قهوهٔ صبح.',
    specs: { weight: '۵۰ یا ۷۰ گرم', serveTemp: 'دمای اتاق یا کمی گرم', proof: '۳ ساعت' },
    ingredients: { top: 'کنجد و سیاه‌دانه', bottom: 'خمیر نرم شیری' },
    allergens: 'حاوی گلوتن، شیر، تخم‌مرغ و کنجد',
    badge: 'نرم مثل ابر',
    images: {
      portrait: 'products/portrait-shirmal.png',
      floating: 'products/floating-shirmal.png',
      cart: 'products/thumb-shirmal.png',
      thumb: 'products/thumb-shirmal.png',
    },
    variants: [
      { id: 'g50', label: '۵۰ گرمی', detail: 'کوچولو • تک‌لقمه', price: 50_000, weightGrams: 50, thumb: 'products/thumb-shirmal-50.png' },
      { id: 'g70', label: '۷۰ گرمی', detail: 'بزرگ‌تر • سیرکننده', price: 70_000, weightGrams: 70, thumb: 'products/thumb-shirmal-70.png' },
    ],
    defaultVariant: 'g50',
    hasPage: true,
  },
];

/** A cart slug can point at one size of a product: «focaccia~slice». */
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
    noDeal: v.noDeal,
  };
};

/** Quick «add» buttons on cards add the default size of a product that has sizes. */
export const cartSlug = (slug: string) => {
  const p = products.find((x) => x.slug === slug);
  if (!p?.variants?.length) return slug;
  return `${slug}~${p.defaultVariant ?? p.variants[0].id}`;
};

