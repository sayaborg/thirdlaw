"""検証 582：レイノスで、同じ面の中の次の場面へ移った時（成功の旗 $B750 を書く）、黒くなる所・明るくなる所の明るさを 2 f ごとに出す。 python3 lysubin.py 状態 [f]"""
import sys; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, D
from PIL import Image
e = emu(); st = sys.argv[1]; N = int(sys.argv[2]) if len(sys.argv) > 2 else 700; e.load(open(D + st + '.bin', 'rb').read()); B = []; H = []; S = []
for f in range(N):
    m = mem(e); e.data.memory.assign(0xFFB044, '|u1', 90)
    if f == 5: e.data.memory.assign(0xFFB750, '|u1', 0); e.data.memory.assign(0xFFB751, '|u1', 1)
    H.append('%04X%04X' % (w16(m, 0x8000), w16(m, 0x8002))); g = e.em.get_screen(); B.append(float(g[::4, ::4].mean())); S.append(g[::2, ::2, :3].copy()); e.step(['A'] if f % 60 < 3 else [])
print(st, '係の移り', [(f, H[f]) for f in range(1, N) if H[f] != H[f - 1]][:14])
f = 1
while f < N:
    if B[f] >= 1.5 > B[f - 1]:
        print('  明るくなり始め f', f, [round(q) for q in B[f:f + 40:2]]); Image.fromarray(S[min(N - 1, f + 35)]).save('/tmp/sub_%s_%d.png' % (st, f)); f += 60
    f += 1
