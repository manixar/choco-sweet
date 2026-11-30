# -*- coding: utf-8 -*-
"""Product cards: nicer «دونه‌ای / ۴ عدد» colours, a crimson «میخرمش» button, and a stock badge.
Needs card_pack.py to have run. Run from the project root:  python card_buy.py .   (safe to run twice)"""
import io, os, re, sys

ROOT = sys.argv[1] if len(sys.argv) > 1 else '.'
ok, problems = [], []


def rw(rel):
    p = os.path.join(ROOT, rel)
    return p, io.open(p, encoding='utf-8').read().replace('\r\n', '\n')


def save(p, s):
    io.open(p, 'w', encoding='utf-8', newline='\n').write(s)


# ───── products.ts: a stock number on every product ─────
DEFAULT_STOCK = 10   # ← عدد واقعی هر محصول رو توی products.ts عوض کن
p, s = rw('src/data/products.ts')
if '  stock?: number;' not in s:
    s = s.replace('  hasPage: boolean;\n', '  hasPage: boolean;\n  /** How many are left today (shown on the card). 0 = sold out. */\n  stock?: number;\n', 1)
    ok.append('products.ts: stock field')
n = 0
def add_stock(m):
    global n
    n += 1
    return m.group(0) + f'{m.group(1)}stock: {DEFAULT_STOCK},\n'
body_start = s.find('export const products')
head, body = s[:body_start], s[body_start:]
body2 = re.sub(r"(?m)^(\s{4})index: \d+,\n(?!\s{4}stock:)", add_stock, body)
if body2 != body:
    s = head + body2
    ok.append(f'products.ts: stock: {DEFAULT_STOCK} on {n} products')
save(p, s)

# ───── Collection.tsx ─────
p, s = rw('src/pages/Collection/Collection.tsx')
if 's.packs' not in s:
    sys.exit('!!  اول card_pack.py باید اجرا شده باشه.')

if 'const soldOut' not in s:
    s = s.replace("""  const showPacks = !product.noDeal;
  const howMany = showPacks && pack === 'four' ? DEAL.buy : 1;""",
"""  const stock = product.stock;
  const soldOut = stock === 0;
  const low = stock !== undefined && stock > 0 && stock <= 3;
  const fourOk = stock === undefined || stock >= DEAL.buy;
  const showPacks = !product.noDeal;
  const howMany = showPacks && pack === 'four' && fourOk ? DEAL.buy : 1;""", 1)
    ok.append('Collection.tsx: stock logic')

if 's.stock' not in s:
    a = "        {product.badge && <span className={s.badge}>{product.badge}</span>}"
    if a in s:
        s = s.replace(a, a + """
        {stock !== undefined && (
          <span className={`${s.stock} ${low ? s.stockLow : ''} ${soldOut ? s.stockOut : ''}`}>
            <i aria-hidden />
            {soldOut ? 'امروز تموم شد' : low ? `فقط ${faNumber(stock)} تا مونده` : `موجودی: ${faNumber(stock)} عدد`}
          </span>
        )}""", 1)
        ok.append('Collection.tsx: stock badge')
    else:
        problems.append('badge line not found')

# four-pack disabled when not enough left
s = s.replace("""              aria-checked={pack === 'four'}
              className={`${s.pack} ${pack === 'four' ? s.packOn : ''}`}
              onClick={() => setPack('four')}""",
"""              aria-checked={pack === 'four' && fourOk}
              disabled={!fourOk}
              className={`${s.pack} ${pack === 'four' && fourOk ? s.packOn : ''}`}
              onClick={() => setPack('four')}""", 1)
s = s.replace("""              aria-checked={pack === 'one'}
              className={`${s.pack} ${pack === 'one' ? s.packOn : ''}`}""",
"""              aria-checked={pack === 'one' || !fourOk}
              className={`${s.pack} ${pack === 'one' || !fourOk ? s.packOn : ''}`}""", 1)

