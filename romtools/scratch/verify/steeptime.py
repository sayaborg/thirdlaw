# レイノスの実機：右へ歩き続けて急な坂（傾き 2 を含む）を越える時間。使い方：python3 steeptime.py 状態 始め:終わり[,…]   始めの横の 160 px 手前まで跳びながら、そこからは歩いて行き、60 f 立ってから右だけを押す。
#  出す値：始め → 終わりの f、その間に 10 f ごとに居た (横, 縦)。試作は steeptime_proto.js
import sys, warnings; warnings.filterwarnings('ignore'); sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from emu import Emu; from leynos_watch import mem, w16, s32
st, Q = sys.argv[1], [tuple(map(int, q.split(':'))) for q in sys.argv[2].split(',')]; e = Emu('l'); e.load(open('assets/original/romdata/states/leynos/' + st + '.bin', 'rb').read())
def pos(): m = mem(e); return w16(m, 0xF096) + s32(m, 0xB03C), w16(m, 0xF098) + s32(m, 0xB038)
def step(k): e.data.memory.assign(0xFFB044, '>u2', 0x0F00); e.step(k)
for a, b in Q:
    n = 0
    while pos()[0] < a and n < 6000: step(['RIGHT'] + (['B'] if a - pos()[0] > 160 and n % 60 < 30 else [])); n += 1
    for f in range(60): step([])
    n, P = 0, [pos()]
    while pos()[0] < b and n < 900:
        step(['RIGHT']); n += 1
        if n % 10 == 0: P.append(pos())
    print(st, f'{P[0][0]:.0f} → {b}', n, 'f', ' '.join('%.0f:%.0f' % p for p in P[:40]), flush=True)
