# レイノス：奥の面の送り（$8056 横・$8052 縦）をカメラ（$F096・$F098）と並べて記録し、割合と足す px・時間での流れを出す（検証 410 章）
# 使い方：python3 -W ignore romtools/scratch/verify/lyfarscroll.py 状態[,状態…] [フレーム数]
import sys; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
import numpy as np
from leynos_watch import emu, mem, w16, s16, D
L = lambda m, a: w16(m, a) << 16 | w16(m, a + 2)
e = emu(); N = int(sys.argv[2]) if len(sys.argv) > 2 else 900
for st in sys.argv[1].split(','):
    e.load(open(D + st + '.bin', 'rb').read()); q = []
    for f in range(N):
        e.data.memory.assign(0xFFB044, '|u1', 16); m = mem(e)
        if f % 3 == 0: q.append((f, w16(m, 0xF096), w16(m, 0xF098), s16(w16(m, 0x8056)), s16(w16(m, 0x8052)), w16(m, 0x8086), L(m, 0x807A)))
        k = ['RIGHT'] if f % 600 < 360 else ['LEFT']; k += ['B'] if f % 150 < 90 else []; k += ['UP'] if f % 300 < 100 else []; e.step(k + (['A'] if f % 12 < 6 else []))
    q = np.array(q, float); print(st, '面の処理 %X' % L(mem(e), 0x8000), 'カメラ 横 %d〜%d 縦 %d〜%d' % (q[:, 1].min(), q[:, 1].max(), q[:, 2].min(), q[:, 2].max()), '印 $8086', sorted({int(v) for v in q[:, 5]}), '速さ $807A 最大 %.3f' % (q[:, 6].max() / 65536))
    for nm, c, x in (('横', 3, 1), ('縦', 4, 2)):
        v, a = q[:, c], q[:, x]
        if np.ptp(v) == 0: print('  ', nm, '一定 %d' % v[0]); continue
        A = np.stack([a, q[:, 0], np.ones(len(a))], 1) if np.ptp(a) > 8 else np.stack([q[:, 0], np.ones(len(a))], 1); s = np.linalg.lstsq(A, v, rcond=None)[0]; print('  ', nm, '%d〜%d' % (v.min(), v.max()), '［カメラの割合, 時計の割合, 足す px］' if len(s) == 3 else '［時計の割合, 足す px］', [round(float(i), 4) for i in s], '残り最大 %.1f' % abs(v - A @ s).max())
