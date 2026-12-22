"""検証 342：QZ の部品 106・107・112（検証前は「1200 f で見えなかった」）が、自機が右にいる時だけ撃つかを実機で見る。
 python3 l2qzright.py ずらす px [f]   芯（物 99）を毎 f、部品の列が自機から「ずらす px」だけ動いた所に置く。出た弾の記録・出た所・速さと、撃つ部品から見た自機の横を並べる"""
import sys, math, collections; sys.path[:0] = ['romtools']
from saturn_emu import Sat
e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_begin_m7.st', 'rb').read()); e.run(1)
OT = 0x06018824; s = lambda v: v - 65536 if v > 32767 else v; L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
def w(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
pos = lambda n: (s(e.peek16(OT + 120 * n + 0x20)) / 16 - 1024, s(e.peek16(OT + 120 * n + 0x22)) / 16 - 1024)
dx = float(sys.argv[1]); F = int(sys.argv[2]) if len(sys.argv) > 2 else 900
base = -112.0; M = (0x06035374, 0x06035380); prev = {}; C = collections.defaultdict(list)
for f in range(F):
    w(0x060189A8, 700)
    for n in (99, 100): w(OT + 120 * n + 0x20, int((base + (46 if n == 100 else 0) + dx + 1024) * 16)); w(OT + 120 * n + 0x22, int((-20 + 1024) * 16))
    e.step([])
    for n in range(113, 300):
        h = L(OT + 120 * n + 4)
        if h in M and prev.get(n) not in M:
            x, y = pos(n); r = L(OT + 120 * n); m = min(range(101, 113), key=lambda q: math.hypot(x - pos(q)[0], y - pos(q)[1])); p = pos(m); o = OT + 120 * n
            C[r].append((f, m, round(-p[0]), round(x - p[0]), round(y - p[1]), s(e.peek16(o + 0x10)) / 16, s(e.peek16(o + 0x12)) / 16))
        prev[n] = h
for r, l in sorted(C.items()): print('%X' % r, len(l), '部品', dict(collections.Counter(q[1] for q in l)), '（f・部品・自機の横・出た所・速さ）', l[:5], "間", [b[0] - a[0] for a, b in zip(l, l[1:])][:24])
