import { catalogProblem, useCatalogVersion } from '../../services/catalog';

/**
 * Says so when the products on screen are the built-in ones (the server did not answer, or has
 * no products), because then no order can be placed.
 *   while developing → a technical hint for the developer
 *   on the live site → a short, friendly line for the customer
 */
export function ServerNotice() {
  useCatalogVersion();
  if (!catalogProblem) return null;
  const text = import.meta.env.DEV
    ? catalogProblem === 'empty'
      ? '[فقط برای برنامه‌نویس] بک‌اند وصله ولی جدول محصولات خالیه؛ محصولات نمونه نشون داده می‌شن و سفارش ثبت نمی‌شه.'
      : '[فقط برای برنامه‌نویس] بک‌اند جواب نداد؛ API_PROXY_TARGET رو توی .env.local چک کن (پیش‌فرض: Django روی پورت ۸۰۰۰).'
    : 'ویترین آنلاین چند دقیقه‌ای در حال به‌روزرسانیه و فعلاً ثبت سفارش ممکن نیست؛ کمی بعد دوباره سر بزن 🍩';
  return (
    <p
      role="status"
      style={{ padding: '10px 16px', textAlign: 'center', fontSize: 13, lineHeight: 1.8, background: 'var(--color-accent)', color: 'var(--color-on-accent)' }}
    >
      {text}
    </p>
  );
}
