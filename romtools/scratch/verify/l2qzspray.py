"""検証 350：QZ の部品 110・111 の連射（記録 $06039434）は、向きを散らすのか、出る所を散らすのか。
 python3 l2qzspray.py 芯の横 芯の縦 [f]   芯（物 99・100）を毎 f 自機からそのずれに置き、弾の速さの向きと、砲の今の向き（部品 ＋0x14）の差、出た所（砲の向きの座標。前・下 px）を数える"""
import sys, math, collections; sys.path[:0] = ['romtools']
from saturn_emu import Sat
e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_begin_m7.st', 'rb').read()); e.run(1)
OT = 0x06018824; s = lambda v: v - 65536 if v > 32767 else v; L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
def w(a, v): v = int(v); e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
pos = lambda n: (s(e.peek16(OT + 120 * n + 0x20)) / 16 - 1024, s(e.peek16(OT + 120 * n + 0x22)) / 16 - 1024)
X, Y = float(sys.argv[1]), float(sys.argv[2]); F = int(sys.argv[3]) if len(sys.argv) > 3 else 500
M = (0x06035374, 0x06035380); prev = {}; R = collections.defaultdict(list); C = collections.Counter()
for f in range(F):
    w(0x060189A8, 700)
    for n in (99, 100): w(OT + 120 * n + 0x20, (X + (46 if n == 100 else 0) + 1024) * 16); w(OT + 120 * n + 0x22, (Y + 1024) * 16)
    e.step([])
    for n in range(113, 300):
        o = OT + 120 * n; h = L(o + 4)
        if h in M and prev.get(n) not in M:
            C['%X' % L(o)] += 1; vx, vy = s(e.peek16(o + 0x10)), s(e.peek16(o + 0x12)); x, y = pos(n); a = math.atan2(vy, vx) * 512 / math.pi
            m = min((110, 111), key=lambda q: math.hypot(x - pos(q)[0], y - pos(q)[1])); p = pos(m)
            if L(o) == 0x06039434:
                g = s(e.peek16(OT + 120 * m + 0x14)); t = g * math.pi / 512; dx, dy = x - p[0] , y - p[1]
                R[m].append((round((a - g + 512) % 1024 - 512, 1), round(dx * math.cos(t) + dy * math.sin(t), 1), round(-dx * math.sin(t) + dy * math.cos(t), 1), g, round(math.hypot(vx, vy) / 16, 2)))
        prev[n] = h
print('芯', X, Y, '記録', dict(C))
for m, l in R.items(): print('部品', m, len(l), '発　向きの差', min(q[0] for q in l), '〜', max(q[0] for q in l), '　前', min(q[1] for q in l), '〜', max(q[1] for q in l), '　下', min(q[2] for q in l), '〜', max(q[2] for q in l), '　例', l[:5])
