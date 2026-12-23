"""検証 407：レイノス2。出ている敵の耐久を全部尽きさせながら進め、地形の窓 $060FB800（128×64 ます。左上 $0602F998・$0602F99C）の中で、同じ世界のますの値が変わる所を拾う。
使い方：python3 -W ignore romtools/scratch/verify/l2terrchange.py f数 倒す(1/0) 歩く(right/no) 状態.st.gz…"""
import sys, os, gzip; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(HERE, '..', '..')]
import numpy as np
from saturn_emu import Sat
N, KILL, GO = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]; e = Sat(); e.run(2); L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
def win():
    b = np.frombuffer(e.ram(), np.uint16, 0x2000, 0x100000 + 0xFB800); wx, wy = L(0x0602F998) // 16, L(0x0602F99C) // 16   # 1 語ずつ並びが入れかわっているので、16 ビットで読めばそのまま
    g = b.reshape(64, 128); return wx, wy, g[(wy + np.arange(64)) & 63][:, (wx + np.arange(128)) & 127].copy()
for p in sys.argv[4:]:
    e.load(gzip.open(p).read()); e.run(1); o = win(); ch = {}; died = {}; hits = 0
    if o[0] > 99999: print(os.path.basename(p), '遊びの中でない'); continue
    for f in range(N):
        e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 188)
        if KILL and f % 16 == 8:
            for n in range(9, 113):
                b = 0x06018800 + 120 * n; h = L(b + 40)
                if 0x06000000 < h < 0x06100000 and n >= 81 and 0 < e.peek16(b + 0x1C) < 0x8000: e.poke8(b + 0x1C, 0); e.poke8(b + 0x1D, 0); died['%X' % h] = f
        e.step((['RIGHT'] if GO == 'right' else []) + (['A'] if f % 120 in (60, 61) else []) + (['B'] if GO == 'right' and f % 90 < 40 else []))
        if f % 8 == 7:
            n = win(); dx, dy = n[0] - o[0], n[1] - o[1]
            if abs(dx) < 40 and abs(dy) < 20:
                M = 6; r0, r1 = max(M, M - dy), min(64 - M, 64 - M - dy); c0, c1 = max(M, M - dx), min(128 - M, 128 - M - dx)
                A, B = o[2][r0 + dy:r1 + dy, c0 + dx:c1 + dx], n[2][r0:r1, c0:c1]; d = np.argwhere(A != B)
                if len(d) > 1500: print('  ', os.path.basename(p), 'f', f, '窓の入れかえ', len(d))
                else:
                    for r, c in d: ch.setdefault((int(c) + c0 + n[0], int(r) + r0 + n[1]), [f, int(A[r, c]), 0])[2] = int(B[r, c])
            o = n
    v = [(k, q) for k, q in ch.items() if q[1] != q[2]]
    print(os.path.basename(p), '窓', o[0], o[1], '値が変わったます', len(v), ('横 %d〜%d 縦 %d〜%d f %d〜%d' % (min(k[0] for k, q in v) * 16, max(k[0] for k, q in v) * 16 + 16, min(k[1] for k, q in v) * 16, max(k[1] for k, q in v) * 16 + 16, min(q[0] for k, q in v), max(q[0] for k, q in v)), ['%04X→%04X' % (q[1], q[2]) for k, q in v[:6]]) if v else '', '倒した', list(died.items())[:12], flush=True)
