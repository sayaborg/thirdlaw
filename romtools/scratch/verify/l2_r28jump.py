"""検証 141：任務 1 の地上の部隊 R28（物 12〜18）が跳ぶ時（段 $060AAB78 に入った f）の向きの印と横・縦の速さを記録する（実）。
  python3 l2_r28jump.py 状態 f数"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from saturn_emu import Sat
SAVE = '/home/claude/rom/saturn_save/'
e = Sat(); e.run(2); e.load(open(SAVE + sys.argv[1], 'rb').read()); e.run(1)
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
s16 = lambda v: v - 65536 if v >= 32768 else v
JUMP = 0x060AAB78; prev = {}; seen = 0
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8, 9000 >> 8); e.poke8(0x060189A9, 9000 & 255); e.step([])
    for n in range(12, 19):
        r = 0x06018800 + 120 * n; st = L(r + 36)
        if st and n not in prev: seen += 1
        if st == JUMP and prev.get(n) != JUMP:
            print(f, '物', n, '向きの印', e.peek8(r + 44 + 6) & 1, 'vx', s16(e.peek16(r + 44 + 8)), 'vy', s16(e.peek16(r + 44 + 10)))
        prev[n] = st
print('段のあった物', seen)
