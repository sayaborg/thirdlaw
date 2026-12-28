# 計器の残弾の欄を測る：python romtools/scratch/verify/ghammo.py。残弾（主記憶 $1C8E 主武器、$1CAA 特殊武器）を書きかえ、数字の左の 3 本の線の長さ（px。下から）と色、数字の色を出す
import sys, os; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')]
from ghplay import *; import gunhazard as H
g = H.Game(); e = g.e; g.special(1)(1); at = e.save()
for name, a, x in (('主武器（最大 45）', 0x1C8E, 56), ('特殊武器（最大 40）', 0x1CAA, 176)):
    for n in (45, 40, 31, 30, 29, 21, 20, 16, 15, 14, 11, 10, 9, 8, 6, 5, 4, 3, 2, 1, 0):
        e.load(at); seen = {}
        for f in range(140):
            e.data.memory.assign(0x7E0000 + a, '<u2', n); e.step([])
            if f < 12: continue
            q = e.em.get_screen()[16:24].astype(int); L, D = q[:, x + 8:x + 40], q[:, x + 41:x + 64]
            green = (L[:, :, 1] > 200) & (L[:, :, 0] < 90); red = (L[:, :, 0] > 200) & (L[:, :, 1] < 90); k = (tuple(int(v) for v in green.sum(1)[::-1] if v), tuple(int(v) for v in red.sum(1)[::-1] if v), '数字' if (D[:, :, 0] > 200).any() else '数字なし')
            seen[k] = seen.get(k, 0) + 1
        print(name, n, *(f'緑{k[0]} 赤{k[1]} {k[2]}：{v} f' for k, v in seen.items()), flush=True)
