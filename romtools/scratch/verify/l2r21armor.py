"""検証 220：任務 6 の人型の機体 R21（$060A37A4。段 r10＋36＝物体 ＋0 が $060A37A4〜$060A4600）の装甲の番号（物体 ＋1E）が変わる f（実）。
  自機は右へ歩く。python3 l2r21armor.py 状態 f数"""
import sys; sys.path.insert(0, '/home/user/thirdlaw/romtools')
from saturn_emu import Sat
OT = 0x06018824; e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/' + sys.argv[1], 'rb').read()); e.run(1)
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2); prev = {}
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8, 9000 >> 8); e.poke8(0x060189A9, 9000 & 255); e.step(['RIGHT'])
    for k in range(4, 113):
        b = OT + 120 * k; st = L(b)
        if not (0x060A37A4 <= st < 0x060A4600): continue
        a = e.peek16(b + 0x1E)
        if prev.get(k) != a: print('f%d 物%d 段 %08X 装甲 %d 会話 %d' % (f, k, st, a, e.peek8(0x06018A58)))
        prev[k] = a
