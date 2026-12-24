"""レイノス2：敵の弾の記録ごとに、弾の出た f に銃口の光（絵 70EA0・70F20）が描かれるかを数える（試作 540。実）。
  python3 romtools/leynos2_foe_light.py 状態の名前 … -> 記録の番号・弾の数・光った数・光の色・続いた f
状態の名前に ＋右・＋左（例 l2_begin_m6+RIGHT）を付けると、その向きを押し、40 f ごとに B（跳ぶ）も押して進みながら 900 f 数える。
画面の中の置き場は任務の画面の送りで変わるので、弾の所と光の所の差のうち一番多い物を、その状態の置き場のずれとする。自機の耐久は満たんに保つ"""
import sys, os, gzip, glob; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE]
from collections import defaultdict, Counter
from multiprocessing import Pool
import numpy as np
from saturn_emu import Sat
from leynos2_vdp1 import parse, cmds
ld = lambda n: gzip.open(glob.glob(os.path.join(HERE, '../assets/original/romdata/states/leynos2/**/%s.st.gz' % n), recursive=True)[0]).read()
OT, REC, MOVE = 0x06018824, 0x060390EC, {0x06035374, 0x06035380}   # 物の表、弾の記録、敵の弾の動きの処理
def watch(st, N=400):
    st, _, key = st.partition('+'); N = 900 if key else N; e = Sat(); e.run(2); e.load(ld(st)); e.run(1); L = lambda p: e.peek16(p) << 16 | e.peek16(p + 2); s16 = lambda v: v - 65536 if v >= 32768 else v
    prev = {n: L(OT + 120 * n + 4) for n in range(113, 300)}; Q = []; F = []
    for f in range(N):
        e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC); e.step([key] + ['B'] * (f % 40 < 25) if key else []); z = e.peek16(0x06018A14) / 256
        for n in range(113, 300):
            p = OT + 120 * n; w = L(p + 4)
            if w in MOVE and prev[n] not in MOVE: Q.append((f, (L(p) - REC) // 20, *((s16(e.peek16(p + k)) / 16 - 1024) * z for k in (0x20, 0x22))))
            prev[n] = w
        for c in cmds(parse(e.save())[0]):
            if c['src'] in (0x70EA0, 0x70F20): x, y = np.array(c['xy']).reshape(-1, 2).mean(0); F.append((f, c['src'], c['colr'], float(x), float(y)))
    return Q, F
if __name__ == '__main__':
    T = defaultdict(lambda: [0, 0, Counter(), Counter()])
    with Pool(4) as p: R = p.map(watch, sys.argv[1:], 1)
    for Q, F in R:
        A = [q for q in F if q[1] == 0x70EA0]; D = Counter((round((q[3] - x) / 6) * 6, round((q[4] - y) / 6) * 6) for f, r, x, y in Q for q in A if q[0] == f); o = D.most_common(1)[0][0] if D else (0, 0)
        for f, r, x, y in Q:
            t = T[r]; t[0] += 1; c = [q for q in A if D and q[0] in (f, f + 1) and abs(q[3] - x - o[0]) < 45 and abs(q[4] - y - o[1]) < 22]
            if not c: continue
            q = c[0]; n = 1; t[1] += 1; t[2]['%X' % q[2]] += 1
            while any(r[0] == q[0] + n and r[1] == 0x70F20 and abs(r[3] - q[3]) < 14 and abs(r[4] - q[4]) < 14 for r in F): n += 1
            t[3][n] += 1
    for r in sorted(T): print('記録', r, '弾', T[r][0], '光', T[r][1], '色', dict(T[r][2]), '続く f', dict(T[r][3]))
