"""試作 584：試合 4 人目を倒したあと（逃げる間）も、銃と頭の上の砲（$060342B8）が撃ちつづけるかを実機で見る（実）。
  200 f 目に耐久を 0 にして、弾が出た f と記録の番号、出し入れの印 $0602F9D1、砲の物の処理、相手の段を書く。  python3 l2duel4fleegun.py f数 [状態]"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from saturn_emu import Sat
OT = 0x06018824; e = Sat(); e.run(2)
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
e.load(open('/home/claude/rom/saturn_save/' + (sys.argv[2] if len(sys.argv) > 2 else 'l2_duel_m3_r4.st'), 'rb').read()); e.run(1)
while e.peek16(0x06018A58) & 0x200:
    for _ in range(10): e.step(['START'])
    for _ in range(10): e.step([])
SH = (0x0603523C, 0x06035374, 0x06035380); on = {}; old = None; b = OT + 120 * 112
for f in range(int(sys.argv[1])):
    e.poke8(OT + 120 * 3 + 0x1C, 2); e.poke8(OT + 120 * 3 + 0x1D, 188)
    if f == 200: e.poke8(b + 0x1C, 0); e.poke8(b + 0x1D, 0)
    e.step([]); now = {}
    for k in range(4, 260):
        a = OT + 120 * k; h = L(a + 4)
        if h in SH: now[k] = e.peek8(a - 36 + 2)
    new = [now[k] for k in now if k not in on]; on = now
    hov = [k for k in range(4, 260) if 0x060342B8 <= L(OT + 120 * k + 4) < 0x060347B4]
    st = (hex(L(b)), bool(L(b + 4)), e.peek8(0x0602F9D1), [hex(L(OT + 120 * k + 4)) for k in hov])
    if new or st != old: print(f, '弾の記録', new, '段', st[0], '相手', st[1], '印', st[2], '砲', st[3])
    old = st
