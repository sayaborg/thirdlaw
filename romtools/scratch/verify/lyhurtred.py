# レイノス：自機が傷を受けた時に、画面のどこの色が何 f 替わるか（検証 482 章）。使い方：python3 romtools/scratch/verify/lyhurtred.py 状態…
# 同じ状態から「耐久 $B044 を 1 減らす」と「減らさない」を動かし、画面の違う点の数と範囲、色の写し $FA00 の印 $B770、自機のまわり（±20 px）の違う点を毎 f 出す
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
import numpy as np
from leynos_watch import emu, mem, w16, s16, D
e = emu()
def run(st, hit):
    e.load(st); o = []
    for f in range(16):
        if f == hit: e.data.memory.assign(0xFF0000 + 0xB044, '|u1', int(mem(e)[0xB044]) - 1)
        e.step([]); m = mem(e); o.append((np.array(e.em.get_screen()).astype(int).copy(), w16(m, 0xB770), s16(w16(m, 0xB03C)), s16(w16(m, 0xB038))))
    return o
for name in sys.argv[1:]:
    st = open(D + name + '.bin', 'rb').read(); a, b = run(st, None), run(st, 8)
    for f, (p, q) in enumerate(zip(a, b)):
        d = np.abs(p[0] - q[0]).sum(2) > 0
        if d.any(): y, x = np.where(d); X, Y = q[2], q[3]; print(name, 'f', f, '違う点', int(d.sum()), '範囲', (int(x.min()), int(y.min()), int(x.max()), int(y.max())), '印 $B770', q[1], '自機のまわりの違う点', int(d[max(0, Y - 20):Y + 20, max(0, X - 20):X + 20].sum()))
