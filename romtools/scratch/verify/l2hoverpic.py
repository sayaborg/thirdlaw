# レイノス2：試合 4 人目が浮く段（$060A6430）で、横の速さ・自機の側をこちらで決めた時に、脚の絵がどれになるか（検証 489 章）。使い方：python3 l2hoverpic.py
# 状態 l2_d4go を 177 f 進め（浮く段に入った所）、数え r10＋16 を保ち、毎 f 横の速さを書いて 14 f 後の脚の絵・顔の印（＋0x0E のビット 0）・胴の絵の左右を読む。物の位置は、毎 f 始めの所へ戻す。向きは印 ＋0x0E のビット 0 を書いて 2 通り（自機の側を向き直すので、向きは出た値を見る）
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
from saturn_emu import Sat
from leynos2_vdp1 import parse, cmds
O = 0x06018824 + 120 * 112; LEG = (0x36FA0, 0x36960, 0x373A0, 0x381E0, 0x379E0); e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_d4go.st', 'rb').read())
def w16(a, v): v &= 65535; e.poke8(a, v >> 8); e.poke8(a + 1, v & 255)
def hold(): e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC)
for f in range(177): hold(); e.step([])
print('段 %04X' % e.peek16(O + 2)); s0 = e.save(); P = e.peek16(O + 0x20), e.peek16(O + 0x22); print('自機から', (P[0] - 0x4000) / 16, (P[1] - 0x4000) / 16)
for side, X in (('そのまま', P[0]), ('横を反対', 0x8000 - P[0])):
    for v in (-6, -3, -1.5, -1, -.5, 0, .5, 1, 1.5, 3, 6):
        e.load(s0); out = []
        for f in range(70):
            hold(); w16(O - 36 + 16, 200); w16(O + 0x20, X); w16(O + 0x22, P[1]); w16(O + 0x10, int(v * 16)); w16(O + 0x12, 0); e.step([])
            if f % 7 == 6: out.append(' '.join('%X%s' % (c['src'], '左' if c['xy'][1][0] < c['xy'][0][0] else '右') for c in cmds(parse(e.save())[0]) if c['src'] in LEG))
        print('置く所', side, '横の速さ', v, '顔', e.peek8(O + 0x0E) & 1, '段 %04X' % e.peek16(O + 2), '脚', ' → '.join(x for i, x in enumerate(out) if i == 0 or x != out[i - 1]))