if 's.buy}' not in s:
    m = re.search(r"\n        <div className=\{s\.purchase\}>\n.*?\n        </div>\n", s, re.S)
    if not m:
        problems.append('purchase row not found')
    else:
        s = s[:m.start()] + """
        {!showPacks && (
          <div className={s.purchase}>
            <span className={s.price}>{toman(product.price)}</span>
          </div>
        )}
        <button
          type="button"
          className={s.buy}
          disabled={soldOut}
          onClick={() => {
            for (let i = 0; i < howMany; i++) add(product.slug);
          }}
        >
          {soldOut ? 'فردا دوباره می‌پزیم' : 'میخرمش'}
          {!soldOut && howMany > 1 && <span className={s.buyQty}>{faNumber(howMany)} تا</span>}
        </button>
""" + s[m.end():]
        ok.append('Collection.tsx: «میخرمش» button')
save(p, s)

# ───── styles ─────
p, c = rw('src/pages/Collection/Collection.module.css')
STYLES = """
/* ── card v2: picker colours, «میخرمش», stock ── */
.card {
  height: auto;
  min-height: 248px;
  padding-bottom: 18px;
}
.packs {
  background: #f3e6d4;
  border: 1px solid #ead7bf;
  box-shadow: inset 0 2px 4px rgba(59, 31, 26, 0.06);
  margin: 2px 0 10px;
}
.pack {
  color: #8c6e62;
  border: 1.5px solid transparent;
}
.pack .packNumber b {
  color: #9b7b6f;
}
.pack .packNumber small,
.pack .packToman {
  color: #9b7b6f;
}
.pack:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.packOn {
  background: #fffaf3;
  border-color: var(--color-accent);
  color: var(--color-text);
  box-shadow: 0 6px 14px -8px rgba(163, 36, 59, 0.55);
}
.packOn .packNumber b {
  color: var(--color-accent);
}
.packOn .packNumber small,
.packOn .packToman {
  color: var(--color-text);
}

.buy {
  position: relative;
  z-index: 2;
  width: 100%;
  height: 46px;
  margin-bottom: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  border: 0;
  border-radius: 999px;
  background: var(--color-accent);
  color: var(--color-on-accent);
  font: inherit;
  font-size: 16px;
  font-weight: 800;
  cursor: pointer;
  box-shadow: 0 12px 22px -12px rgba(163, 36, 59, 0.9);
  transition: background 0.2s, transform 0.15s, box-shadow 0.2s;
}
.buy:hover {
  background: var(--color-accent-strong, #861b2f);
}
.buy:active {
  transform: scale(0.98);
}
.buy:disabled {
  background: #cdb9ae;
  box-shadow: none;
  cursor: not-allowed;
}
.buyQty {
  font-size: 12px;
  font-weight: 700;
  padding: 2px 9px;
  border-radius: 999px;
  background: rgba(255, 248, 238, 0.22);
}

.stock {
  position: absolute;
  top: 14px;
  inset-inline-start: 16px;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(255, 253, 248, 0.92);
  border: 1px solid #e6dccd;
  font-size: 11px;
  font-weight: 700;
  color: #4f7a4a;
}
.stock i {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: currentColor;
  box-shadow: 0 0 0 3px color-mix(in srgb, currentColor 20%, transparent);
}
.stockLow {
  color: var(--color-accent);
  border-color: #efc9cf;
}
.stockLow i {
  animation: stockPulse 1.4s ease-in-out infinite;
}
.stockOut {
  color: #8c7a72;
}
@keyframes stockPulse {
  50% { transform: scale(1.5); opacity: 0.6; }
}
@media (prefers-reduced-motion: reduce) {
  .stockLow i { animation: none; }
}
/* the «امضای چوکوبار» badge moves under the stock pill */
.stock ~ .badge,
.badge:has(~ .stock) {
  top: 44px;
}
"""
if '.buyQty' in c:
    ok.append('styles (already)')
else:
    c = c.rstrip('\n') + '\n' + STYLES
    ok.append('styles')
save(p, c)

print('\n'.join('OK  ' + x for x in ok))
print('\n'.join('!!  ' + x for x in problems) or 'all good ✓')
