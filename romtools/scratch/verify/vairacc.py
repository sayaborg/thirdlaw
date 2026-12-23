"""検証 541：ヴァルケンの敵が宙にいる間の、横の速さの変わり方（実）。python3 vairacc.py 状態 f数 [向き]  縦の速さが 3 f 続けて 0 でなく、縦の加速が重さの向きの間を宙とみる"""
import sys, collections; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); e.load(open('assets/original/romdata/states/' + sys.argv[1] + '.bin', 'rb').read()); C = collections.defaultdict(collections.Counter); P = {}; d = sys.argv[3:]
for f in range(int(sys.argv[2])):
    e.data.memory.assign(0x7E14D4, '|u1', 0); e.data.memory.assign(0x7E14D5, '|u1', 1); e.step((d if f % 600 > 300 else []) + (['B'] if d and f % 90 < 10 else []) or (['Y'] if f % 40 < 2 and f < 900 else [])); R = e.ram()[0x7e0000]; W = lambda a: int(R[a]) | int(R[a + 1]) << 8; S = lambda v: v - 65536 if v > 32767 else v
    for a in range(0x1578, 0x17BD, 0x3A):
        h = W(a); hp = W(a + 0xA)
        if not h or not hp or hp > 0x7FFF: P.pop(a, None); continue
        vx = S(W(a + 0x1A)) + W(a + 0x18) / 65536; vy = S(W(a + 0x1E)) + W(a + 0x1C) / 65536; q = P.get(a)
        if q and q[0] == h and .05 < vy - q[2] < .2: C['%04X' % h][round(vx - q[1], 4)] += 1
        P[a] = (h, vx, vy)
for h, c in sorted(C.items()):
    if sum(c.values()) >= 20: print(sys.argv[1], h, '宙', sum(c.values()), 'f 横の加速', c.most_common(5))
