# 計器の耐久の欄を測る：python romtools/scratch/verify/ghhud.py [耐久…]。満タン 6000 の機体の耐久を書きかえ、数字の右の 3 本の線の長さ（px。下から）と色を出す。色が替わり続ける時は、黄と赤の f の数を並べる
import sys, os; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')]
from ghplay import *; import gunhazard as H
g = H.Game(); e = g.e; g.special(1)(1); at = e.save()
for hp in map(int, sys.argv[1:] or '5999 5667 5666 5500 5334 5333 5100 1501 1500 1499 1100 999 750 749 700 667 666 600 500 499 400 334 333 300 100 8 1'.split()):
    e.load(at); e.data.memory.assign(0x7E0E24, '<u2', hp); seen = {}
    for f in range(100):
        e.step([])
        if f < 36: continue
        q = e.em.get_screen()[8:15, 40:80].astype(int); lit = q[:, :, 0] > 150; k = tuple(int(v) for v in lit.sum(1)[::-1] if v), 'なし' if not lit.any() else '赤' if q[:, :, 1][lit].max() < 90 else '黄'
        seen[k] = seen.get(k, 0) + 1
    print(hp, *('%s %s：%d f' % (*k, n) for k, n in seen.items()))
