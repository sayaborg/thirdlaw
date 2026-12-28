# 特殊武器を持たせて撃ち、弾の動きを測る：python romtools/scratch/verify/ghspecial.py <組 0〜3> [絵の出力先] [A を押す長さ f。既定 3]。1 組 4 種類（gunhazard.py の SPECIAL の順）。
#  持ち物は主記憶 $7E754F から（表の番号＋1）、残弾は $7E7555 から。デバッグ画面が面を読みこむ間に書くと、原作の用意の係（$C4:281A）がそのまま使う。X で持ち替え、A で撃つ
import sys, os; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')]
from ghplay import *; import gunhazard as H
grp = int(sys.argv[1]); out = sys.argv[2] if len(sys.argv) > 2 else None
g = H.Game(); e = g.e; e.load(g.menu)
for key, n in (('RIGHT', 3), ('DOWN', 5), ('RIGHT', H.STAGES.index('5-1'))):   # 機体は枠が 4 つのナイトマスター
    for _ in range(n): e.tap(key, 4, 6)
for f in range(430):
    e.step(['START'] if f < 6 else [])
    if 8 < f < 300:
        for i in range(4): e.data.memory.assign(0x7E0000 + 0x754F + i, '|u1', 1 + 5 * (4 * grp + i)); e.data.memory.assign(0x7E0000 + 0x7555 + 2 * i, '<u2', 40)
base = e.save()
for j in range(4):
    e.load(base)
    for f in range(12 * j + 20): e.step(['X'] if f < 12 * j and f % 12 < 4 else [])
    seen = {}; w = e.ram()[WRAM]; ammo = u(w, 0x1CAA)
    for f in range(200):
        e.step(['A'] if f < (3 if len(sys.argv) < 4 else int(sys.argv[3])) else []); w = e.ram()[WRAM]
        for a in range(0x880, 0xE00, 0x40):
            if u(w, a): seen.setdefault(a, []).append((f, two(w, a + 0x16), two(w, a + 0x1A), round(two(w, a + 0x0D) / 256, 2), round(two(w, a + 0x11) / 256, 2), u(w, a + 0x24)))
        if out and f == 12: e.shot(f'{out}/special{4 * grp + j}.png')
    print(H.SPECIAL[4 * grp + j], '残弾', ammo, '→', u(w, 0x1CAA))
    for a, v in seen.items(): print('  %04X f%d〜%d（横, 縦, 横の速さ, 縦の速さ, 威力）' % (a, v[0][0], v[-1][0]), *(v[min(k, len(v) - 1)][1:] for k in (0, 5, 20, 60, 999)))
