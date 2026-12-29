# 特殊武器の撃つ間（A を押し続けて、残弾 $1CAA が減るフレームの間）：python romtools/scratch/verify/ghspgap.py <種類 0〜15（gunhazard.py の SPECIAL の順）>。段 1〜5。デバッグ画面の状態（熟練度 50%）
import sys, os; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')]
from ghplay import *; import gunhazard as H
k = int(sys.argv[1]); g = H.Game(); e = g.e; out = []
for lv in range(5):
    g.special(0, only=k, lv=lv)(0); n = u(e.ram()[WRAM], 0x1CAA); at = []
    for f in range(330):
        e.step(['A']); v = u(e.ram()[WRAM], 0x1CAA)
        if v < n: at.append(f)
        n = v
    out.append([b - a for a, b in zip(at, at[1:])][:8])
print(H.SPECIAL[k], out)
