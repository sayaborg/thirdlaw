# レイノス2 任務 7：QZ の砲の絵ごとに、見えた角の幅と、撃つこまの並び（絵が替わった f の間）を 1 f ごとに集める（検証 489 章。試作 532 の測り直し）。使い方：python3 l2qzrange.py [f 1500] [自機の動き：なし・LEFT など]
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
from collections import defaultdict, Counter
from saturn_emu import Sat
from leynos2_vdp1 import parse, cmds
N = int(sys.argv[1]) if len(sys.argv) > 1 else 1500; K = sys.argv[2:]; e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_begin_m7.st', 'rb').read()); A = defaultdict(list); G = []; last = None
for f in range(N):
    e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC); e.step([K[f // 200 % len(K)]] if K else []); g = []
    for c in cmds(parse(e.save())[0]):
        if c['cmd'] == 2 and c['colr'] == 0x2500 and 0x31B00 <= c['src'] <= 0x35200: q = c['xy']; A['%X %d×%d' % (c['src'], c['w'], c['h'])].append((round(math.degrees(math.atan2(q[1][1] - q[0][1], q[1][0] - q[0][0]))), f)); g += [c['src']] if 0x33C80 <= c['src'] <= 0x34900 else []
    g = tuple(sorted(g))
    if g != last: G.append((f, g)); last = g
for k, v in sorted(A.items()): a = [x for x, _ in v]; print('絵', k, 'f', len(v), '角 %d〜%d' % (min(a), max(a)), '始めの f', v[0][1])
print('機関砲のこまの替わり', [(f, ['%X' % s for s in g]) for f, g in G[:40]]); print('こまの長さ', Counter((('%X' % g[0]) if g else '', G[i + 1][0] - f) for i, (f, g) in enumerate(G[:-1])).most_common(20))
