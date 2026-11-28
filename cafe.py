# -*- coding: utf-8 -*-
"""«سفارش کافه» filter. Run from the project root:  python cafe.py .
Safe to run twice."""
import io, os, re, sys

ROOT = sys.argv[1] if len(sys.argv) > 1 else '.'
ok, problems = [], []

# Products that suit a café counter (change this list any time)
CAFE = ['butter-croissant', 'pain-au-chocolat', 'pistachio-new-york-roll', 'strawberry-danish',
        'caramel-cinnamon-roll', 'apple-cinnamon-strudel', 'chocolate-sprinkle-donut', 'chocolate-babka', 'focaccia']


def rw(rel):
    p = os.path.join(ROOT, rel)
    return p, io.open(p, encoding='utf-8').read().replace('\r\n', '\n')


def save(p, s):
    io.open(p, 'w', encoding='utf-8', newline='\n').write(s)


# 1) products.ts — a «forCafe» flag on the product type + on each café product
p, s = rw('src/data/products.ts')
if 'forCafe?: boolean' not in s:
    s = s.replace('  hasPage: boolean;\n', '  hasPage: boolean;\n  /** Shown under the «سفارش کافه» filter. */\n  forCafe?: boolean;\n', 1)
    ok.append('products.ts: forCafe field')
for slug in CAFE:
    m = re.search(r"\n(\s*)slug: '" + re.escape(slug) + r"',\n", s)
    if not m:
        problems.append(f'products.ts: product "{slug}" not found (skipped)')
        continue
    block_end = s.find('\n  },', m.end())
    if 'forCafe: true' in s[m.end():block_end]:
        continue
    s = s[:m.end()] + f"{m.group(1)}forCafe: true,\n" + s[m.end():]
    ok.append(f'products.ts: {slug} → café')
save(p, s)

# 2) Collection.tsx — filter type, the chip, and one shared matching function
p, s = rw('src/pages/Collection/Collection.tsx')
s = s.replace("export type Filter = 'all' | Category;", "export type Filter = 'all' | Category | 'cafe';", 1)
CHIP = "  { id: 'cafe', label: 'سفارش کافه' },"
if CHIP not in s:
    lines = s.split('\n')
    old = [i for i, l in enumerate(lines) if 'سفارش کافه' in l and 'label' in l]
    if old:
        lines[old[0]] = CHIP
        ok.append('Collection.tsx: your café chip → id "cafe"')
    else:
        fruit = [i for i, l in enumerate(lines) if "id: 'fruit'" in l]
        if fruit:
            lines.insert(fruit[0] + 1, CHIP)
            ok.append('Collection.tsx: café chip added')
        else:
            problems.append('Collection.tsx: FILTERS list not found')
    s = '\n'.join(lines)
MATCH = """/** Does this product belong under the chosen filter chip? */
export const matchesFilter = (p: Product, f: Filter) =>
  f === 'all' ? true : f === 'cafe' ? Boolean(p.forCafe) : p.category === f;

export default function Collection() {"""
if 'export const matchesFilter' not in s:
    if 'export default function Collection() {' in s:
        s = s.replace('export default function Collection() {', MATCH, 1)
        ok.append('Collection.tsx: matchesFilter()')
    else:
        problems.append('Collection.tsx: "export default function Collection" not found')
s2 = re.sub(r"const visible = filter === 'all' \? products : products\.filter\(\(p\) => p\.category === filter\);",
            "const visible = products.filter((p) => matchesFilter(p, filter));", s)
if s2 != s:
    ok.append('Collection.tsx: list uses matchesFilter')
elif 'matchesFilter(p, filter)' not in s:
    problems.append('Collection.tsx: the "const visible = …" line looks different — change it by hand (see notes)')
s = s2
p0 = p
save(p0, s)

# 3) AllProducts.tsx — same rule on the «همه محصولات» page
p, s = rw('src/pages/AllProducts/AllProducts.tsx')
s = s.replace("import { FILTERS, ProductCard, type Filter } from '../Collection/Collection';",
              "import { FILTERS, ProductCard, matchesFilter, type Filter } from '../Collection/Collection';", 1)
s = s.replace("filter === 'all' ? products : products.filter((p) => p.category === filter)",
              "products.filter((p) => matchesFilter(p, filter))")
s = s.replace("(f === 'all' ? products.length : products.filter((p) => p.category === f).length)",
              "products.filter((p) => matchesFilter(p, f)).length")
if 'matchesFilter(p, f)' in s and 'matchesFilter(p, filter)' in s:
    ok.append('AllProducts.tsx: uses matchesFilter')
else:
    problems.append('AllProducts.tsx: filter lines look different — check by hand')
save(p, s)

print('\n'.join('OK  ' + x for x in ok) or 'OK  (already applied)')
print('\n'.join('!!  ' + x for x in problems) or 'all good ✓')
