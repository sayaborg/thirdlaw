"""ガンハザードの画面の送り：限り（主記憶 $0128 左・$012A 右・$012C 上・$012E 下）と、止まって立つ自機の画面の中の点を面ごとに読む。
  python3 romtools/scratch/verify/ghview.py [面…]"""
import os, sys
sys.path[:0] = [os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')]
from gunhazard import Game, WRAM
from gunhazard_map import cam, guard, right, tap

STAGES = '1-1 1-2 1-3 1-4 1-5 1-5B 1-5C 2-1 2-2 2-3 2-3B 2-4 2-5 2-5B 2-5C 2-6 2-6B 2-7 2-8 3-1'.split()
STILL = 40   # この f の間、動かなければ「止まって立つ」

if __name__ == '__main__':
    g = Game()
    for stage in sys.argv[1:] or STAGES:
        g.start(0, stage); full, last, n, lim, at = [0], None, 0, None, []
        for f in range(700):
            guard(g.e, full); g.e.step(right(f) if f < 150 else tap(f) if f < 600 else [])
            w = g.e.ram()[WRAM]; v = lambda a: int(w[a]) | int(w[a + 1]) << 8
            lim = lim or [v(a) for a in (0x128, 0x12A, 0x12C, 0x12E)]; q = v(0xE16), v(0xE1A), cam(w)[1]
            n = n + 1 if q == last else 0; last = q
            if n == STILL: at.append(q)
        print(stage, '左・右・上・下の限り', lim, '立つ点（画面の横・縦、送りの縦）', at)
