"""検証 344：レイノス2 の敵の種類ごとに、物を自機の右・左に置き続け、向き（自機の方か）と、出た弾が自機の側へ飛ぶかを実機で数える。
 python3 l2sides.py 状態 枠 [横の差 px] [f]。出力：置いた側ごとの「自機を向いていた f の割合」「自機の側へ出た弾・反対へ出た弾」"""
import sys, math; sys.path[:0] = ['romtools', 'tools']
from saturn_emu import Sat
from l2kinds import KINDS
st, P = sys.argv[1], int(sys.argv[2]); D = int(sys.argv[3]) if len(sys.argv) > 3 else 170; F = int(sys.argv[4]) if len(sys.argv) > 4 else 420
import re; mi = re.search(r'_m(\d)', st); mi = int(mi[1]) if mi else 3
OT = 0x06018824; s = lambda v: v - 65536 if v > 32767 else v; M = (0x06035374, 0x06035380); e = Sat(); e.run(2); B = open('/home/claude/rom/saturn_save/%s.st' % st, 'rb').read(); O = OT + 120 * P
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
def w(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
R = []
for sd in (1, -1):   # sd：物が自機の右 1・左 -1
    e.load(B); e.run(1); h0 = L(O + 4); dy = s(e.peek16(O + 0x22)); dy = max(1024 * 16 - 60 * 16, min(1024 * 16 + 60 * 16, dy)); tow = n = 0; to = aw = 0; prev = {k: L(OT + 120 * k + 4) for k in range(113, 230)}; tr = []
    for f in range(F):
        w(0x060189A8, 700); w(O + 0x20, (1024 + sd * D) * 16); w(O + 0x22, dy); e.step([])
        if L(O + 4) >> 16 != 0x060A: break
        fc = e.peek8(O + 0x0E) & 1; n += 1; tow += fc == (sd > 0); tr.append(fc)
        for k in range(113, 230):
            h = L(OT + 120 * k + 4)
            if h in M and prev.get(k) not in M:
                x, y = s(e.peek16(OT + 120 * k + 0x20)) / 16 - 1024 - sd * D, (s(e.peek16(OT + 120 * k + 0x22)) - dy) / 16; vx = s(e.peek16(OT + 120 * k + 0x10))
                if abs(x) < 110 and abs(y) < 110 and vx: to, aw = to + (vx * sd < 0), aw + (vx * sd > 0)
            prev[k] = h
    R.append('%s %d px：向き %3d%%（%d f・返り %d 回）弾 %d／%d' % ('右' if sd > 0 else '左', D, 100 * tow // max(1, n), n, sum(a != b for a, b in zip(tr, tr[1:])), to, aw))
c = sorted((int(q[mi], 16), k) for k, q in KINDS.items() if mi in q); nm = [k for a, k in c if a <= (h0 & 0xFFFFFFF)]
print(st, P, '%X' % h0, nm[-1] if nm else '?', ' | '.join(R), flush=True)
