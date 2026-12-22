"""検証 351：R11 の部品 110 の弾が、砲の角のまま飛ぶか、出る所は砲から前へ何 px・世界の上下へ何 px か。 python3 l2beamface.py [f]"""
import sys, math; sys.path[:0] = ['romtools']
from saturn_emu import Sat
S, F = sys.argv[1], int(sys.argv[2]); e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/%s.st' % S, 'rb').read()); e.run(1)
OT = 0x06018824; s = lambda v: v - 65536 if v > 32767 else v; L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
def w(a, v): v = int(v); e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
pos = lambda n: (s(e.peek16(OT + 120 * n + 0x20)) / 16 - 1024, s(e.peek16(OT + 120 * n + 0x22)) / 16 - 1024)
M = (0x06035374, 0x06035380); prev = {}; R = []; hist = {}
for f in range(F):
    w(0x060189A8, 700); e.step(['START'] if e.peek16(0x06018A58) & 0x200 and f % 20 == 0 else [])
    for n in range(113, 300):
        o = OT + 120 * n; h = L(o + 4)
        if h in M and prev.get(n) not in M and L(o) == 0x06039164:
            x, y = pos(n); p = pos(110); g = s(e.peek16(OT + 120 * 110 + 0x14)); fl = e.peek8(OT + 120 * 110 + 0x0E) & 1; vx, vy = s(e.peek16(o + 0x10)), s(e.peek16(o + 0x12))
            R.append((g, fl, round(math.atan2(vy, abs(vx)) * 512 / math.pi), round((x - p[0]) * (-1 if fl else 1), 1), round(y - p[1], 1), vx, vy))
        prev[n] = h
    if f % 200 == 0: hist[f] = (pos(108), L(OT + 120 * 110 + 4), s(e.peek16(OT + 120 * 110 + 0x1C)))
print(S, hist); print('弾', len(R)); [print('角 %d 印 %d 弾の向き %d 前へ %s 下へ %s 速さ %d,%d' % r) for r in R[:40]]
