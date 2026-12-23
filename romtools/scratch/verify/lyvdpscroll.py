# レイノス：画面の部品（VDP）に入っている A 面・B 面の送りを、カメラと並べて出す（検証 410 章）。奥の面の送りの値 $8056・$8052 を使わない面（1〜3 面目）用
# 横は横送りの表（全体で 1 つの方式だけ）、縦は縦送りの記憶の先頭。どちらも「地図のどこが画面の左上か」に直した値（1024 で 1 周り）
# 使い方：python3 -W ignore romtools/scratch/verify/lyvdpscroll.py 状態[,状態…] [フレーム数] [間]
import sys; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from leynos_watch import emu, mem, w16, D
from mdgfx import parse, w16 as v16, V0
e = emu(); N, K = [int(a) for a in (sys.argv[2:4] + ['600', '60'][len(sys.argv) - 2:])]
for st in sys.argv[1].split(','):
    e.load(open(D + st + '.bin', 'rb').read()); print(st)
    for f in range(N):
        e.data.memory.assign(0xFFB044, '>i2', 60)
        if f % K == 0:
            m = mem(e); b = e.save(); P = parse(b); r = P['reg']; hb = (r[13] & 0x3F) << 10; q = V0 + 0x10080
            h = [(-v16(P, hb + i, True)) % 1024 for i in (0, 2)]; v = [(b[q + i] | b[q + i + 1] << 8) % 1024 for i in (0, 2)]
            print('  f', f, 'カメラ', w16(m, 0xF096), w16(m, 0xF098), 'A 面', h[0], v[0], 'B 面', h[1], v[1], 'カメラとの差 A', (h[0] - w16(m, 0xF096)) % 1024, (v[0] - w16(m, 0xF098)) % 1024, 'B', (h[1] - w16(m, 0xF096)) % 1024, (v[1] - w16(m, 0xF098)) % 1024, '方式', r[11] & 7)
        e.step((['RIGHT'] if f % 600 < 360 else ['LEFT']) + (['B'] if f % 150 < 90 else []) + (['UP'] if f % 300 < 100 else []) + (['A'] if f % 12 < 6 else []))
