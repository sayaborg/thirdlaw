# 特殊武器を持たせて撃ち、弾の動きを測る：python romtools/scratch/verify/ghspecial.py <組 0〜3> [絵の出力先] [A を押す長さ f。既定 3]。1 組 4 種類（gunhazard.py の SPECIAL の順）。
#  始め方は gunhazard.py の Game.special。音は、効果音の頼み（主記憶 $1F00 が $18・$19）の番号と、出たフレーム
import sys, os; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')]
from ghplay import *; import gunhazard as H
grp = int(sys.argv[1]); out = sys.argv[2] if len(sys.argv) > 2 else None
g = H.Game(); e = g.e; hold = g.special(grp)
for j in range(4):
    hold(j)
    seen = {}; se = []; w = e.ram()[WRAM]; ammo = u(w, 0x1CAA)
    for f in range(200):
        e.step(['A'] if f < (3 if len(sys.argv) < 4 else int(sys.argv[3])) else []); w = e.ram()[WRAM]
        q = '%02X' % w[0x1F01]
        if w[0x1F00] in (0x18, 0x19) and w[0x1F01] and not (se and se[-1].endswith(q)): se.append('%d:%s' % (f, q))
        for a in range(0x880, 0xE00, 0x40):
            if u(w, a): seen.setdefault(a, []).append((f, two(w, a + 0x16), two(w, a + 0x1A), round(two(w, a + 0x0D) / 256, 2), round(two(w, a + 0x11) / 256, 2), u(w, a + 0x24)))
        if out and f == 12: e.shot(f'{out}/special{4 * grp + j}.png')
    print(H.SPECIAL[4 * grp + j], '残弾', ammo, '→', u(w, 0x1CAA), '音', ' '.join(se))
    for a, v in seen.items(): print('  %04X f%d〜%d（横, 縦, 横の速さ, 縦の速さ, 威力）' % (a, v[0][0], v[-1][0]), *(v[min(k, len(v) - 1)][1:] for k in (0, 5, 20, 60, 999)))
