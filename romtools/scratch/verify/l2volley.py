# レイノス2：武器ごとに 1 回撃ち、枠が空きだった所に生まれた弾（枠 4〜80）だけを数える（検証 421 章。番地の替わり・残りの命の増えは数えない）
#  使い方：python3 romtools/scratch/verify/l2volley.py [x] 武器の番号…   （x：誘導弾の枠 1 番に入れて X で撃つ。誘導弾は遊びではこの道だけを通る。検証 296.2。付けなければ選んでいる枠 2 番と B）
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
import leynos2_weapon_fire as W
from collections import Counter
e = W.e; L = lambda a: e.peek16(a) << 16 | e.peek16(a + 2)
X = sys.argv[1] == 'x'; SL, BT = (1, 'X') if X else (2, 'B')
for k in map(int, sys.argv[1 + X:]):
    W.load('l2_m1_play.st'); e.run(2); W.setslot(SL, k); e.run(10); old = {n: L(W.OT + 120 * n + 4) for n in range(4, 81)}; m0 = W.slot(SL)[4]; b = []; t = Counter()
    for f in range(120):
        e.step([BT] if f < 2 else [])
        for n in range(4, 81):
            h = L(W.OT + 120 * n + 4)
            if h and not old[n]: b.append((f, '%08X' % h))
            elif h != old[n] and h: t['%08X → %08X' % (old[n], h)] += 1
            old[n] = h
    c = Counter(h for _, h in b); print(k, W.N.get(str(k)), '弾倉の減り', m0 - W.slot(SL)[4], '生まれた', dict(c), 'f', Counter(f for f, h in b if h == (c.most_common(1) or [('', 0)])[0][0]).most_common(9), '番地の替わり', dict(t), flush=True)
