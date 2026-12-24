"""検証 554：記録と解析文書から「役の名前 ＋ 番地」の組を拾い、同じ番地に違う役が付いている物と、「実」の無い物を並べる。python3 rolenames.py [l2|l|v] """
import re, glob, sys, collections
R = re.compile(r'([^。、（）()：:|*「」\n]{0,22}(?:処理|の所|の段|の道|入口))\s*[（(]?\s*`?(\$(?:0?6[0-9A-F]{6}|8[0-9A-F]:[0-9A-F]{4}|0?[0-9A-F]{4,5}))`?|`(\$(?:0?6[0-9A-F]{6}|8[0-9A-F]:[0-9A-F]{4}|[0-9A-F]{4,5}))`\s*(?:は|＝|（|：)\s*([^。、（）()：:|\n]{2,24}(?:処理|道具|所|段|時))')
o = collections.defaultdict(list)
for p in sorted(glob.glob('docs/handoff/*.md')):
    ch = ''
    for i, x in enumerate(open(p, encoding='utf-8')):
        m = re.match(r'## (\d+)', x); ch = m[1] if m else ch
        for q in R.finditer(x):
            a, n = (q[2], q[1]) if q[2] else (q[3], q[4])
            g = 'l2' if re.match(r'\$0?6[0-9A-F]{6}', a) else 'v' if ':' in a else 'l'
            o[g, a].append((p.split('/')[-1][:-3].replace('verify-20261216', '検証' + ch), i + 1, n.strip(' `・-'), '実' in x))
for (g, a), v in sorted(o.items()):
    if len(sys.argv) > 1 and g != sys.argv[1]: continue
    print(g, a, len(v), '実なし' if not any(q[3] for q in v) else '', ' ／ '.join(dict.fromkeys('%s〔%s〕' % (q[2], q[0]) for q in v))[:260])
