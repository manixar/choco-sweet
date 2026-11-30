# -*- coding: utf-8 -*-
"""Product cards show the «۴ تا» offer, and tapping it puts 4 in the box.
Run from the project root:  python card_deal.py .   (safe to run twice)"""
import io, os, sys

ROOT = sys.argv[1] if len(sys.argv) > 1 else '.'
ok, problems = [], []


def patch(rel, steps):
    path = os.path.join(ROOT, rel)
    src = io.open(path, encoding='utf-8').read().replace('\r\n', '\n')
    orig = src
    for name, done, anchor, new in steps:
        if done in src:
            ok.append(f'{rel}: {name} (already)')
        elif anchor not in src:
            problems.append(f'{rel}: anchor not found for "{name}"')
        else:
            src = src.replace(anchor, new, 1)
            ok.append(f'{rel}: {name}')
    if src != orig:
        io.open(path, 'w', encoding='utf-8', newline='\n').write(src)


patch('src/pages/Collection/Collection.tsx', [
    ('import DEAL', "from '../../lib/deal'", "import { useCart } from '../../state/cart';",
     "import { useCart } from '../../state/cart';\nimport { DEAL } from '../../lib/deal';"),
    ('deal line on card', 's.deal}',
     """        <div className={s.purchase}>
          <span className={s.price}>{product.variants ? 'از ' : ''}{toman(product.price)}</span>""",
     """        {!product.noDeal && (
          <button
            type="button"
            className={s.deal}
            onClick={() => {
              for (let i = 0; i < DEAL.buy; i++) add(product.slug);
            }}
            aria-label={`${faNumber(DEAL.buy)} عدد ${product.name} به قیمت ${faNumber(DEAL.pay)} عدد، افزودن به جعبه`}
          >
            <span className={s.dealGift} aria-hidden>🎁</span>
            <span className={s.dealText}>
              {faNumber(DEAL.buy)} {product.variants ? 'اسلایس' : 'عدد'} فقط <b>{toman(product.price * DEAL.pay)}</b>
            </span>
            <s className={s.dealWas}>{toman(product.price * DEAL.buy)}</s>
            <span className={s.dealAdd}>+{faNumber(DEAL.buy)}</span>
          </button>
        )}
        <div className={s.purchase}>
          <span className={s.price}>{product.variants ? 'از ' : ''}{toman(product.price)}</span>"""),
])

# faNumber import (Collection already imports from format; add if missing)
p = os.path.join(ROOT, 'src/pages/Collection/Collection.tsx')
s = io.open(p, encoding='utf-8').read()
if 'faNumber' in s.split('export')[0]:
    pass
else:
    import re
    m = re.search(r"import \{([^}]*)\} from '../../lib/format';", s)
    if m and 'faNumber' not in m.group(1):
        s = s.replace(m.group(0), "import {" + m.group(1).rstrip() + ", faNumber } from '../../lib/format';", 1)
        io.open(p, 'w', encoding='utf-8', newline='\n').write(s)
        ok.append('Collection.tsx: import faNumber')
    elif not m:
        problems.append('Collection.tsx: could not add faNumber import')

CSS = """
/* «۴ تا» offer on the card */
.deal {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  margin: 2px 0 10px;
  padding: 7px 10px;
  border: 1.5px dashed var(--color-accent);
  border-radius: 14px;
  background: var(--color-accent-tint, #fbe9ea);
  color: var(--color-accent);
  font: inherit;
  font-size: 12px;
  text-align: right;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s, background 0.2s;
}
.deal:hover {
  transform: translateY(-1px);
  box-shadow: 0 8px 16px -12px rgba(163, 36, 59, 0.9);
}
.deal:active {
  transform: scale(0.98);
}
.dealGift {
  font-size: 16px;
  animation: dealWiggle 2.8s ease-in-out infinite;
}
.dealText {
  flex: 1;
  line-height: 1.6;
}
.dealText b {
  font-weight: 800;
}
.dealWas {
  font-size: 11px;
  color: var(--color-muted);
  white-space: nowrap;
}
.dealAdd {
  flex: none;
  min-width: 30px;
  height: 24px;
  padding: 0 7px;
  border-radius: 999px;
  display: grid;
  place-items: center;
  background: var(--color-accent);
  color: var(--color-on-accent);
  font-size: 11.5px;
  font-weight: 800;
}
@keyframes dealWiggle {
  0%, 80%, 100% { transform: rotate(0); }
  85% { transform: rotate(-14deg); }
  90% { transform: rotate(12deg); }
  95% { transform: rotate(-6deg); }
}
@media (prefers-reduced-motion: reduce) {
  .dealGift { animation: none; }
}
@media (max-width: 520px) {
  .dealWas { display: none; }
}
"""
cp = os.path.join(ROOT, 'src/pages/Collection/Collection.module.css')
c = io.open(cp, encoding='utf-8').read()
if '.dealAdd' in c:
    ok.append('Collection.module.css: styles (already)')
else:
    io.open(cp, 'a', encoding='utf-8', newline='\n').write(CSS)
    ok.append('Collection.module.css: styles')

print('\n'.join('OK  ' + x for x in ok))
print('\n'.join('!!  ' + x for x in problems) or 'all good ✓')
