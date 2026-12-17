"""検証 81：任務 1 の歩く機体の別種（動き $060A2C74）が誘導弾を出す f の、機体の r11＋14（絵の縦のずれ）と、誘導弾の位置（始め $06036454 の時と、動き $06036528 に移った時）を書く（実）。
  python3 l2_msl_y.py l2_boss_m1_go.st 3000"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from saturn_emu import Sat
SAVE = '/home/claude/rom/saturn_save/'; OT = 0x06018824
e = Sat(); e.run(2); e.load(open(SAVE + sys.argv[1], 'rb').read()); e.run(1)
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
s16 = lambda v: v - 65536 if v >= 32768 else v
P = lambda n: (s16(e.peek16(OT + 120 * n + 0x20)) / 16, s16(e.peek16(OT + 120 * n + 0x22)) / 16)
prev = {}
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8, 9000 >> 8); e.poke8(0x060189A9, 9000 & 255); e.step([])
    ws = [m for m in range(9, 120) if L(OT + 120 * m + 4) == 0x060A2C74]
    for n in range(9, 300):
        w = L(OT + 120 * n + 4)
        if w in (0x06036454, 0x06036528) and prev.get(n) not in (0x06036454, 0x06036528) and s16(e.peek16(OT + 120 * n - 20)) == 528 and ws:
            p = P(n); m = min(ws, key=lambda m: abs(P(m)[0] - p[0]) + abs(P(m)[1] - p[1])); q = P(m)
            print(f, '%08X' % w, '機体', m, 'ずれ', (p[0] - q[0], p[1] - q[1]), 'r11+14', s16(e.peek16(OT + 120 * m + 8 + 14)) / 16, '絵 %08X' % L(OT + 120 * m + 8 + 32), '考える %08X' % L(OT + 120 * m), '速さ機' , s16(e.peek16(OT + 120 * m + 0x10)) / 16, s16(e.peek16(OT + 120 * m + 0x12)) / 16, '速さ', s16(e.peek16(OT + 120 * n + 0x10)) / 16, s16(e.peek16(OT + 120 * n + 0x12)) / 16)
        prev[n] = w
