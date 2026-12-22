# レイノス2：撃ちながら別の枠の武器へ持ちかえた時（検証 375 章）。選んでいる枠 $060FB7E7・新しい弾・各枠の弾数と予備・枠の中で動く語・前の弾が残るか
# 使い方：python3 romtools/scratch/verify/l2swap.py 枠 a 武器 a ボタン a 枠 b 武器 b ボタン b 替える f 戻す f f 数 [枠 a の弾]
#  環境変数 PULSE：押し続けず、この f 数ごとに半分だけ押す
import sys; sys.path[:0] = ['romtools']; av = sys.argv[1:]; sys.argv = sys.argv[:1]
import leynos2_weapon_fire as W
e = W.e; a, ka, b, kb = int(av[0]), int(av[1]), int(av[3]), int(av[4]); B1, B2 = av[2], av[5]; S, R, F = map(int, av[6:9])
W.load('l2_m1_play.st'); e.run(2); W.setslot(a, ka); W.setslot(b, kb); e.run(10); print('枠', a, W.N.get(str(ka)), W.slot(a)[:24], '枠', b, W.N.get(str(kb)), W.slot(b)[:24])
if len(av) > 9: e.poke8(W.SLOT + 64 * a + 8, 0); e.poke8(W.SLOT + 64 * a + 9, int(av[9]))
import os; PU = int(os.environ.get('PULSE', 0))
prev = W.objs(); p = {s: W.slot(s) for s in (a, b)}; ls = None; mov = {a: set(), b: set()}
for f in range(F):
    k = B2 if S <= f < R else B1; e.step([k] if not PU or f % PU < PU // 2 or f in (S, R) else []); o = W.objs(); new = [n for n, q in o.items() if q[0] in (0x06021AF0,) and (n not in prev or prev[n][0] != q[0] or q[1] > prev[n][1])]; sel = e.peek8(0x060FB7E7); c = {s: W.slot(s) for s in (a, b)}
    for s in c: mov[s] |= {i for i in range(32) if c[s][i] != p[s][i]}
    if new or sel != ls or f in (S, R) or 0 < f - S < 5 or any(c[s][4] != p[s][4] or c[s][9] != p[s][9] for s in c): print('f', f, '枠', sel, '新しい弾', len(new), '飛ぶ弾', sum(q[0] == 0x06021AF0 for q in o.values()), '弾数・予備', [(c[s][4], c[s][9] , c[s][10], c[s][11]) for s in (a, b)], '照準', W.s16(e.peek16(0x060189A0)))
    prev = o; p = c; ls = sel
print('動いた語', mov)
