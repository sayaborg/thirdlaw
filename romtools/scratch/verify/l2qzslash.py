"""検証 326：QZ の突進のあとの切りつけを、当たる所と傷で調べる（実）。l2_play_m7_3000 から何も押さず 1690 f ごろの突進の終わりを使う。
  python3 l2qzslash.py [縦のずれ px …]   突進に入ったら QZ の縦を「自機＋ずれ」に毎 f 置く。自機の耐久は 30000 にして減りを見る"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from saturn_emu import Sat
e = Sat(); e.run(2); OT = 0x06018824; b = OT + 120 * 99; me = OT + 360
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
s16 = lambda v: v - 65536 if v >= 32768 else v
def w(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
e.load(open('/home/claude/rom/saturn_save/l2_play_m7_3000.st', 'rb').read()); e.run(1)
for f in range(3000):
    w(me + 0x1C, 700); e.step([])
    if L(b) == 0x060A0928: break
s0 = e.save(); print('突進に入った f', f)
for D in [int(a) for a in sys.argv[1:]] or [0]:
    e.load(s0); e.step([]); out = []; end = None; old = set(); w(me + 0x1C, 30000)
    for f in range(260):
        if L(b) == 0x060A0928: w(b + 0x22, s16(e.peek16(me + 0x22)) + D * 16 & 0xFFFF)
        a = s16(e.peek16(me + 0x1C)); st = L(b); pre = {n: L(OT + 120 * n + 4) for n in range(113, 200)}; e.step([]); n = s16(e.peek16(me + 0x1C))
        if st == 0x060A0928 and L(b) == 0x060A0A24:
            end = f; dx, dy = ((s16(e.peek16(b + o)) - s16(e.peek16(me + o))) / 16 for o in (0x20, 0x22))
            new = [(k, '%08X' % L(OT + 120 * k + 4), '%08X' % L(OT + 120 * k), 'こま', e.peek8(OT + 120 * k + 8), [s16(e.peek16(OT + 120 * k + o)) for o in (0x10, 0x12, 0x14, 0x1C, 0x1E, 0x20, 0x22)]) for k in pre if L(OT + 120 * k + 4) not in (0, pre[k])]
            print('ずれ', D, '切りつけの始め f', f, 'QZ − 自機', dx, dy, '出た物', new)
        if n < a and end is not None: out.append((f - end, a - n))
    print('   減り（切りつけの始めからの f, 量）', out)
