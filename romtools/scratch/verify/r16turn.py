"""検証 219：R16（$060A1CA8、毎 f $060A1D58）の腕の向き r11＋12（物体 ＋14）が 1 f に変わる量の最大と、r10＋4（物体 −32）の値・難しさ（実）。
  python3 r16turn.py f数 状態…"""
import sys, collections; sys.path.insert(0, '/home/user/thirdlaw/romtools')
from saturn_emu import Sat
OT = 0x06018824; e = Sat(); e.run(2)
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2); s16 = lambda v: v - 65536 if v >= 32768 else v
for st in sys.argv[2:]:
    e.load(open('/home/claude/rom/saturn_save/' + st, 'rb').read()); e.run(1); prev = {}; C = collections.Counter(); r4 = {}
    for f in range(int(sys.argv[1])):
        e.poke8(0x060189A8, 700 >> 8); e.poke8(0x060189A9, 700 & 255); e.step([])
        for n in range(1, 113):
            a = OT + 120 * n
            if L(a + 4) != 0x060A1D58: continue
            g = s16(e.peek16(a + 8 + 12)); r4[n] = e.peek8(a - 36 + 4)
            if n in prev:
                d = (g - prev[n] + 512) % 1024 - 512 if abs(g - prev[n]) > 512 else g - prev[n]
                if d: C[abs(d)] += 1
            prev[n] = g
    print(st, '難しさ', e.peek8(0x002FFC00) if False else '', 'r10＋4', r4, '1 f の変わり（量: 回）', sorted(C.items())[-6:])
