import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { getProduct } from '../../data/products';
import { BUSINESS } from '../../data/business';
import { TEXTS } from '../../data/site';
import { asset } from '../../lib/format';
import { INFO_PAGES } from '../../pages/Info/content';

const BRAND = 'چوکوبار';

const TITLES: Record<string, string> = {
  '/': TEXTS.seo_title,
  '/collection': `${TEXTS.meta_collection} | ${BRAND}`,
  '/cart': `${TEXTS.meta_cart} | ${BRAND}`,
  '/checkout/shipping': `${TEXTS.meta_shipping} | ${BRAND}`,
  '/checkout/review': `${TEXTS.meta_review} | ${BRAND}`,
  '/order/confirmed': `${TEXTS.meta_done} | ${BRAND}`,
  '/account': `${TEXTS.meta_account} | ${BRAND}`,
  '/order/tracking': `${TEXTS.meta_tracking} | ${BRAND}`,
  ...Object.fromEntries(INFO_PAGES.map((p) => [p.path, `${p.title} | ${BRAND}`])),
};

/** <meta>/<link> in <head>, created once and then updated */
function headTag(selector: string, make: () => HTMLMetaElement | HTMLLinkElement) {
  let tag = document.head.querySelector<HTMLMetaElement | HTMLLinkElement>(selector);
  if (!tag) {
    tag = make();
    document.head.appendChild(tag);
  }
  return tag;
}

/** Per-page browser title and description (also what search engines and link previews read). */
export function PageMeta() {
  const { pathname } = useLocation();

  useEffect(() => {
    const product = pathname.startsWith('/product/') ? getProduct(pathname.split('/')[2]) : undefined;
    document.title = product ? `${product.name} | ${BRAND}` : TITLES[pathname.startsWith('/t/') ? '/order/tracking' : pathname] ?? BRAND;

    const description =
      product?.description ||
      TEXTS.seo_description;
    let tag = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!tag) {
      tag = document.createElement('meta');
      tag.name = 'description';
      document.head.appendChild(tag);
    }
    tag.content = description;

    // link previews (Telegram, WhatsApp…) and the one true address of each page
    const og = (property: string, content: string) =>
      ((headTag(`meta[property="${property}"]`, () => {
        const m = document.createElement('meta');
        m.setAttribute('property', property);
        return m;
      }) as HTMLMetaElement).content = content);
    og('og:title', document.title);
    og('og:description', description);
    const image = product ? new URL(asset(product.images.portrait), location.origin).href : '';
    if (product) og('og:image', image);

    // search engines: who we are, and the product with its price (rials = toman × 10)
    const data = product
      ? {
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: product.name,
          description: product.description,
          image,
          brand: { '@type': 'Brand', name: BRAND },
          offers: {
            '@type': 'Offer',
            priceCurrency: 'IRR',
            price: product.price * 10,
            availability: product.stock === 0 ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
          },
        }
      : {
          '@context': 'https://schema.org',
          '@type': 'Bakery',
          name: BRAND,
          ...(BUSINESS.siteUrl && { url: BUSINESS.siteUrl }),
          ...(BUSINESS.phone && { telephone: BUSINESS.phone }),
          ...(BUSINESS.address && {
            address: { '@type': 'PostalAddress', streetAddress: BUSINESS.address, postalCode: BUSINESS.postalCode, addressCountry: 'IR' },
          }),
        };
    const ld = headTag('script[type="application/ld+json"]', () => {
      const sc = document.createElement('script');
      sc.type = 'application/ld+json';
      return sc as unknown as HTMLMetaElement;
    }) as unknown as HTMLScriptElement;
    ld.textContent = JSON.stringify(data);
    if (BUSINESS.siteUrl) {
      const url = BUSINESS.siteUrl.replace(/\/$/, '') + pathname;
      og('og:url', url);
      (headTag('link[rel="canonical"]', () => {
        const l = document.createElement('link');
        l.rel = 'canonical';
        return l;
      }) as HTMLLinkElement).href = url;
    }
  }, [pathname]);

  return null;
}
