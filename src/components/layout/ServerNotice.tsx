import { catalogProblem, useCatalogVersion } from '../../services/catalog';

/**
 * Development only: says so when the products on screen are the built-in ones,
 * because without the server's products no order can be placed.
 */
export function ServerNotice() {
  useCatalogVersion();
  if (!import.meta.env.DEV || !catalogProblem) return null;
  return (
    <p
      role="status"
      style={{ padding: '10px 16px', textAlign: 'center', fontSize: 13, background: 'var(--color-accent)', color: 'var(--color-on-accent)' }}
    >
      {catalogProblem === 'empty'
        ? 'بک‌اند وصل است، ولی جدول محصولات خالی است؛ محصولات نمونهٔ سایت نمایش داده می‌شوند و سفارش ثبت نمی‌شود.'
        : 'به بک‌اند وصل نشد؛ محصولات نمونهٔ سایت نمایش داده می‌شوند. مطمئن شو Django روی پورت ۸۰۰۰ روشن است و صفحه را تازه کن.'}
    </p>
  );
}
