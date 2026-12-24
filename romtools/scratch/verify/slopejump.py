# レイノスの実機：坂の途中で跳び、坂へ着地した時の動き（検証 618 章）。使い方：python3 slopejump.py 状態 地図の横[,…]
#  歩いて（つかえたら跳んで）その横まで行き、60 f 立ってから、4 通りの跳び方をする。jump を 44 f 押す
import sys, warnings; warnings.filterwarnings('ignore'); sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from emu import Emu
from leynos_watch import mem, w16, s32
e = Emu('l'); st = sys.argv[1]
def pos(): m = mem(e); return w16(m, 0xF096) + s32(m, 0xB03C), w16(m, 0xF098) + s32(m, 0xB038)
def step(k): e.data.memory.assign(0xFFB044, '>u2', 0x0F00); e.step(k)
e.load(open('assets/original/romdata/states/leynos/' + st + '.bin', 'rb').read()); e.step([])
def go(X):
    n = stuck = 0; last = None
    while pos()[0] < X and n < 4000:
        p = pos()[0]; stuck = stuck + 1 if last is not None and abs(p - last) < 0.2 else 0; last = p
        step(['RIGHT'] + (['B'] if stuck > 6 and n % 40 < 25 else [])); n += 1
    for f in range(90): step([])
for X in map(int, sys.argv[2].split(',')):
    go(X); S = e.save(); a = pos()
    for nm, held in (('真上', []), ('右を押して', ['RIGHT']), ('左を押して', ['LEFT'])):
        e.load(S); e.step([]); T = []
        for f in range(200): step((['B'] if f < 44 else []) + (held if f < 40 else [])); T.append(pos())
        up = min(range(200), key=lambda i: T[i][1]); end = T[-1]
        land = next((i for i in range(up, 199) if i > up + 6 and T[i + 1][1] - T[i][1] < T[i][1] - T[i - 1][1] - 0.4), None); still = next(i for i in range(200) if all(abs(T[j][0] - end[0]) < 0.6 and abs(T[j][1] - end[1]) < 0.6 for j in range(i, 200)))
        print(st, '横', round(a[0]), '縦', round(a[1]), nm, '跳んだ高さ', round(a[1] - T[up][1], 1), '頂点 f', up, '着いた f', land, 'その時の横', round(T[land][0] - a[0], 1) if land else None, '止まった f', still, '終わり', round(end[0] - a[0], 1), round(end[1] - a[1], 1), flush=True)
    e.load(S)
