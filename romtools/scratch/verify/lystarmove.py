# レイノス 3 面目：星が縦のカメラと一緒に動くかを、画面の明るい点のずれで測る（検証 410 章）。n f はなれた 2 枚の画面で、星（小さい明るい点）がいちばん重なる縦横のずれを探し、カメラの動きと並べる
# 使い方：python3 -W ignore romtools/scratch/verify/lystarmove.py [状態]
import sys; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
import numpy as np
from leynos_watch import emu, mem, w16, D
e = emu(); e.load(open(D + (sys.argv[1] if len(sys.argv) > 1 else 'st_auto3_EA56') + '.bin', 'rb').read()); old = None
def stars():
    a = np.array(e.em.get_screen()).astype(int).sum(2); n = sum(np.roll(a, s, (0, 1)) > 60 for s in ((0, 2), (0, -2), (2, 0), (-2, 0))); s = (a > 90) & (n == 0); s[:8] = s[176:] = False; return s
for f in range(900):
    e.data.memory.assign(0xFFB044, '>i2', 60)
    if f % 20 == 0:
        m = mem(e); c = w16(m, 0xF096), w16(m, 0xF098); s = stars()
        if old is not None and c != old[0]:
            r = max((int((np.roll(old[1], (-dy, -dx), (0, 1)) & s).sum()), dx, dy) for dx in range(-45, 46) for dy in range(-45, 46)); print('f', f, 'カメラの動き', c[0] - old[0][0], c[1] - old[0][1], '星のずれ', r[1:], '重なる星', r[0], '／', int(s.sum()))
        old = c, s
    e.step((['RIGHT'] if f % 600 < 360 else ['LEFT']) + (['UP', 'B'] if f % 300 < 150 else []) + (['A'] if f < 240 and f % 12 < 6 else []))
