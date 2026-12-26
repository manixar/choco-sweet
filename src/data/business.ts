/* ─────────────────────────────────────────────
   Everything the site says about the business itself, in ONE place.
   The «about / contact / shipping / returns / privacy / terms» pages,
   the footer and the search-engine data all read from here.

   ⚠️ Before going live, fill every field marked «پر کن».
   They must match EXACTLY what is registered for Enamad (اینماد):
   the same address, postal code and landline, or the application is refused.
   Empty fields are simply not shown on the site.
   ───────────────────────────────────────────── */

export const BUSINESS = {
  /** brand shown everywhere */
  brand: 'چوکوبار',
  /** legal name of the owner or company, as on Enamad — پر کن */
  legalName: '',
  /** public address of the bakery / workshop — پر کن */
  address: '',
  /** 10-digit postal code — پر کن */
  postalCode: '',
  /** landline with area code, e.g. 021-12345678 — پر کن */
  phone: '',
  /** mobile for WhatsApp/Bale/Telegram support (optional) — پر کن */
  supportMobile: '',
  /** support email — پر کن */
  email: '',
  /** Instagram handle without @ (optional) */
  instagram: '',
  /** opening hours for orders and pickup */
  hours: 'همه‌روزه ۸ صبح تا ۸ شب',
  /** the site's address, e.g. https://chocobar.ir — پر کن (also set SITE_URL when building) */
  siteUrl: '',
  /** where couriers deliver */
  deliveryArea: 'شهر تهران',
  /**
   * Enamad badge: paste the HTML snippet Enamad gives you (the <a><img></a> code).
   * It appears in the footer. Leave empty until you have it.
   */
  enamadHtml: '',

  /**
   * Licences shown in the footer. Leave a number empty → a «به‌زودی» placeholder is shown instead.
   * Fill them only with what is really issued.
   */

  licenses: {
     business:{title: 'مجوز کسب و کار' , number: '' , issuer :''},
     health:{title:'',number:'مجوز بهداشت', issuer:''},
  },

  /* ───────── Payment ───────── */
  /**
   * Card-to-card (کارت‌به‌کارت): the card the customer pays to. Leave `number` empty to hide this option.
   * The name must be the card owner's name exactly as the bank shows it, so the customer can check it.
   */
  card: {
    /** 16 digits, e.g. 6037991234567890 — پر کن */
    number: '6274121207294703',
    /** card owner, e.g. «مانیا …» — پر کن */
    holder: 'مبینا علیان',
    /** bank name, e.g. «ملی» — پر کن */
    bank: 'اقتصاد نوین',
  },
  /** customers may pay when the box arrives (or at the shop for pickup) */
  payOnDelivery: true,
  /** true once an online gateway (Zarinpal, SnappPay, …) works on the server */
  onlineGateway: false,
};

export type Business = typeof BUSINESS;

/** Fields that are still empty and must be filled before launch (shown in the console while developing). */
export const missingBusinessFields = () =>
  (['legalName', 'address', 'postalCode', 'phone', 'email', 'siteUrl'] as const).filter((k) => !BUSINESS[k]);

if (import.meta.env.DEV && missingBusinessFields().length) {
  console.warn('[chocobar] fill these in src/data/business.ts before launch:', missingBusinessFields().join(', '));
}
