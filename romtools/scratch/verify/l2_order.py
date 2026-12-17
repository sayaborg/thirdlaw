"""検証 139：任務 1・2・4 の味方の機体（物 9〜11）の指図 r10＋0 が 0 でなくなる時を探す（実）。
  python3 l2_order.py 状態 f数"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from saturn_emu import Sat
SAVE = '/home/claude/rom/saturn_save/'; OT = 0x06018824
e = Sat(); e.run(2); e.load(open(SAVE + sys.argv[1], 'rb').read()); e.run(1)
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
prev = {}
for n in range(9, 12): r = 0x06018800 + 120 * n; print('始め 物', n, '+04 %08X' % L(OT + 120 * n + 4), 'r10+0', e.peek8(r), 'r10+1', e.peek8(r + 1), '段 %08X' % L(r + 36))
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8, 9000 >> 8); e.poke8(0x060189A9, 9000 & 255); e.step([])
    for n in range(9, 12):
        r = 0x06018800 + 120 * n; v = (e.peek8(r), e.peek8(r + 1), L(OT + 120 * n + 4))
        if prev.get(n) != v: print(f, '物', n, 'r10+0', v[0], 'r10+1', v[1], '+04 %08X' % v[2], '段 %08X' % L(r + 36), '会話', e.peek8(0x06018A58)); prev[n] = v
