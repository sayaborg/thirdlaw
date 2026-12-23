# レイノス2：地図の灯りの色が、任務の f の数え M のどこで替わるか（検証 493 章）。使い方：python3 l2lampphase.py 状態の名前 …
# M は、毎 f 1 ずつ進む語が 2 つ並ぶ所（$0601FDA8・$0601FDAA など。係の枠なので任務で番地が変わる）。任務の始めの状態で 0、会話の間は止まる。
# 灯りごとに、色を f でなく M で並べ、1 周りの長さと、一番明るい色（赤＋緑＋青）から順に、始まる M（1 周りで割った余り）と続く M を出す。どの状態でも同じなら、拍子は M だけで決まる
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
import numpy as np
from saturn_emu import Sat
from leynos2_sprites import ramof
LO = 0x100000 + 0x18000; N = 640
for st in sys.argv[1:]:
    e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/%s.st' % st, 'rb').read()); S = []; W = []
    for f in range(N):
        e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC); e.step([]); s = e.save(); i = s.find(b'\x04CRAM') + 9
        S.append(np.frombuffer(s[i:i + 0x1000], '<u2').copy()); W.append(np.frombuffer(ramof(s)[LO:LO + 0x8000], '>u2').copy())
    S = np.array(S); W = np.array(W).astype(int); d = np.diff(W, axis=0); ok = (d == 1).sum(0) + (d == 0).sum(0) >= N - 40
    ok &= (W[-1] - W[0]) > N * 0.3
    P = [k for k in range(len(ok) - 1) if ok[k] and ok[k + 1] and (W[:, k] == W[:, k + 1]).all()]
    if not P: print(st, 'M が見つからない'); continue
    M = W[:, P[-1]]; print(st, 'M の番地 %X' % (0x06018000 + 2 * P[-1]), '%d → %d' % (M[0], M[-1]))
    q = {int(m): S[f] for f, m in enumerate(M)}; ms = sorted(q); print('  1 f に M が進む数', round((M[-1] - M[0]) / (N - 1), 2))
    for c in np.flatnonzero((S != S[0]).any(0)).tolist():
        v = {m: int(q[m][c]) for m in ms}
        T = next((T for T in (64, 128, 256) if sum(v[m] != v.get(m + T, v[m]) for m in ms) <= len(ms) * 0.02), None); one = {m % T: v[m] for m in reversed(ms)} if T else {}   # 1 周り：M をずらして重なる一番短い長さ（M の読みは 1 f ずれることがあるので 2 % まで許す）
        at = [m for m in range(T or 0) if one.get(m) != one.get((m - 1) % T)]
        if T and len(one) == T and 2 <= len(at) <= T // 3: lum = [sum(one[m] >> k & 31 for k in (0, 5, 10)) for m in at]; k = lum.index(max(lum)); at = at[k:] + at[:k]; print('  色 %X' % c, '1 周り', T, '一番明るい色から、始まる M', at, '続く M', [(b - a) % T for a, b in zip(at, at[1:] + at[:1])])
