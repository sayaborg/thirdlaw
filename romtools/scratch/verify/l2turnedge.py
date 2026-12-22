"""検証 345：レイノス2 の「枠の外にいる時だけ自機の方を向く」物の境を、実機で 1 px まで測る（二分）。物に背を向けさせて置き、4 f のうちに向き直るか。
 python3 l2turnedge.py 状態 枠 縁(r1、10進・1/16 px)   出力：左右の境（画面の中心から）と、試作の式 l2see の値"""
import sys; sys.path[:0] = ['romtools']
from saturn_emu import Sat
st, n, r1 = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
e = Sat(); e.run(2); s = lambda v: v - 65536 if v > 32767 else v; O = 0x06018824 + 120 * n; B = open('/home/claude/rom/saturn_save/%s.st' % st, 'rb').read()
def w(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
from saturn_emu import *
def turned(D, sd):
    e.load(B); e.run(1); dy = e.peek16(0x060189AC + 2)
    e.poke8(O + 0xE, (e.peek8(O + 0xE) & 254) | (0 if sd > 0 else 1))
    for f in range(4): w(O + 0x20, int((1024 + sd * D) * 16)); w(O + 0x22, 1024 * 16); e.step([])
    return (e.peek8(O + 0xE) & 1) == (1 if sd > 0 else 0)
e.load(B); e.run(1); z, r3 = e.peek16(0x06018A14), e.peek16(0x06018A1A)
d = (r1 * z // 256) * r3 // 256; half = (320 * 16 * r3 // 256 - d) / 2 / 16
o = []
for sd in (1, -1):
    lo, hi = 60, 640
    if not turned(hi, sd): o.append(None); continue
    while hi - lo > 1:
        m = (lo + hi) // 2
        if turned(m, sd): hi = m
        else: lo = m
    o.append(hi)
print(st, n, '倍率', z, r3, '自機から右・左の境', o, '幅の半分', sum(o) / 2 if None not in o else None, '式', half)
