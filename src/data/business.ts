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
};

export type Business = typeof BUSINESS;

/** Fields that are still empty and must be filled before launch (shown in the console while developing). */
export const missingBusinessFields = () =>
  (['legalName', 'address', 'postalCode', 'phone', 'email', 'siteUrl'] as const).filter((k) => !BUSINESS[k]);

if (import.meta.env.DEV && missingBusinessFields().length) {
  console.warn('[chocobar] fill these in src/data/business.ts before launch:', missingBusinessFields().join(', '));
}
