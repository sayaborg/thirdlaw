# レイノス2：置き場の表（place.json・place_zones.json）の行のうち、試作の行にならない物を、任務・種類・物の枠ごとに数える（検証 609 章）。道具 tools/make_valken_scenes.py の l2spawns と同じ決まりで見る。使い方：python3 l2droprows.py
import json, collections, re, sys
sys.path.insert(0, 'tools'); from l2kinds import NAME
D = 'assets/original/romdata/leynos2/'; P = json.load(open(D + 'place.json')); Z = json.load(open(D + 'place_zones.json')); src = open('tools/make_valken_scenes.py').read()
MINE = set(re.findall(r"'(\w+)'", re.search(r'L2MINE = \{(.*?)\}', src)[1])); GEN = set(re.findall(r"'(\w+)':", re.search(r'L2GENK = \{(.*?)\}', src)[1])); a = src.index('L2K = {'); K = set(re.findall(r"'(\w+)': ?[\[(]", src[a:src.index('\n}', a) if '\n}' in src[a:a + 9000] else a + 3000]))
SL = {(12, 18), (9, 11), (160, 251)}
def look(tag, m, d, skipall):
    C = collections.defaultdict(list)
    for g in d['groups']:
        sk = False
        for t, cnt, par, s0, s1, x, y in g['recs']:
            at = (g['key'], x // 16 - 1024, y // 16 - 1024, '%X' % par)
            if sk: sk = False; C['難しさ −9 で使わない行'].append(at); continue
            if t == -9: sk = not (par >> 8 <= 3 <= par & 255); continue
            if t in (-11, -5, -6, -7, -8, -3): continue
            if t == -10:
                a = s0 << 16 | s1
                if a not in (0x06018A58, 0x2FFC02): C['命令 −10 番地 %X ← %d' % (a, cnt)].append(at)
                continue
            if t <= 0: C['命令 %d' % t].append(at); continue
            a = d['handlers'][t]; h = NAME.get((m, a))
            if (s0, s1) in SL and h in MINE: continue
            if (s0, s1) != (81, 112): C['種類 %d $%s %s 枠 %d〜%d' % (t, a, h, s0, s1)].append(at); continue
            if h in GEN: continue
            if h not in K or skipall: C['敵の枠 種類 %d $%s %s' % (t, a, h)].append(at)
    for k, v in sorted(C.items()): print(tag, k, len(v), v[:4])
for m in range(1, 8): look('任務 %d' % m, m, P[str(m)], m in (3, 7))
for m, L in Z.items():
    for i, d in enumerate(L): look('任務 %s の区域 %d' % (m, i + 1), int(m), d if 'handlers' in d else {**d, 'handlers': P[m]['handlers']}, 0)
