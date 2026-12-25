/* The words of the info pages; the admin panel can change them (services/content.ts).
   Business details come from data/business.ts.
   ⚠️ The shop owner should read these once before launch; they describe how
   the shop works, so they must match how it really works. */

import { BUSINESS } from '../../data/business';
import { fill } from '../../data/site';
import { RATES } from '../../lib/delivery';
import { mainDeal } from '../../lib/deal';
import { faNumber, toman } from '../../lib/format';

export interface InfoBlock {
  title: string;
  paragraphs?: string[];
  list?: string[];
}

export interface InfoPageContent {
  id: InfoId;
  path: string;
  /** label in the footer and the side menu */
  label: string;
  icon: string;
  title: string;
  lede: string;
  blocks: InfoBlock[];
}

export type InfoId = 'about' | 'contact' | 'shipping' | 'returns' | 'privacy' | 'terms';

/** What the {…} in the texts below stand for. null = that line is not shown. */
function values(): Record<string, string | null> {
  const reach = [BUSINESS.phone && `تلفن ${BUSINESS.phone}`, BUSINESS.email && `ایمیل ${BUSINESS.email}`]
    .filter(Boolean)
    .join(' یا ');
  const deal = mainDeal();
  return {
    محدوده: BUSINESS.deliveryArea,
    کارگاه: BUSINESS.address ? `در ${BUSINESS.address}` : 'در کارگاه چوکوبار',
    تماس: reach ? `از راه ${reach}` : 'از صفحهٔ «تماس با ما»',
    'سقف ارسال': RATES.big_discount ? toman(RATES.half_above) : null,
    'تخفیف ارسال': RATES.big_discount ? `${faNumber(RATES.big_discount)}٪` : null,
    'عنوان تخفیف': deal ? deal.title : null,
    'چند تا': deal ? faNumber(deal.buy) : null,
    'پول چند تا': deal ? faNumber(deal.pay) : null,
  };
}

