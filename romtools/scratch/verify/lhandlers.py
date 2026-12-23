# レイノス：状態ファイルを右＋撃つで動かし、出て来た物の処理の番地（枠の先頭の語）を全部集める（検証 471.3。ヴァルケン版は vhandlers.py）。使い方：python3 lhandlers.py f数 組 組の数  環境変数 KILL=1 で、出て 60 f たった敵を倒し続ける（475 章）
import sys, os, collections; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, SLOTS, D, group
e = emu(); R = collections.defaultdict(lambda: [0, set(), None]); n, i, k = map(int, sys.argv[1:4])
for s in sorted(x for x in os.listdir(D) if x.endswith('.bin'))[i::k]:
    try: e.load(open(D + s, 'rb').read())
    except Exception: continue
    on = {}
    for f in range(n):
        m = mem(e); e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 16)
        for a in SLOTS:
            h = w16(m, a)
            if h: q = R['%04X' % h]; q[0] += 1; q[1].add(s[3:-4]); q[2] = q[2] or (group(a), f, w16(m, a + 0xC), w16(m, a + 8), int(m[a + 0x14]))
        for a in range(0xB3A0, 0xB559, 0x2C) if os.environ.get('KILL') else ():
            if not w16(m, a): on.pop(a, None)
            elif m[a + 0x14] < 128 and f - on.setdefault(a, f) >= 60: e.data.memory.assign(0xFF0000 + a + 0x14, '|u1', 0xFF)
        e.step((['RIGHT'] if f % 200 < 150 else ['LEFT']) + (['A', 'B'] if f % 8 < 4 else []))
for h, q in sorted(R.items()): print(h, q[0], ','.join(sorted(q[1])[:6]), *q[2])
