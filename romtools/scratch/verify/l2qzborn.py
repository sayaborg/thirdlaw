# レイノス2 任務 7：QZ（芯 99・本体 100）が置かれる所と、始めの動き（検証 461 章）。使い方：python3 l2qzborn.py 状態 f数 [押すキー]
import sys; sys.path[:0] = ['romtools']
from saturn_emu import Sat
e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/%s.st' % sys.argv[1], 'rb').read()); e.run(1); N = int(sys.argv[2]); keys = [k for k in (sys.argv[3] if len(sys.argv) > 3 else '').split('+') if k]
s = lambda v: v - 65536 if v & 32768 else v; O = lambda n: 0x06018824 + 120 * n; P = lambda n, o: s(e.peek16(O(n) + o)) / 16; was = None
for f in range(N):
    st = '%08X' % (e.peek16(O(99) + 4) << 16 | e.peek16(O(99) + 6)), e.peek16(0x06018A58)
    if st != was or f % 30 == 0 or f < 3: print('f', f, '処理', st[0], '会話 %04X' % st[1], '時計', e.peekL16(0x002FFC4C), '芯は自機から %.1f %.1f' % (P(99, 0x20) - P(3, 0x20), P(99, 0x22) - P(3, 0x22)), '本体は %.1f %.1f' % (P(100, 0x20) - P(3, 0x20), P(100, 0x22) - P(3, 0x22)), '芯の速さ %.2f %.2f' % (P(99, 0x10), P(99, 0x12)), '自機の速さ %.2f %.2f' % (P(3, 0x10), P(3, 0x12)))
    was = st; e.poke8(O(3) + 0x1C, 3); e.poke8(O(3) + 0x1D, 0xE7); e.step(keys)
