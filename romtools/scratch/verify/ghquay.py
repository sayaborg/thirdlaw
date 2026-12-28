"""ガンハザード面 1-1 の襲撃：巡航ミサイルの飛び方と、光の球の広がりを測る。
  python3 romtools/scratch/verify/ghquay.py    → ミサイルごとに [フレーム, 横, 縦]（画面の px）、光の球の [始まりからの f, 半径, 足される色（248 で頭打ち）]"""
import os, sys
sys.path[:0] = [os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')]
import numpy as np
from gunhazard import Game
from gunhazard_map import guard, right, tap
from snesgfx import obj_list, parse2

HEAD = {256, 288}   # 機首の字
DOME, ROW = (2532, 2640), 133   # 光の球が広がるフレーム、球の中心の行

if __name__ == '__main__':
    g = Game(); g.start(0, '1-1'); full, ways, base = [0], [], None
    for f in range(2900):
        guard(g.e, full); g.e.step(right(f) if f < 2200 else tap(f))
        if f < 2240: continue
        for o in obj_list(parse2(g.e.save()), 3):
            if o['name'] not in HEAD or not 0 <= o['x'] < 256: continue
            w = next((w for w in ways if f - w[-1][0] <= 2 and 0 <= w[-1][1] - o['x'] <= 9), None)
            if w is None: ways.append(w := [])
            if not w or w[-1][0] < f: w.append((f, o['x'], o['y']))
        im = np.asarray(g.e.img())[ROW, :256, :3].astype(int)
        if f == DOME[0] - 1: base = im
        if DOME[0] <= f < DOME[1] and f % 12 == 0:
            on = np.nonzero((im - base).min(1) > 40)[0]; print('球', f - DOME[0], '半径', (on.max() - on.min() + 1) // 2 if len(on) else 0, '足す色', np.median((im - base)[on], axis=0) if len(on) else '')
    for w in ways:
        if len(w) > 8: print('弾', w[0], w[len(w) // 3], w[2 * len(w) // 3], w[-1])
