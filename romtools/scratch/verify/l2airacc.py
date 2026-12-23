"""検証 541：レイノス2 の敵・味方が宙にいる間の、横の速さの変わり方（実）。python3 l2airacc.py 状態 f数  縦の速さが毎 f 増える（重さで落ちる）間を宙とみる。単位 1/16 px/f"""
import sys, os, collections; sys.path.insert(0, 'romtools')
from saturn_emu import Sat
OT = 0x06018824; e = Sat(); e.run(2); L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2); s = lambda v: v - 65536 if v & 0x8000 else v
e.load(open('/home/claude/rom/saturn_save/' + sys.argv[1] + '.st', 'rb').read()); e.run(1); C = collections.defaultdict(collections.Counter); P = {}
for f in range(int(sys.argv[2])):
    e.poke8(OT + 360 + 0x1C, 2); e.poke8(OT + 360 + 0x1D, 188); e.step(['A'] if f % 40 < 2 else [])
    for n in list(range(4, 20)) + list(range(80, 116)):
        b = OT + 120 * n; h = L(b); g = L(b + 4)
        if not g or not h: P.pop(n, None); continue
        vx, vy = s(e.peek16(b + 16)), s(e.peek16(b + 18)); q = P.get(n)
        if q and q[0] == h and 0 < vy - q[2] <= 8: C['%08X %04X' % (g, h & 0xFFFF)][vx - q[1]] += 1
        P[n] = (h, vx, vy)
for h, c in sorted(C.items()):
    if sum(c.values()) >= 20: print(sys.argv[1], h, '宙', sum(c.values()), 'f 横の速さの差', c.most_common(5))
