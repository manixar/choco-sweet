# -*- coding: utf-8 -*-
"""Product cards: two options «دونه‌ای» / «۴ عدد» (pick one, then «افزودن به جعبه»).
Replaces the earlier «۴ تا» discount strip. Run from the project root:  python card_pack.py .
Safe to run twice."""
import io, os, re, sys

ROOT = sys.argv[1] if len(sys.argv) > 1 else '.'
TSX = os.path.join(ROOT, 'src/pages/Collection/Collection.tsx')
CSS = os.path.join(ROOT, 'src/pages/Collection/Collection.module.css')
ok, problems = [], []

s = io.open(TSX, encoding='utf-8').read().replace('\r\n', '\n')
c = io.open(CSS, encoding='utf-8').read().replace('\r\n', '\n')

# 1) remove the old discount strip (if it is there)
old = re.search(r"\n        \{!product\.noDeal && \(\n          <button\n            type=\"button\"\n            className=\{s\.deal\}.*?\n        \)\}", s, re.S)
if old:
    s = s[:old.start()] + s[old.end():]
    ok.append('old discount strip removed')
i = c.find('\n/* «۴ تا» offer on the card */')
if i != -1:
    c = c[:i] + '\n'
    ok.append('old strip styles removed')

# 2) imports
if "from '../../lib/deal'" not in s:
    s = s.replace("import { useCart } from '../../state/cart';",
                  "import { useCart } from '../../state/cart';\nimport { DEAL } from '../../lib/deal';", 1)
if not re.search(r"import \{[^}]*\buseState\b[^}]*\} from 'react';", s):
    if "from 'react';" in s:
        s = re.sub(r"import \{([^}]*)\} from 'react';", lambda m: "import {" + m.group(1).rstrip() + ", useState } from 'react';", s, 1)
    else:
        s = "import { useState } from 'react';\n" + s

# 3) the card
if 's.packs' in s:
    ok.append('pack picker (already)')
else:
    a = "export function ProductCard({ product }: { product: Product }) {\n  const { add } = useCart();\n"
    if a not in s:
        problems.append('ProductCard start not found')
    else:
        s = s.replace(a, """export function ProductCard({ product }: { product: Product }) {
  const { add } = useCart();
  /** «دونه‌ای» = 1 piece, «۴ عدد» = a pack of DEAL.buy */
  const [pack, setPack] = useState<'one' | 'four'>('one');
  const showPacks = !product.noDeal;
  const howMany = showPacks && pack === 'four' ? DEAL.buy : 1;
""", 1)
        b = """        <div className={s.purchase}>
          <span className={s.price}>{product.variants ? 'از ' : ''}{toman(product.price)}</span>
          <button className={s.add} onClick={() => add(product.slug)}>"""
        if b not in s:
            problems.append('purchase row not found')
        else:
            s = s.replace(b, """        {showPacks && (
          <div className={s.packs} role="radiogroup" aria-label="تعداد">
            <button
              type="button"
              role="radio"
              aria-checked={pack === 'one'}
              className={`${s.pack} ${pack === 'one' ? s.packOn : ''}`}
              onClick={() => setPack('one')}
            >
              <span className={s.packLabel}>{product.variants ? 'اسلایسی' : 'دونه‌ای'}:</span>
              <PackPrice value={product.price} />
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={pack === 'four'}
              className={`${s.pack} ${pack === 'four' ? s.packOn : ''}`}
              onClick={() => setPack('four')}
            >
              <span className={s.packLabel}>{faNumber(DEAL.buy)} عدد:</span>
              <PackPrice value={product.price * DEAL.pay} />
            </button>
          </div>
        )}
        <div className={s.purchase}>
          {!showPacks && <span className={s.price}>{toman(product.price)}</span>}
          <button
            className={s.add}
            onClick={() => {
              for (let i = 0; i < howMany; i++) add(product.slug);
            }}
          >""", 1)
            s = s.replace("""            افزودن به جعبه
            <Icon src="icons/plus-14-dark.svg" size={14} />
          </button>
        </div>
      </div>
    </article>
  );
}""", """            {howMany > 1 ? `افزودن ${faNumber(howMany)} تا به جعبه` : 'افزودن به جعبه'}
            <Icon src="icons/plus-14-dark.svg" size={14} />
          </button>
        </div>
      </div>
    </article>
  );
}

/** 75000 → big «۷۵» + small «٬۰۰۰» + «تومان» */
function PackPrice({ value }: { value: number }) {
  const round = value % 1000 === 0;
  return (
    <span className={s.packPrice}>
      <span className={s.packNumber} dir="ltr">
        <b>{faNumber(round ? value / 1000 : value)}</b>
        {round && <small>٬۰۰۰</small>}
      </span>
      <small className={s.packToman}>تومان</small>
    </span>
  );
}""", 1)
            ok.append('pack picker added')

if 'faNumber' not in s.split('export')[0]:
    s = re.sub(r"import \{([^}]*)\} from '../../lib/format';",
               lambda m: "import {" + m.group(1).rstrip() + ", faNumber } from '../../lib/format';", s, 1)

STYLES = """
/* «دونه‌ای / ۴ عدد» picker on the card */
.packs {
  position: relative;
  z-index: 2;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px;
  padding: 4px;
  margin: 2px 0 12px;
  border-radius: 999px;
  background: #fbf0d6;
}
.pack {
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 6px;
  min-width: 0;
  padding: 7px 10px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--color-text);
  font: inherit;
  cursor: pointer;
  transition: background 0.25s, box-shadow 0.25s, transform 0.15s;
}
.pack:active {
  transform: scale(0.97);
}
.packOn {
  background: #b8957b;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.25), 0 6px 12px -8px rgba(59, 31, 26, 0.6);
}
.packLabel {
  font-size: 14px;
  font-weight: 700;
  white-space: nowrap;
}
.packPrice {
  display: inline-flex;
  align-items: baseline;
  gap: 3px;
  white-space: nowrap;
}
.packNumber {
  display: inline-flex;
  align-items: baseline;
}
.packNumber b {
  font-size: 19px;
  font-weight: 800;
  color: var(--color-accent);
  line-height: 1;
}
.packNumber small {
  font-size: 11px;
  font-weight: 600;
  color: var(--color-text);
}
.packToman {
  font-size: 10.5px;
  color: var(--color-text);
}
@media (max-width: 420px) {
  .pack {
    gap: 4px;
    padding: 7px 6px;
  }
  .packLabel {
    font-size: 12.5px;
  }
  .packNumber b {
    font-size: 17px;
  }
}
"""
if '.packOn' in c:
    ok.append('styles (already)')
else:
    c = c.rstrip('\n') + '\n' + STYLES
    ok.append('styles added')

io.open(TSX, 'w', encoding='utf-8', newline='\n').write(s)
io.open(CSS, 'w', encoding='utf-8', newline='\n').write(c)
print('\n'.join('OK  ' + x for x in ok))
print('\n'.join('!!  ' + x for x in problems) or 'all good ✓')
