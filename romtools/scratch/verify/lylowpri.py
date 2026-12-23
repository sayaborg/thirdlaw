# レイノス：優先の印の無い物（印つきの地形・面の後ろになる物）を、どの物の処理が出しているかと、実際に隠れた点の数に分ける（検証 411 章）
# 使い方：python3 -W ignore romtools/scratch/verify/lylowpri.py 状態[,…] [フレーム数 900] [間 15] [画面を置く所]
import sys, collections; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
import numpy as np
from PIL import Image
from leynos_watch import emu, mem, w16, s16, D, SLOTS
from mdgfx import parse, tile, w16 as v16, sprites, V0
e = emu(); N, K = [int(a) for a in (sys.argv[2:4] + ['900', '15'][len(sys.argv[2:4]):])]; OUT = sys.argv[4] if len(sys.argv) > 4 else None
for st in sys.argv[1].split(','):
    e.load(open(D + st + '.bin', 'rb').read()); R = {}; tot = collections.Counter(); shown = set()
    for f in range(N):
        e.data.memory.assign(0xFFB044, '>i2', 60)
        if f % K == 0:
            m = mem(e); b = e.save(); P = parse(b); L = [s for s in sprites(P, True) if -32 < s['x'] < 320 and -32 < s['y'] < 224]; tot.update(s['pri'] for s in L); low = [s for s in L if not s['pri']]
            if low:
                O = [(s16(w16(m, a + 12)), s16(w16(m, a + 8)), '%04X' % w16(m, a)) for a in SLOTS if w16(m, a)]; r = P['reg']; hb = (r[13] & 0x3F) << 10; q = V0 + 0x10080; pl = []
                for i, base in ((0, (r[2] & 0x38) << 10), (1, (r[4] & 7) << 13)): pl.append((base, -v16(P, hb + 2 * i, True), b[q + 2 * i] | b[q + 2 * i + 1] << 8))
                c = {}
                def px(base, h, v, x, y):
                    X, Y = (x + h) & 511, (y + v) & (511 if r[16] & 0x30 else 255); w = v16(P, base + 2 * ((Y >> 3) * 64 + (X >> 3)), True)
                    if not w & 0x8000: return False
                    t = w & 0x7FF
                    if t not in c: c[t] = tile(P, t, True)
                    return bool(c[t][7 - (Y & 7) if w & 0x1000 else Y & 7, 7 - (X & 7) if w & 0x800 else X & 7])
                for s in low:
                    cx, cy = s['x'] + 4 * s['w'], s['y'] + 4 * s['h']; d = min(((abs(a - cx) + abs(g - cy), k) for a, g, k in O), default=(999, '?')); k = d[1] if d[0] < 64 else '不明'; pts = [(x, y) for x in range(max(0, s['x']) + 1, min(320, s['x'] + 8 * s['w']), 4) for y in range(max(0, s['y']) + 1, min(224, s['y'] + 8 * s['h']), 4)]
                    g = R.setdefault(k, [0, 0, 0, set()]); g[0] += 1; g[1] += len(pts); g[2] += sum(any(px(*l, x, y) for l in pl) for x, y in pts); g[3].add(s['tile'])
                    if OUT and k not in shown: shown.add(k); Image.fromarray(np.array(e.em.get_screen())).save('%s/l_%s_%s.png' % (OUT, st, k))
        e.step((['RIGHT'] if f % 600 < 360 else ['LEFT']) + (['B'] if f % 150 < 90 else []) + (['UP'] if f % 300 < 100 else []) + (['A'] if f % 12 < 6 else []))
    print(st, '画面の物 印つき %d 印なし %d' % (tot[1], tot[0]), {k: ('のべ %d' % g[0], '箱の中で地形に隠れる割合 %.2f' % (g[2] / max(1, g[1]))) for k, g in sorted(R.items(), key=lambda q: -q[1][0])})
