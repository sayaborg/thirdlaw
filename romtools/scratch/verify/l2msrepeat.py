"""検証 550：レイノス2 の誘導弾は、1 回押すと続けて出るか（実）。枠 s のボタンを 2 f だけ押し、弾の残り（枠の ＋8）が減った f を並べる。python3 l2msrepeat.py 番号|0（もとの枠のまま） 枠 ボタン 長さ [途中で押すほかのボタン f:名前]"""
import sys; sys.path[:0] = ['romtools/scratch/verify', 'romtools']
import leynos2_weapon_fire as W
e = W.e; k, s, b, N = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3], int(sys.argv[4]); X = dict((int(x.split(':')[0]), x.split(':')[1]) for x in sys.argv[5:])
W.load('l2_m1_play.st'); e.run(2)
if k: W.setslot(s, k)
e.run(30); p = W.slot(s)[4]; o = []; first = None
for f in range(N):
    e.step([b] if f < 2 else [X[g] for g in X if g <= f < g + 2]); q = W.slot(s)
    if q[4] < p: o.append(f)
    p = q[4]
print(sys.argv[1:], '名前', W.N.get(str(W.slot(s)[0] >> 8)), '残り', W.slot(s)[4], '減った f', o[:14], '語 0〜15', W.slot(s)[:4])
