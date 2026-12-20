/* After `vite build`: write dist/sitemap.xml and the full sitemap address into dist/robots.txt.
   Needs SITE_URL (e.g. https://chocobar.ir); without it the files are left as they are. */
import { readFileSync, writeFileSync } from 'node:fs';

const site = (process.env.SITE_URL || '').replace(/\/+$/, '');
if (!site) {
  console.warn('[sitemap] SITE_URL is not set — skipped (set it when building for the real site).');
  process.exit(0);
}

// product pages: slugs of products that have a page, read from the catalogue source
const source = readFileSync(new URL('../src/data/products.ts', import.meta.url), 'utf8');
const blocks = source.split(/\n  \{\n/).slice(1);
const slugs = blocks
  .filter((b) => /hasPage:\s*true/.test(b))
  .map((b) => b.match(/slug:\s*'([^']+)'/)?.[1])
  .filter(Boolean);

const pages = ['/', '/collection', '/about', '/contact', '/shipping-policy', '/returns', '/privacy', '/terms'];
const today = new Date().toISOString().slice(0, 10);
const url = (path, priority) =>
  `  <url><loc>${site}${path}</loc><lastmod>${today}</lastmod><priority>${priority}</priority></url>`;

const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...pages.map((p) => url(p, p === '/' ? '1.0' : p === '/collection' ? '0.9' : '0.5')),
  ...slugs.map((s) => url(`/product/${s}`, '0.8')),
  '</urlset>',
  '',
].join('\n');

writeFileSync(new URL('../dist/sitemap.xml', import.meta.url), xml);
const robotsPath = new URL('../dist/robots.txt', import.meta.url);
writeFileSync(robotsPath, readFileSync(robotsPath, 'utf8').replace(/^Sitemap:.*$/m, `Sitemap: ${site}/sitemap.xml`));
console.log(`[sitemap] ${pages.length + slugs.length} addresses → dist/sitemap.xml`);
