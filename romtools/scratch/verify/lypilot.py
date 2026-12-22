"""検証 353：レイノスの、操縦（$D46E）で動く物の操縦の種類（＋$15）が、出てから何 f で何に替わるかを集める。 python3 lypilot.py 状態 f"""
import sys, collections; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from leynos_watch import emu, mem, w16, D
r = open('/home/claude/rom/leynos/Juusou Kihei Leynos (Japan).md', 'rb').read()
S, F = sys.argv[1], int(sys.argv[2]); e = emu(); e.load(open(D + S + '.bin', 'rb').read())
def w(a, v): e.data.memory.assign(0xFF0000 + a, '>u2', v & 0xFFFF)
m = mem(e); HP = w16(m, 0xB044); T = {}; R = collections.Counter()
for f in range(F):
    w(0xF0BC, 0x200); w(0xB044, HP); e.step([]); m = mem(e)
    for a in range(0xB05C, 0xB710, 0x2C):
        h = w16(m, a); p = int(m[a + 0x15])
        if h == 0:
            if a in T: q = T.pop(a); R[(q[1], ' '.join(q[2]) + (' 終 %d' % (f - q[0])))] += 1
            continue
        if a not in T: T[a] = [f, '%X' % h, ['種類%d' % p], p]
        elif T[a][3] != p: T[a][2].append('%d f で%d' % (w16(m, a + 0x1A), p)); T[a][3] = p
for (h, t), n in sorted(R.items()):
    if t[:3] != '種類0' : print(S, h, t, '×%d' % n)
