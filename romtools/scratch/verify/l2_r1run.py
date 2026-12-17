"""検証 143：レイノス2 の歩く機体 R1（$060A1D50）の段 $060A20CC（試作は「止まる」）の間の横の速さを数える（実）。
  python3 l2_r1run.py 状態 f数"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from saturn_emu import Sat
from collections import Counter
SAVE = '/home/claude/rom/saturn_save/'
e = Sat(); e.run(2); e.load(open(SAVE + sys.argv[1], 'rb').read()); e.run(1)
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
s16 = lambda v: v - 65536 if v >= 32768 else v
ST = {0x060A1FEC: '歩く', 0x060A20CC: '20CC', 0x060A21A4: '21A4', 0x060A2468: '撃つ', 0x060A2290: '走り跳ぶ', 0x060A25C8: '跳ぶ'}
c = Counter(); x0 = {}
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8, 9000 >> 8); e.poke8(0x060189A9, 9000 & 255); e.step([])
    for n in range(9, 113):
        r = 0x06018800 + 120 * n; st = L(r + 36)
        if L(0x06018824 + 120 * n + 4) not in (0x060A1E1C, 0x060A1EB0): continue   # R1 の動き
        if st in ST: c[(ST[st], abs(s16(e.peek16(r + 44 + 8))))] += 1
for k, v in sorted(c.items()): print(k, v)
