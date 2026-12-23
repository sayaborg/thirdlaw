"""検証 543：レイノス2 で、走るボタンを使わず左右を押し直した時に走り出すか（実）。python3 -W ignore l2dashtap.py"""
import os, sys; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), 'romtools']
import leynos2_weapon_fire as W
e = W.e
for n, seq in (('歩き続ける', [('R', 60)]), ('1f 離す', [('R', 40), ('', 1), ('R', 40)]), ('3f 離す', [('R', 40), ('', 3), ('R', 40)]), ('8f 離す', [('R', 40), ('', 8), ('R', 40)]), ('短く 2 回', [('R', 4), ('', 4), ('R', 40)]), ('R2', [('R', 10), ('RD', 40)]), ('R2 を 1 f', [('R', 10), ('RD', 1), ('R', 40)]), ('R2 だけ押してから右', [('D', 20), ('RD', 40)]), ('歩いて R2 を 30 f 後', [('R', 40), ('RD', 40)])):
    W.load('l2_m1_play.st'); e.run(30); T = []; f = 0
    for k, N in seq:
        for _ in range(N):
            e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 188); e.step([{'R': 'RIGHT', 'D': 'R2'}[c] for c in k]); s = e.peek8(0x06018976)
            if not T or T[-1][1] != s: T.append((f, s))
            f += 1
    print(n, '状態', T, '終わりの速さ %.2f' % (W.s16(e.peek16(0x0601899C)) / 256))
