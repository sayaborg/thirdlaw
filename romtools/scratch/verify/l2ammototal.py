# レイノス2：予備の弾倉を 2 にして撃ち切るまでの、撃った回数（弾倉の数え）と、予備の減り方・最後の状態を測る（検証 419 章）
#  使い方：python3 romtools/scratch/verify/l2ammototal.py 武器の番号…
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
import leynos2_weapon_fire as W
e = W.e
for k in map(int, sys.argv[1:]):
    W.load('l2_m1_play.st'); e.run(2); W.setslot(2, k); a = W.SLOT + 128 + 18; e.poke8(a, 0); e.poke8(a + 1, 2); e.run(10)
    s = W.slot(2); n = 0; prev = (s[4], s[9]); idle = 0; log = [('始め', prev)]; f = 0
    while idle < 400 and f < 9000:
        e.step(['B'] if f % 4 < 2 else []); f += 1; s = W.slot(2); cur = (s[4], s[9])
        if cur[0] < prev[0]: n += prev[0] - cur[0]; idle = 0
        elif cur != prev: idle = 0
        else: idle += 1
        if cur[1] != prev[1] or cur[0] > prev[0]: log.append((f, prev, cur, '撃った数', n))
        prev = cur
    print(k, W.N.get(str(k)), '撃った数', n, '終わり', prev, log, flush=True)
