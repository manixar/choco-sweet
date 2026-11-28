# -*- coding: utf-8 -*-
"""Adds «چیزکیک سن‌سباستین» (whole / slice, café). Run from the project root:  python sansebastian.py .
Needs focaccia.py to have run first (the whole/slice system). Safe to run twice."""
import io, os, sys

ROOT = sys.argv[1] if len(sys.argv) > 1 else '.'
path = os.path.join(ROOT, 'src/data/products.ts')
s = io.open(path, encoding='utf-8').read().replace('\r\n', '\n')

if 'export interface ProductVariant' not in s:
    sys.exit('!!  اول focaccia.py باید اجرا شده باشه (سیستم گردی/اسلایس هنوز توی پروژه نیست).')

if 'forCafe?: boolean' not in s:
    s = s.replace('  hasPage: boolean;\n', '  hasPage: boolean;\n  /** Shown under the «سفارش کافه» filter. */\n  forCafe?: boolean;\n', 1)
    print('OK  forCafe field')

PRODUCT = """  {
    slug: 'san-sebastian-cheesecake',
    index: 18,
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
      { id: 'whole', label: 'گردی کامل', detail: 'برای کافه و جمع', price: 1_200_000, weightGrams: 1600 },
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
];

/** A cart slug"""

if "slug: 'san-sebastian-cheesecake'" in s:
    print('OK  product (already)')
elif '];\n\n/** A cart slug' in s:
    s = s.replace('];\n\n/** A cart slug', PRODUCT, 1)
    print('OK  san-sebastian-cheesecake added')
else:
    sys.exit('!!  end of the products list not found')

io.open(path, 'w', encoding='utf-8', newline='\n').write(s)

missing = [f for f in ['portrait-san-sebastian.png', 'floating-san-sebastian.png', 'thumb-san-sebastian.png', 'thumb-san-sebastian-slice.png']
           if not os.path.exists(os.path.join(ROOT, 'public/assets/products', f))]
print('!!  missing images: ' + ', '.join(missing) if missing else 'all good ✓')
