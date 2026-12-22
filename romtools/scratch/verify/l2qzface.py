"""検証 350：QZ の部品 101〜112 の「前」は右か左か。弾の速さの向きが、砲の角（＋0x14）そのままか、左右を返した向きか。
 python3 l2qzface.py 芯の横 芯の縦 [f]   部品ごとに、向きの印（＋0x0E のビット 0）、砲の角の幅、弾の向き − 砲の角（右が前）・− 左右を返した角（左が前）の幅。弾は、出た所が部品から 60 px 未満で、記録がその部品の物だけ"""
import sys, math, collections; sys.path[:0] = ['romtools']
from saturn_emu import Sat
e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_begin_m7.st', 'rb').read()); e.run(1)
OT = 0x06018824; s = lambda v: v - 65536 if v > 32767 else v; L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
def w(a, v): v = int(v); e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
pos = lambda n: (s(e.peek16(OT + 120 * n + 0x20)) / 16 - 1024, s(e.peek16(OT + 120 * n + 0x22)) / 16 - 1024)
REC = {0x060393E4: (104, 105), 0x060393F8: (106,), 0x0603940C: (107,), 0x06039420: (108, 109), 0x06039434: (110, 111), 0x06039448: (112,)}
X, Y = float(sys.argv[1]), float(sys.argv[2]); F = int(sys.argv[3]) if len(sys.argv) > 3 else 500
M = (0x06035374, 0x06035380); prev = {}; R = collections.defaultdict(list); face = collections.defaultdict(collections.Counter); norm = lambda a: (a + 512) % 1024 - 512
for f in range(F):
    w(0x060189A8, 700)
    for n in (99, 100): w(OT + 120 * n + 0x20, (X + (46 if n == 100 else 0) + 1024) * 16); w(OT + 120 * n + 0x22, (Y + 1024) * 16)
    e.step([])
    for n in range(101, 113): face[n][e.peek8(OT + 120 * n + 0x0E) & 1] += 1
    for n in range(113, 300):
        o = OT + 120 * n; h = L(o + 4)
        if h in M and prev.get(n) not in M and L(o) in REC:
            x, y = pos(n); m = min(REC[L(o)], key=lambda q: math.hypot(x - pos(q)[0], y - pos(q)[1])); g = s(e.peek16(OT + 120 * m + 0x14))
            a = math.atan2(s(e.peek16(o + 0x12)), s(e.peek16(o + 0x10))) * 512 / math.pi; R[m].append((g, norm(a - g), norm(a - 512 + g), a))
        prev[n] = h
r = lambda l: '%.0f〜%.0f' % (min(l), max(l))
for m in range(101, 113):
    l = R.get(m, []); print('芯', X, Y, '部品', m, '印', dict(face[m]), *(['弾', len(l), '砲の角', r([q[0] for q in l]), '右が前との差', r([q[1] for q in l]), '左が前との差', r([q[2] for q in l]), '弾の向き', r([q[3] for q in l])] if l else ['弾なし']))
