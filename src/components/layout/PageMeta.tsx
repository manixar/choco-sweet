import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { getProduct } from '../../data/products';

const BRAND = 'چوکوبار';

const TITLES: Record<string, string> = {
  '/': `${BRAND} | شیرینی و نان دست‌ساز، تازه از فر`,
  '/collection': `همهٔ شیرینی‌ها | ${BRAND}`,
  '/cart': `جعبهٔ شما | ${BRAND}`,
  '/checkout/shipping': `اطلاعات ارسال | ${BRAND}`,
  '/checkout/review': `بازبینی و پرداخت | ${BRAND}`,
  '/order/confirmed': `سفارش ثبت شد | ${BRAND}`,
  '/order/tracking': `پیگیری سفارش | ${BRAND}`,
};

/** Per-page browser title and description (also what search engines and link previews read). */
export function PageMeta() {
  const { pathname } = useLocation();

  useEffect(() => {
    const product = pathname.startsWith('/product/') ? getProduct(pathname.split('/')[2]) : undefined;
    document.title = product ? `${product.name} | ${BRAND}` : TITLES[pathname] ?? BRAND;

    const description =
      product?.description ||
      'چوکوبار؛ کروسان، دانمارکی، بابکا و نان‌های دست‌ساز که هر روز تازه پخته می‌شوند و در جعبهٔ محافظ به خانهٔ شما می‌رسند.';
    let tag = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!tag) {
      tag = document.createElement('meta');
      tag.name = 'description';
      document.head.appendChild(tag);
    }
    tag.content = description;
  }, [pathname]);

  return null;
}