export const INFO_PAGES: InfoPageContent[] = [
  {
    id: 'about',
    path: '/about',
    label: 'دربارهٔ ما',
    icon: '🥐',
    title: 'دربارهٔ چوکوبار',
    lede: 'یک کارگاه کوچک شیرینی‌پزی که هر روز صبح، خمیرها را با دست ورز می‌دهد.',
    blocks: [
      {
        title: 'ما کی هستیم',
        paragraphs: [
          'چوکوبار از عشق به کروسانِ واقعی شروع شد: کرهٔ خالص، خمیرِ هزارلای دست‌ساز و صبرِ تخمیرِ آرام. حالا کنار کروسان، دانمارکی، بابکا، نان‌های دست‌ساز و دسرهای کافه‌ای هم می‌پزیم.',
          'هر چیزی که می‌فروشیم همان روز پخته می‌شود و در جعبهٔ محافظ تازگی به دستتان می‌رسد.',
        ],
      },
      {
        title: 'چیزهایی که برایمان مهم است',
        list: [
          'مواد اولیهٔ مرغوب و تازه؛ بدون میان‌بُر.',
          'پخت روزانه و به اندازه، تا چیزی کهنه به دست شما نرسد.',
          'بسته‌بندی‌ای که شیرینی را سالم و خوش‌فرم نگه دارد.',
          'قیمت شفاف: هر چه در سایت می‌بینید، همان را پرداخت می‌کنید.',
        ],
      },
    ],
  },
  {
    id: 'contact',
    path: '/contact',
    label: 'تماس با ما',
    icon: '📞',
    title: 'تماس با ما',
    lede: 'سؤال، سفارش ویژه یا پیشنهادی دارید؟ خوشحال می‌شویم بشنویم.',
    blocks: [],
  },
  {
    id: 'shipping',
    path: '/shipping-policy',
    label: 'شرایط ارسال',
    icon: '🚚',
    title: 'شرایط و هزینهٔ ارسال',
    lede: 'شیرینی تازه عجله دارد؛ برای همین ارسال را با زمان‌بندی دقیق انجام می‌دهیم.',
    blocks: [
      {
        title: 'محدوده و هزینه',
        list: [
          'ارسال با پیک فقط در محدودهٔ {محدوده} انجام می‌شود.',
          `هزینهٔ پیک از روی مسیر خیابان‌ها، ساعت شلوغ یا خلوت، بارون و برف، و اندازهٔ بسته حساب می‌شود و پیش از پرداخت نشان داده می‌شود.`,
          `سفارش‌های بالای {سقف ارسال} را با {تخفیف ارسال} تخفیف ویژهٔ هزینهٔ پیک ارسال می‌کنیم.`,
          'تحویل حضوری {کارگاه} رایگان است.',
        ],
      },
      {
        title: 'زمان تحویل',
        list: [
          'هنگام ثبت سفارش یکی از بازه‌های دوساعتهٔ تحویل را انتخاب می‌کنید.',
          'برای تحویلِ همان روز، سفارش باید دست‌کم ۳ ساعت پیش از شروع بازه ثبت شود؛ چون شیرینی شما تازه پخته می‌شود.',
          'وضعیت سفارش را از صفحهٔ «پیگیری سفارش» ببینید؛ مراحل مهم با پیامک هم اطلاع داده می‌شود.',
        ],
      },
      {
        title: 'بسته‌بندی',
        paragraphs: [
          'سفارش‌ها در جعبهٔ محافظ مخصوص شیرینی ارسال می‌شوند تا شکل و تازگی‌شان در راه حفظ شود. لطفاً جعبه را صاف نگه دارید و دور از گرمای مستقیم بگذارید.',
        ],
      },
    ],
  },
  {
    id: 'returns',
    path: '/returns',
    label: 'شرایط مرجوعی',
    icon: '🔄',
    title: 'شرایط بازگشت کالا و بازپرداخت',
    lede: 'شیرینی تازه کالای فاسدشدنی است؛ با این حال اگر مشکلی پیش بیاید، کنارتان هستیم.',
    blocks: [
      {
        title: 'اگر سفارش آسیب‌دیده یا اشتباه رسید',
        list: [
          'در همان روز تحویل (حداکثر ۲۴ ساعت) با ما تماس بگیرید و اگر می‌شود، عکسی از جعبه و محصول بفرستید.',
          'پس از بررسی، به انتخاب شما همان محصول دوباره ارسال می‌شود یا مبلغ آن بازگردانده می‌شود.',
          'هزینهٔ ارسالِ دوباره در این موارد با چوکوبار است.',
        ],
      },
      {
        title: 'لغو سفارش',
        list: [
          'تا پیش از شروع پخت، می‌توانید سفارش را لغو کنید و کل مبلغ بازگردانده می‌شود.',
          'پس از شروع پخت، چون محصول برای شما آماده شده، لغو فقط با هماهنگی پشتیبانی ممکن است.',
        ],
      },
      {
        title: 'بازپرداخت',
        paragraphs: [
          'مبلغ بازپرداخت به همان کارتی که با آن پرداخت کرده‌اید واریز می‌شود.',
          `حقوق خریدار بر پایهٔ قانون تجارت الکترونیکی و قوانین حمایت از مصرف‌کننده محفوظ است. {تماس} با ما در تماس باشید.`,
        ],
      },
    ],
  },
  {
    id: 'privacy',
    path: '/privacy',
    label: 'حریم خصوصی',
    icon: '🔒',
    title: 'حریم خصوصی',
    lede: 'اطلاعاتی که به ما می‌سپارید فقط برای رساندن سفارشتان است.',
    blocks: [
      {
        title: 'چه اطلاعاتی می‌گیریم',
        list: [
          'شمارهٔ موبایل، برای ورود با کد یک‌بارمصرف و خبر دادن وضعیت سفارش.',
          'نام، نام خانوادگی و تاریخ تولد (هر سه دلخواه)، برای حساب کاربری، ثبت سفارش و تخفیف تولد.',
          'نشانی و موقعیت روی نقشه، فقط برای رساندن سفارش.',
          'فهرست سفارش‌ها، برای پیگیری و پشتیبانی.',
        ],
      },
      {
        title: 'چطور از آن نگه‌داری می‌کنیم',
        list: [
          'اطلاعات شما به هیچ شخص یا شرکت دیگری فروخته یا واگذار نمی‌شود.',
          'نشانی و شمارهٔ شما فقط در اختیار پیکِ همان سفارش قرار می‌گیرد.',
          'پرداخت در درگاه بانکی انجام می‌شود و اطلاعات کارت شما هرگز به ما نمی‌رسد.',
          'سایت سبد خرید و ورودِ شما را روی همین مرورگر ذخیره می‌کند تا دفعهٔ بعد از نو شروع نکنید.',
        ],
      },
      {
        title: 'حذف اطلاعات',
        paragraphs: ['اگر می‌خواهید حساب و اطلاعات شما پاک شود، {تماس} با ما درخواست دهید.'],
      },
    ],
  },
  {
    id: 'terms',
    path: '/terms',
    label: 'قوانین و مقررات',
    icon: '📜',
    title: 'قوانین و مقررات خرید',
    lede: 'چند نکتهٔ کوتاه که خرید از چوکوبار را شفاف و بی‌دردسر می‌کند.',
    blocks: [
      {
        title: 'سفارش و قیمت',
        list: [
          'قیمت‌ها به تومان و شامل همهٔ هزینه‌ها جز هزینهٔ پیک است؛ هزینهٔ پیک پیش از پرداخت نشان داده می‌شود.',
          `پیشنهاد «{عنوان تخفیف}»: از هر {چند تا} عدد از یک شیرینی تک‌نفره، پول {پول چند تا} عدد را می‌پردازید. گردی‌های کامل (مثل کیک و فوکاچیای کامل) شامل آن نیستند.`,
          'موجودی هر روز محدود است؛ سفارش وقتی قطعی می‌شود که پرداخت آن کامل شود.',
        ],
      },
      {
        title: 'حساب کاربری',
        list: [
          'ورود با شمارهٔ موبایل و کد یک‌بارمصرف انجام می‌شود؛ کد را در اختیار کسی نگذارید.',
          'مسئولیت درستیِ نشانی و شمارهٔ گیرنده با ثبت‌کنندهٔ سفارش است.',
        ],
      },
      {
        title: 'ارسال، مرجوعی و حریم خصوصی',
        paragraphs: [
          'جزئیات ارسال، بازگشت کالا و نگه‌داری اطلاعات در صفحه‌های «شرایط ارسال»، «شرایط مرجوعی» و «حریم خصوصی» آمده و بخشی از همین قوانین است.',
        ],
      },
    ],
  },
];

/** One page with its {…} filled in. */
export function infoById(id: InfoId): InfoPageContent {
  const page = INFO_PAGES.find((p) => p.id === id)!;
  const v = values();
  const known = Object.fromEntries(Object.entries(v).filter(([, x]) => x !== null)) as Record<string, string>;
  const lines = (list?: string[]) =>
    list?.filter((t) => !Object.keys(v).some((k) => v[k] === null && t.includes(`{${k}}`))).map((t) => fill(t, known));
  return { ...page, blocks: page.blocks.map((b) => ({ title: b.title, paragraphs: lines(b.paragraphs), list: lines(b.list) })) };
}
