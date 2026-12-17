"""検証 196：レイノス2 の任務の始めにいる耐久 30000 の物（物の ＋1C）を並べる（実）。
  python3 l2hp30k.py 状態 [f数]  f数だけ進めながら、耐久 30000 の物の番号・＋04（動き）・＋00（考える）・位置を、初めて見た f に出す"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from saturn_emu import Sat
OT = 0x06018824; SAVE = '/home/claude/rom/saturn_save/'
e = Sat(); e.run(2); e.load(open(SAVE + sys.argv[1], 'rb').read()); e.run(1)
L = lambda p: (e.peek16(p) << 16) | e.peek16(p + 2); s16 = lambda v: v - 65536 if v >= 32768 else v
seen = {}
for f in range(int(sys.argv[2]) if len(sys.argv) > 2 else 600):
    e.step([])
    for n in range(1, 113):
        p = OT + 120 * n
        if L(p + 4) and e.peek16(p + 0x1C) >= 20000 and n not in seen:
            seen[n] = 1; print('f', f, '物', n, '耐久', e.peek16(p + 0x1C), '動き %08X 考える %08X' % (L(p + 4), L(p)), '位置', s16(e.peek16(p + 0x20)) // 16, s16(e.peek16(p + 0x22)) // 16)
print('数', len(seen))
