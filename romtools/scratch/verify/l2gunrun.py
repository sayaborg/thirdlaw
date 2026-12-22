"""検証 343：レイノス2 の砲を実機で測る。物（親）を自機から (dx, dy) px の所に毎 f 置き、弾が出た f の、撃った物・出た所（物から）・向き（1/1024 周、0＝右、下が＋）と、砲の向き（物の ＋0x14）の範囲と 1 f の回りを出す。
 python3 l2gunrun.py 状態 親の枠 dx dy f [見る枠,…] [弾の記録 16進（絞りこみ）] [会話を送る=1]"""
import sys, math, collections; sys.path[:0] = ['romtools']
from saturn_emu import Sat
st, P, dx, dy, F = sys.argv[1], int(sys.argv[2]), float(sys.argv[3]), float(sys.argv[4]), int(sys.argv[5])
S = [int(x) for x in sys.argv[6].split(',')] if len(sys.argv) > 6 else [P]; only = int(sys.argv[7], 16) if len(sys.argv) > 7 and sys.argv[7] != '-' else None; talk = len(sys.argv) > 8
e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/%s.st' % st, 'rb').read()); e.run(1)
OT = 0x06018824; s = lambda v: v - 65536 if v > 32767 else v; L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
def w(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
pos = lambda n: (s(e.peek16(OT + 120 * n + 0x20)) / 16 - 1024, s(e.peek16(OT + 120 * n + 0x22)) / 16 - 1024)
M = (0x06035374, 0x06035380); prev = {}; C = collections.defaultdict(list); A = {n: [] for n in S}; hp = s(e.peek16(OT + 120 * P + 0x1C))
print('親', '%X' % L(OT + 120 * P + 4), '耐久', hp, '向き', e.peek8(OT + 120 * P + 0x0E))
for f in range(F):
    w(0x060189A8, 700)
    if abs(dx) < 5000: w(OT + 120 * P + 0x20, int((dx + 1024) * 16)); w(OT + 120 * P + 0x22, int((dy + 1024) * 16))
    e.step(['A'] if talk and f % 16 < 8 else [])
    for n in S: A[n].append(s(e.peek16(OT + 120 * n + 0x14)))
    for n in range(113, 230):
        h = L(OT + 120 * n + 4)
        if h in M and prev.get(n) not in M:
            r = L(OT + 120 * n)
            if only is None or r == only:
                x, y = pos(n); m = min(S, key=lambda q: math.hypot(x - pos(q)[0], y - pos(q)[1])); p = pos(m); o = OT + 120 * n; vx, vy = s(e.peek16(o + 0x10)) / 16, s(e.peek16(o + 0x12)) / 16
                C[r].append((f, m, round(x - p[0]), round(y - p[1]), round(math.atan2(vy, vx) / 2 / math.pi * 1024), A[m][-1], round(-p[0]), round(-p[1])))
        prev[n] = h
for n in S:
    l = A[n]; d = [min(abs(b - a), 1024 - abs(b - a)) for a, b in zip(l, l[1:])] or [0]; print('物', n, '%X' % L(OT + 120 * n + 4), '向き面', e.peek8(OT + 120 * n + 0x0E), '砲', min(l), '〜', max(l), '回り', max(d), '位置', pos(n))
for r, l in sorted(C.items()): print('%X' % r, len(l), '（f・物・出た所・弾の向き・砲・自機の横縦）', l[:4], l[len(l) // 2:len(l) // 2 + 3])
