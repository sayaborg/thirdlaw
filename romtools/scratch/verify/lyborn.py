# レイノス：親の処理の物が居る間に、子の処理の物が出た f の、親からの位置（px。縦は下が＋）を実機で書く（検証 453 章）。使い方：python3 -W ignore lyborn.py 状態 親 子 f
import sys; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, D
e = emu(); e.load(open(D + sys.argv[1] + '.bin', 'rb').read()); P, C = int(sys.argv[2], 16), int(sys.argv[3], 16); s = lambda v: v - 65536 if v > 32767 else v; old = set()
for f in range(int(sys.argv[4])):
    e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 16); m = mem(e); txt = w16(m, 0xDA1A) | w16(m, 0xDA1C); e.step(['A'] if txt and f % 16 < 3 else []); m = mem(e); u = lambda a: w16(m, a) & 0xFFFF
    S = range(0xB3A0, 0xB558, 0x2C); now = {a for a in S if u(a) == C}
    for a in now - old:
        for p in S:
            if u(p) == P: print('f', f, '親 横 %d 縦 %d ＋17 %d' % (s(u(p + 12)), s(u(p + 8)), u(p + 0x16) & 255), '子の差 横', s(u(a + 12)) - s(u(p + 12)), '縦', s(u(a + 8)) - s(u(p + 8)))
    old = now
