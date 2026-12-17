"""検証 199：置き場の命令 −3（$06030D84：中心 $0602F954・958 に記録の ＋4・＋6 を足し、止めの印 $0602F9CE を 1）が実で何をするか（実）。
  毎 f、中心の横・縦（px、1024 ずらしを引く）と止めの印・区域の表の指す所 $0602F9D4 を見て、印が変わった f と、中心が 1 f に 32 px 以上跳んだ f を出す。
  python3 l2cmd3.py f数 状態…"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from saturn_emu import Sat
SAVE = '/home/claude/rom/saturn_save/'
e = Sat(); e.run(2)
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
s32 = lambda v: v - (1 << 32) if v >= 1 << 31 else v
N = int(sys.argv[1])
for st in sys.argv[2:]:
    e.load(open(SAVE + st, 'rb').read()); e.run(1); prev = None
    for f in range(N):
        e.poke8(0x060189A8, 700 >> 8); e.poke8(0x060189A9, 700 & 255)
        e.step(['RIGHT'] if f % 120 > 3 else ['RIGHT', 'B'])
        cx, cy, stp = s32(L(0x0602F954)) / 16 - 1024, s32(L(0x0602F958)) / 16 - 1024, e.peek8(0x0602F9CE)
        if prev is None or stp != prev[2] or abs(cx - prev[0]) >= 32 or abs(cy - prev[1]) >= 32 or f == N - 1:
            print(st, 'f', f, '中心 %.1f %.1f 止め %d 時計 %d' % (cx, cy, stp, e.peekL8(0x002FFC4C) if hasattr(e, 'peekL8') else 0))
        prev = (cx, cy, stp)
