# ヴァルケン：奥の景色の面（BG2）の送りを、行ごとの帯に分けて測り、カメラ・時計への割合を出す（検証 410 章）
#  帯は面の送り $01C4・$01C6 と、行ごとの表 $1EC6〜（数、[画面の行, 横, 縦, …] 10 バイトずつ。使うのは $01A8 が 0 でない時）。カメラは $01C0・$01C2、通しは $19CC・$19CE
# 使い方：python3 -W ignore romtools/scratch/verify/vfarscroll.py 状態[,状態…] [フレーム数]
import sys; sys.path[:0] = ['romtools']
import numpy as np
from emu import Emu
e = Emu('v'); N = int(sys.argv[2]) if len(sys.argv) > 2 else 1500; u = lambda r, a: int(r[a]) | int(r[a + 1]) << 8; S = lambda v: v - 65536 if v > 32767 else v
for st in sys.argv[1].split(','):
    e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); e.run(1); rows = {}; top = last = 0
    for f in range(N):
        e.data.memory.assign(0x7E14D4, '<u2', 232); r = np.frombuffer(bytes(e.ram()[0x7E0000]), np.uint8)
        c = [S(u(r, a)) for a in (0x1C0, 0x1C2, 0x19CC, 0x19CE)]; B = [(0, S(u(r, 0x1C4)), S(u(r, 0x1C6)))] + ([tuple(S(u(r, 0x1ECA + 10 * k + 2 * j)) for j in range(3)) for k in range(min(8, u(r, 0x1EC6)))] if u(r, 0x1A8) else [])
        if f % 3 == 0: rows.setdefault((u(r, 0x19D0) & 255, len(B)), []).append((f, *c, *[v for b in B for v in b]))
        if c[2] > top + 2: top, last = c[2], f
        s = f - last; k = ['RIGHT'] if s < 200 or s % 400 > 200 else ['LEFT']; e.step(k + (['B'] if f % 120 < 80 else []))
    for (sc, n), q in rows.items():
        q = np.array(q, float)
        if len(q) < 12: continue
        rg = lambda a: '%d〜%d' % (a.min(), a.max()); print(st, '場面', sc, '帯', n, '点', len(q), 'カメラ横', rg(q[:, 1]), '縦', rg(q[:, 2]), '通し', rg(q[:, 3]), rg(q[:, 4]))
        for k in range(n):
            out = []
            for j, nm in ((1, '横'), (2, '縦')):
                v = q[:, 5 + 3 * k + j]; best = None
                if np.ptp(v) == 0: out.append('%s 一定 %d' % (nm, v[0])); continue
                for name, col in (('カメラ横', 1), ('カメラ縦', 2), ('通し横', 3), ('時計', 0)):
                    x = q[:, col]
                    if np.ptp(x) < 8: continue
                    a, b = np.polyfit(x, v, 1); err = float(np.abs(v - a * x - b).max())
                    if best is None or err < best[0]: best = (err, name, a, b)
                out.append('%s %s〔%s×%.4f%+.1f 残り最大 %.1f〕' % (nm, rg(v), best[1], best[2], best[3], best[0]) if best else '%s %s' % (nm, rg(v)))
            y = q[:, 5 + 3 * k]; print('   行', rg(y) if np.ptp(y) else int(y[0]), ' '.join(out))
