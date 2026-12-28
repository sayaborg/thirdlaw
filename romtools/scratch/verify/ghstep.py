"""ガンハザード面 1-2：自機の足もとの土ぼこりと、弾が当たった時の光を測る。
  python3 romtools/scratch/verify/ghstep.py    → 土ぼこりが出るたびに [フレーム, 横, 縦（絵のまん中）, 自機の横, 横の速さ px/f, していること]、光は [フレーム, 光る色の px の数]"""
import os, sys
sys.path[:0] = [os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')]
import numpy as np
from gunhazard import Game, WRAM
from gunhazard_map import cam, guard, tap
from snesgfx import obj_list, parse2

PUFF, LIT = 170, (248, 248, 184)   # 土ぼこりの始めの字、光る色
PLAN = [(400, None, '始まり'), (520, ['RIGHT'], '歩き'), (560, [], '止まる'), (575, ['B'], '跳ぶ'), (660, [], '降りる'), (662, ['RIGHT'], '一度押す'), (666, [], '離す'), (760, ['RIGHT'], 'ダッシュ'), (1400, [], '止まる')]
word = lambda w, a: int(w[a]) | int(w[a + 1]) << 8
signed = lambda v: v - 65536 if v > 32767 else v

if __name__ == '__main__':
    g = Game(); g.start(0, '1-2', wait=1); full, was = [0], 0
    for f in range(PLAN[-1][0]):
        keys, what = next((k, n) for end, k, n in PLAN if f < end)
        guard(g.e, full); g.e.step(tap(f) if keys is None else keys); w = g.e.ram()[WRAM]
        if f >= 400:
            c, x = cam(w), signed(word(w, 0xE16)); on = [o for o in obj_list(parse2(g.e.save()), 3) if o['name'] == PUFF and abs(o['x'] + 8 - x) < 40]
            if len(on) > was: print('土ぼこり', [f, on[0]['x'] + 8 + c[0], on[0]['y'] + 8 + c[1], x + c[0], round(signed(word(w, 0xE0E)) + word(w, 0xE0C) / 65536, 2), what])
            was = len(on)
        n = int((np.array(g.e.em.get_screen())[:200, :256, :3] == LIT).all(-1).sum())
        if n > 150: print('光', [f, n])
