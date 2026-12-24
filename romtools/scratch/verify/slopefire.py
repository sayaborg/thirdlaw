# ヴァルケン・レイノスの実機：急な坂の途中で 60 f 立ち止まり、そこから撃たずに／撃ちながら上る速さ（px／f）を見る（検証 610 章）。使い方：python3 slopefire.py v|l 状態 坂の左 坂の右 [向き 1／-1]
import sys, os, warnings; warnings.filterwarnings('ignore'); sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from emu import Emu
g, st, x0, x1 = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); D = int(sys.argv[5]) if len(sys.argv) > 5 else 1; R = 'assets/original/romdata/states/'
e = Emu(g); fwd, back = ('RIGHT', 'LEFT') if D > 0 else ('LEFT', 'RIGHT')
if g == 'v':
    shoot, jump = 'Y', 'B'; P = R + st + '.bin'
    def pos(): r = e.ram()[0x7E0000]; W = lambda a: r[a] | r[a + 1] << 8; q = lambda v: v - 65536 if v > 32767 else v; return W(0x19CC) + q(W(0x14EC)), W(0x19CE) + q(W(0x14F0))
    def hold(): [e.data.memory.assign(0x7E0000 + a, '<u2', 100) for a in (0x14D4, 0x14FE)]
else:
    from leynos_watch import mem, w16, s32; shoot, jump = 'A', 'B'; P = R + 'leynos/' + st + '.bin'
    def pos(): m = mem(e); return w16(m, 0xF096) + s32(m, 0xB03C), w16(m, 0xF098) + s32(m, 0xB038)
    def hold(): e.data.memory.assign(0xFFB044, '>u2', 0x0F00)
for fire in (False, True):
    e.load(open(P, 'rb').read()); e.step([]); n = 0; last = None; stuck = 0; a = pos()
    mid = x0 + 16 if D > 0 else x1 - 16
    while n < 2500 and D * (pos()[0] - mid) < 0:
        hold(); p = pos()[0]; stuck = stuck + 1 if last is not None and abs(p - last) < 0.2 else 0; last = p
        e.step([fwd] + ([jump] if stuck > 6 and n % 40 < 25 else [])); n += 1
    q = pos()
    for f in range(60): hold(); e.step([])
    s = pos(); T = []; Z = [q, s]
    for f in range(60):
        if D * (pos()[0] - (x1 if D > 0 else x0)) >= 0: break
        hold(); e.step([fwd] + ([shoot] if fire and f % 12 < 8 else [])); T.append(pos()); len(T) % 12 == 0 and Z.append(pos())
    print(g, st, '撃ちながら' if fire else '撃たずに', '始め', a, '着いた f', n, q, '60 f 立つと', (round(s[0] - q[0], 1), round(s[1] - q[1], 1)), '上る', len(T), 'f で', (round(T[-1][0] - s[0], 1), round(T[-1][1] - s[1], 1)) if T else None, 'px／f', round(D * (T[-1][0] - s[0]) / len(T), 2) if T else None, '途中', Z)
