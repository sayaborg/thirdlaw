"""検証 579：解析文書と記録に出てくる番地のうち、「出す・呼ぶ・作る」の相手として書かれただけで、中身を書いた行が見あたらない物を拾う。
中身を書いた行＝その番地が、行の頭・見出し・表の始めの欄にあるか、すぐ後ろに「：」「は」「（説明」が続く行。
 python3 bareaddr.py [v|l|l2]"""
import re, glob, sys, collections
G = sys.argv[1] if len(sys.argv) > 1 else 'l2'
PAT = {'v': r'\$8[0-9A-F]:[0-9A-F]{4}', 'l': r'(?<![\w:])\$[0-9A-F]{4}(?![\w:])', 'l2': r'\$060[0-9A-F]{5}'}[G]
F = sorted(set(glob.glob('docs/handoff/*.md')))
if G == 'l': F = [f for f in F if 'leynos-' in f or 'verify' in f or 'coverage' in f]
use, desc = collections.defaultdict(list), collections.Counter()
for f in F:
    for n, t in enumerate(open(f, encoding='utf8'), 1):
        for m in re.finditer(PAT, t):
            a, pre, post = m.group(), t[:m.start()], t[m.end():m.end() + 14].lstrip('`')
            head = re.fullmatch(r'[\s\-*#|`0-9.→A-Z（(]*', pre) is not None
            if head or re.match(r'\s*(：|:|は|が|＝|=|\*\*|（[^）]{4,})', post): desc[a] += 1
            elif re.match(r'[^。、]{0,8}(を|の)?.{0,6}(出|呼|作|鳴|入れ)', post): use[a].append((f.split('/')[-1], n, t.strip()[max(0, m.start() - 50):m.end() + 40]))
Z = [a for a in use if not desc[a]]
print(G, '出す・呼ぶの相手', len(use), 'うち中身を書いた行が無い', len(Z))
for a in sorted(Z, key=lambda a: -len(use[a])): print(a, len(use[a]), use[a][0][0], use[a][0][1], use[a][0][2].replace('\n', ' '))
