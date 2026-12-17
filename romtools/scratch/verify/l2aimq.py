"""検証 195：レイノス2 の敵の弾（＋04＝$06035374／$06035380）の、出た f の向き r11＋12（1024 で 1 周）が 4 の倍数か（向きを出す $060207E6 → $060045C8 は 256 方向に切り捨て）を実で数える。
  python3 l2aimq.py 状態 f数"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from saturn_emu import Sat
from collections import Counter
OT = 0x06018824; SAVE = '/home/claude/rom/saturn_save/'
e = Sat(); e.run(2); e.load(open(SAVE + sys.argv[1], 'rb').read()); e.run(1)
L = lambda p: (e.peek16(p) << 16) | e.peek16(p + 2)
MOVES = {0x06035374, 0x06035380}
prev = {n: L(OT + 120 * n + 4) for n in range(113, 300)}; c = Counter(); ex = []
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8, 700 >> 8); e.poke8(0x060189A9, 700 & 255)
    e.step([])
    for n in range(113, 300):
        p = OT + 120 * n; w = L(p + 4)
        if w in MOVES and prev[n] not in MOVES:
            a = e.peek16(p + 8 + 12) & 1023; c[a % 4] += 1
            if a and len(ex) < 40: ex.append(a)
        prev[n] = w
print('向き mod 4 の数', dict(c), '0 でない例', ex, 'mod 8', Counter(x % 8 for x in ex))
