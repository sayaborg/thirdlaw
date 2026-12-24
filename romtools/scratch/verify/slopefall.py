# ヴァルケン・レイノスの実機：横を押したまま（ダッシュも）走り抜けた時の、30 f ごとの横と縦（検証 644 章。試作は slopefall_proto.js）。使い方：python3 slopefall.py v|l 状態 始めの横 right|left walk|dash [f 360]
import sys, warnings; warnings.filterwarnings('ignore'); sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from emu import Emu
g, st, X, d, how = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4].upper(), sys.argv[5]; N = int(sys.argv[6]) if len(sys.argv) > 6 else 360; e = Emu(g)
if g == 'v':
    def pos(): r = e.ram()[0x7E0000]; W = lambda a: int(r[a]) | int(r[a + 1]) << 8; q = lambda v: v - 65536 if v > 32767 else v; return W(0x19CC) + q(W(0x14EC)), W(0x19CE) + q(W(0x14F0))
    hold = lambda: [e.data.memory.assign(0x7E0000 + a, '<u2', 256) for a in (0x14D4, 0x14FE)]
else:
    from leynos_watch import mem, w16, s32
    def pos(): m = mem(e); return w16(m, 0xF096) + s32(m, 0xB03C), w16(m, 0xF098) + s32(m, 0xB038)
    hold = lambda: e.data.memory.assign(0xFFB044, '>u2', 0x0F00)
def step(k): hold(); e.step(k)
import os; R = 'assets/original/romdata/states/'; p = R + st + '.bin'; p = p if os.path.exists(p) else R + 'leynos/' + st + '.bin'
e.load(open(p, 'rb').read()); e.step([]); n = stuck = 0; last = None; w = 1 if pos()[0] < X else -1; print('状態の始め', '%.0f %.0f' % pos())
while (X - pos()[0]) * w > 0 and n < 6000:
    x = pos()[0]; stuck = stuck + 1 if last is not None and abs(x - last) < 0.2 else 0; last = x; step(['RIGHT' if w > 0 else 'LEFT'] + (['B'] if stuck > 6 and n % 60 < 40 else [])); n += 1
for f in range(60): step([])
T = []; k = [d] + (['A'] if how == 'dash' else [])
for f in range(N + 1):
    if f % 30 == 0: T.append('%.0f,%.0f' % pos())
    step(k)
print(g, st, d, how, ' '.join(T))
