"""検証 499：レイノスで、左・右を押し続けた時に自機が画面のどこで止まるか。使い方：python3 lyedge.py 状態 LEFT|RIGHT [f 900]
 出す値：カメラの横、自機の画面の横（$B03C）・縦、止まってからの長さ"""
import sys; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from leynos_watch import emu, mem, w16, D
S = lambda m, a: (lambda v: v - 65536 if v > 32767 else v)(w16(m, a))
st, key, N = sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 900
e = emu(); e.load(open(D + st + '.bin', 'rb').read()); m = mem(e); hp = w16(m, 0xB044)
lo, hi, last, n = 999, -999, None, 0
for f in range(N):
    e.data.memory.assign(0xFF0000 + 0xB044, '>u2', hp); e.step([key]); m = mem(e); q = (w16(m, 0xF096), S(m, 0xB03C)); lo, hi = min(lo, q[1]), max(hi, q[1])
    n = n + 1 if q == last else 0; last = q
print(st, key, 'カメラ', q[0], '画面の横', q[1], '縦', S(m, 0xB038), '地図の横', q[0] + q[1], '止まって', n, 'f 端', lo, hi)
