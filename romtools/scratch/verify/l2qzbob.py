# レイノス2 任務 7：QZ の芯の縦の揺れ（$06032CD4、位相 ＋3・3 回ずらし）が、段ごとに位置へ足されているか（検証 461 章）。段ごとに、1 f に動いた縦の px の幅を書く。使い方：python3 l2qzbob.py 状態 f数
import sys, collections; sys.path[:0] = ['romtools']
from saturn_emu import Sat
e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/%s.st' % sys.argv[1], 'rb').read()); e.run(1); s = lambda v: v - 65536 if v & 32768 else v; O = lambda n: 0x06018824 + 120 * n; c = O(99); W = lambda a: s(e.peek16(a))
R = collections.defaultdict(collections.Counter); was = None; lo = hi = None
for f in range(int(sys.argv[2])):
    y, st = W(c + 0x22), '%08X' % (e.peek16(c) << 16 | e.peek16(c + 2))
    d = (y - W(O(3) + 0x22)) / 16; lo = d if lo is None else min(lo, d); hi = d if hi is None else max(hi, d)
    if was and was[0] != st: print('f', f, '段', was[0], '→', st, '芯は自機から %.0f %.0f' % (W(c + 0x20) / 16 - W(O(3) + 0x20) / 16, d), '時計', e.peekL16(0x002FFC4C))
    if was: R[was[0]][y - was[1]] += 1
    was = st, y; e.poke8(O(3) + 0x1C, 3); e.poke8(O(3) + 0x1D, 0xE7); e.step([])
print('縦の差の幅 %.0f〜%.0f' % (lo, hi))
for k, v in R.items(): t = sorted(v.elements()); print(k, len(t), 'f', '1 f の縦 %.2f〜%.2f px' % (t[0] / 16, t[-1] / 16))
