"""検証 542：レイノスの立っている自機は、弾に当たると動くか（実）。python3 lyhitmove.py 状態 f数"""
import sys; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, s16, D
e = emu(); e.load(open(D + sys.argv[1] + '.bin', 'rb').read()); e.step([]); X = set(); V = set(); n = 0
for f in range(int(sys.argv[2])):
    e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 16); e.step([]); m = mem(e); X.add(s16(w16(m, 0xB03C)) + w16(m, 0xF096)); n += m[0xB044] < 16
print(sys.argv[1], '傷を受けた f', n, '自機の地図の横', min(X), max(X))
