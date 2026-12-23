"""レイノス2：弾が出た f に、記録・速さ・いちばん近い敵の部品からの位置を並べる（検証 441 章）。自機は撃たず、右へ歩いて跳ぶ。
 python3 romtools/scratch/verify/l2muzzle.py 任務 状態 f数   位置と速さは px（物の向き ＋0E の前が＋、下が＋）。物の名前は tools/l2kinds.py、無い番地は番地のまま"""
import sys, math, collections, bisect; sys.path[:0] = ['romtools', 'tools']
from saturn_emu import Sat; import l2kinds
MI, st, F = int(sys.argv[1]), sys.argv[2], int(sys.argv[3]); OT = 0x06018824; M = (0x06035374, 0x06035380)
K = sorted((int(v[MI], 16), n) for n, v in l2kinds.KINDS.items() if MI in v)
e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/%s.st' % st, 'rb').read()); e.run(1)
W = lambda a: e.peek16(a); s = lambda a: (e.peek16(a) ^ 0x8000) - 0x8000; L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
C = collections.defaultdict(collections.Counter); prev = {}; RAW = []
def name(h):
    if not 0x060A0000 <= h < 0x060B0000: return '%X' % h
    i = bisect.bisect_right(K, (h, '~')) - 1; return '%s+%X' % (K[i][1], h - K[i][0]) if i >= 0 else '%X' % h
for f in range(F):
    e.poke8(0x060189A8, 700 >> 8); e.poke8(0x060189A9, 700 & 255); q = f % 480
    e.step((['RIGHT'] if q < 300 else ['LEFT'] if q < 420 else []) + (['A'] if f % 90 < 20 else [])); T = None
    for n in range(113, 230):
        h = L(OT + 120 * n + 4)
        if h in M and prev.get(n) not in M:
            if T is None: T = [(o, L(OT + 120 * o + 4), s(OT + 120 * o + 0x20) / 16, s(OT + 120 * o + 0x22) / 16, e.peek8(OT + 120 * o + 0x0E)) for o in list(range(4, 230)) if 0x060A0000 <= L(OT + 120 * o + 4) < 0x060B0000]
            o = OT + 120 * n; x, y, vx, vy, r = s(o + 0x20) / 16, s(o + 0x22) / 16, s(o + 0x10) / 16, s(o + 0x12) / 16, L(o)
            z = min(((math.hypot(x - t[2], y - t[3]), t) for t in T), default=(1e9, None))
            k = '%08X' % r
            if z[0] > 160: C['? ' + k]['v(%.1f,%.1f)' % (vx, vy)] += 1
            else:
                t = z[1]; g = -1 if t[4] else 1   # 向き ＋0E：0 右、1 左
                RAW.append('%s %s %d %d %.2f %.2f\n' % (name(t[1]), k, round((x - t[2]) * g), round(y - t[3]), vx * g, vy))
                C['%s %s 速さ %.1f' % (name(t[1]), k, math.hypot(vx, vy))]['(%d,%d) v(%.1f,%.1f)' % (round((x - t[2]) * g), round(y - t[3]), vx * g, vy)] += 1
        prev[n] = h
print(MI, st)
if len(sys.argv) > 4: open(sys.argv[4], 'w').writelines(RAW)   # 4 つめ：1 発 1 行（物 記録 前 下 前の速さ 下の速さ）
for k, v in sorted(C.items()): print('  ', sum(v.values()), k, '｜', ' '.join('%s×%d' % t for t in v.most_common(7)))
