# ヴァルケン：配置表の種類ごとに、置かれている副番号と、出す処理が副番号 $0016 を読むか（読む所の番地と使い方）を並べる（検証 370 章）
import json, collections, subprocess, re
O = json.load(open('assets/original/romdata/scenes/objects.json')); K = json.load(open('assets/original/romdata/scenes/kinds.json'))
S = collections.defaultdict(lambda: collections.defaultdict(collections.Counter))
for sc, L in O.items():
    for o in L:
        o = o if isinstance(o, list) else [o.get('kind'), o.get('x'), o.get('y'), o.get('sub')]
        S[o[0]][o[3]][sc] += 1
ent = lambda k: '%04X' % K[str(k)]['spawn'] if str(k) in K else None
for k in sorted(S):
    a = ent(k); use = []
    if a:
        t = subprocess.run(['python3', 'romtools/dis65816.py', '84', a, '46', 'go'], capture_output=True, text=True).stdout.split('\n')
        for i, l in enumerate(t):
            if '$0016' in l: use.append(' / '.join(x[8:].strip() for x in t[i:i + 3]))
            if re.search(r'RT[SL]', l) and i > 6: break
    print('%02X' % k, a, {('%X' % s): dict(c) for s, c in sorted(S[k].items())}, '｜読む：', use[:3])
