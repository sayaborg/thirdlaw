"""検証 556：レイノス2 の自機の動作ごとに、生まれた物（枠 3〜299）を処理を選ばずに全部並べる。使い方：python3 l2actborn.py 状態"""
import sys, collections; sys.path[:0] = ['romtools/scratch/verify', 'romtools']
import leynos2_weapon_fire as W
e = W.e; B = 0x06018824; w = e.peek16; S = lambda v: v - 65536 if v > 32767 else v; L = lambda a: w(a) << 16 | w(a + 2); st = sys.argv[1]
A = {'何もしない': [], '歩く': [(5, 'RIGHT', 60)], '走る': [(5, 'RIGHT', 70), (8, 'R2', 60)], '短く跳ぶ': [(5, 'A', 3)], '長く噴く': [(5, 'A', 50)], '撃つ': [(5, 'B', 40)], '誘導弾': [(5, 'X', 4)], '盾': [(5, 'R', 40)], 'しゃがむ': [(5, 'DOWN', 40)], 'やられる': 'dead'}
Z = None
for n, P in A.items():
    W.load(st + '.st'); old = None; O = collections.OrderedDict()
    for f in range(130):
        if P == 'dead' and f == 5: e.poke8(0x060189A8, 0); e.poke8(0x060189A9, 0)
        e.step([k for t, k, l in P if t <= f < t + l] if P != 'dead' else []); c = {i: L(B + 120 * i + 4) for i in range(4, 300)}
        if old:
            for i in c:
                if c[i] and not old[i]: O.setdefault('%08X' % c[i], []).append((f, S(w(B + 120 * i + 0x20)) - S(w(B + 120 * 3 + 0x20)), S(w(B + 120 * i + 0x22)) - S(w(B + 120 * 3 + 0x22))))
        old = c
    if Z is None: Z = O; print(st, n, {k: len(v) for k, v in O.items()}); continue
    print(' ', n, {k: (len(v), v[:4]) for k, v in O.items() if k not in Z or len(v) > len(Z[k])}, flush=True)
