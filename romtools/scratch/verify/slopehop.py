# レイノスの実機：坂を歩きながら短く跳んだ時の高さ px（検証 642 章。試作は slopehop_stage.js）。使い方：python3 slopehop.py 状態 始めの横 right|left 押す横[,…] [押す f 数 10]
#  始めの横まで行って 90 f 立ち、そこから歩き、押す横に着いた f から、歩いたまま跳ぶを 10 f 押す。高さは、上がり始めた f の前の縦から頂点まで。傾きは跳ぶ前の 8 f の、縦の変わり ÷ 横の変わり（上りが正）
import sys, warnings; warnings.filterwarnings('ignore'); sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from emu import Emu
from leynos_watch import mem, w16, s32
e = Emu('l'); st = sys.argv[1]; HO = int(sys.argv[5]) if len(sys.argv) > 5 else 10
def pos(): m = mem(e); return w16(m, 0xF096) + s32(m, 0xB03C), w16(m, 0xF098) + s32(m, 0xB038)
def step(k): e.data.memory.assign(0xFFB044, '>u2', 0x0F00); e.step(k)
e.load(open('assets/original/romdata/states/leynos/' + st + '.bin', 'rb').read()); e.step([])
def go(X):
    n = stuck = 0; last = None
    while pos()[0] < X and n < 4000:
        p = pos()[0]; stuck = stuck + 1 if last is not None and abs(p - last) < 0.2 else 0; last = p
        step(['RIGHT'] + (['B'] if stuck > 6 and n % 40 < 25 else [])); n += 1
    for f in range(90): step([])
X, d = int(sys.argv[2]), sys.argv[3].upper(); go(X); S = e.save()
for q in map(int, sys.argv[4].split(',')):
    e.load(S); e.step([]); T = [pos()]
    while (T[-1][0] - q) * (1 if d == 'RIGHT' else -1) < 0 and len(T) < 400: step([d]); T.append(pos())
    g = (T[-9][1] - T[-1][1]) / max(0.01, abs(T[-1][0] - T[-9][0])) if len(T) > 9 else 0; J = [pos()]
    for f in range(150): step([d] + (['B'] if f < HO else [])); J.append(pos())
    k = next((i for i in range(1, 60) if J[i - 1][1] - J[i][1] > 2.6), None); h = '跳ばない'
    if k is not None:
        i = k
        while i < 150 and J[i][1] <= J[i - 1][1]: i += 1
        h = '高さ %.0f  押してから %d f' % (J[k - 1][1] - J[i - 1][1], k)
    print(st, '横 %d 縦 %d' % T[-1], d, '傾き %.2f' % g, h, flush=True)
