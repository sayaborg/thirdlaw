"""検証 142：任務 6 の艇 R31（動き $060AE860）が出てから撃つまでの拍（物の数え r10＋15 と f）を記録する（実）。
  python3 l2_r31shot.py 状態 f数"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from saturn_emu import Sat
SAVE = '/home/claude/rom/saturn_save/'; OT = 0x06018824; MV = 0x060AE860; FIRE = 0x060AE91C
e = Sat(); e.run(2); e.load(open(SAVE + sys.argv[1], 'rb').read()); e.run(1)
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
born = {}; prev = {}
for n in range(9, 113):
    if L(OT + 120 * n + 4) == MV: born[n] = None   # 始めからいる物は数えない
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8, 9000 >> 8); e.poke8(0x060189A9, 9000 & 255); e.step([])
    for n in range(9, 113):
        r = 0x06018800 + 120 * n
        if L(OT + 120 * n + 4) != MV: born.pop(n, None); prev.pop(n, None); continue
        if n not in born: born[n] = (f, e.peek8(r + 15)); print(f, '物', n, '出た 数え', e.peek8(r + 15), '銃 %08X' % L(r + 28))
        g = L(r + 28)
        if prev.get(n) == FIRE and g != FIRE and born[n]:
            print(f, '物', n, '撃った 出てから f', f - born[n][0], '数え', e.peek8(r + 15), '（出た時', born[n][1], '）')
        prev[n] = g
