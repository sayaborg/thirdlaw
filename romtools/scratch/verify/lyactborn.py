# レイノス：自機の動作ごとに、生まれた物を処理を選ばずに全部並べる（検証 556。ヴァルケンは vactborn.py）。使い方：python3 lyactborn.py 状態 [f 数]
import sys, collections; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, D
e = emu(); b0 = open(D + sys.argv[1] + '.bin', 'rb').read(); s = lambda v: v - 65536 if v > 32767 else v
A = {'何もしない': [], '歩く': [(5, 'RIGHT', 60)], '走る': [(5, 'RIGHT', 1), (8, 'RIGHT', 60)], '走って逆を押す': [(5, 'RIGHT', 1), (8, 'RIGHT', 40), (49, 'LEFT', 30)], '短く跳ぶ': [(5, 'B', 3)], '長く噴く': [(5, 'B', 60)], '撃つ': [(5, 'A', 40)], '持ちかえ（C）': [(5, 'C', 3)], 'しゃがむ': [(5, 'DOWN', 40)], 'やられる': 'dead'}
B = None
for n, P in A.items():
    e.load(b0); old = None; O = collections.OrderedDict()
    for f in range(int(sys.argv[2]) if len(sys.argv) > 2 else 130):
        if P != 'dead' or f < 5: e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 16)
        elif f == 5: e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 0)
        e.step([k for t, k, l in P if t <= f < t + l] if P != 'dead' else []); m = mem(e); u = lambda a: w16(m, a) & 0xFFFF
        c = {a: u(a) for a in list(range(0xA950, 0xB030, 0x2C)) + list(range(0xB1E8, 0xB710, 0x2C))}
        if old:
            for a in c:
                if c[a] and c[a] != old[a] and not old[a]: O.setdefault('%04X' % c[a], []).append((f, s(u(a + 12)) - s(u(0xB00C)), s(u(a + 8)) - s(u(0xB008))))
        old = c
    if B is None: B = O; print(sys.argv[1], n, {k: len(v) for k, v in O.items()}); continue
    print(' ', n, {k: (len(v), v[:4]) for k, v in O.items() if k not in B or len(v) > len(B[k])}, flush=True)
