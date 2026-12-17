"""検証 197：レイノス2 の画面の倍率の目標 $060202F8（演出 $06032918 が 576・128・256 を書く）と、そのそばの語 $060202F0・$060202F4、印 $060FB7FE を、状態ごとに変わった f だけ出す（実）。
  python3 l2zoom.py f数 状態…"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from saturn_emu import Sat
SAVE = '/home/claude/rom/saturn_save/'
e = Sat(); e.run(2)
N = int(sys.argv[1])
for st in sys.argv[2:]:
    e.load(open(SAVE + st, 'rb').read()); e.run(1); prev = None
    for f in range(N):
        e.poke8(0x060189A8, 700 >> 8); e.poke8(0x060189A9, 700 & 255)
        e.step([] if f % 120 > 3 else ['B'])
        v = (e.peek16(0x060202F0), e.peek16(0x060202F2), e.peek16(0x060202F4), e.peek16(0x060202F6), e.peek16(0x060202F8), e.peek8(0x060FB7FE))
        if v != prev and (prev is None or v[4] != prev[4] or v[5] != prev[5]): print(st, 'f', f, 'F0〜F6 %d %d %d %d 目標 F8 %d 印 %02X' % v)
        prev = v
