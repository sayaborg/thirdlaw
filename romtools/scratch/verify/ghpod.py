# 特殊武器ワイアレスガンポッドを放し、動き・残る長さ・撃った弾を書く：python romtools/scratch/verify/ghpod.py [面。既定 1-3（敵が出る）]。40 f おきに押すので、同時に飛ぶ数も分かる
#  無人機の枠は $0A00・$0A40（＋16 横、＋1A 縦、＋24 残り、＋26・＋22 行く先）、弾は自機の弾の枠 $08C0〜
import sys, os; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')]
from ghplay import *; import gunhazard as H
g = H.Game(); e = g.e; hold = g.special(1, stage=sys.argv[1] if len(sys.argv) > 1 else '1-3'); hold(0); log = {}; left = []
for f in range(700):
    e.step(['A'] if f % 40 < 3 and f < 400 else []); w = e.ram()[WRAM]
    if f % 40 == 39: left.append(u(w, 0x1CAA))
    for a in range(0x8C0, 0xB00, 0x40):
        if u(w, a): log.setdefault(a, []).append((f, two(w, a + 0x16), two(w, a + 0x1A), round(two(w, a + 0x0D) / 256, 2), round(two(w, a + 0x11) / 256, 2), u(w, a + 0x24), two(w, a + 0x26), two(w, a + 0x22)))
print('弾倉（40 f おき）', left)
for a, v in sorted(log.items()): print('%04X f%d〜%d（f, 横, 縦, 横の速さ, 縦の速さ, 残り・威力, 行く先）' % (a, v[0][0], v[-1][0]), *v[:160:16])
