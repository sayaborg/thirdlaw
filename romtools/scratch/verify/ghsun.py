"""ガンハザード面 1-2 の太陽の光が、手前の地図の物に隠れる間だけ消えるのを確かめる。3 枚目の背景の色 19 番の赤が増える（31 で止まる）間を「照る」と数え、
画面の点 (56, 56) の 16 px の升に手前の地図の絵が 1 点も無いことと、フレームごとに比べる。
  python3 romtools/scratch/verify/ghsun.py [フレームの数]"""
import os, struct, sys
sys.path[:0] = [os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')]
import numpy as np
from PIL import Image
import bg
from gunhazard import Game, WRAM
from gunhazard_map import cam, guard, right
from valken_shots import ROOT

LIT, LEFT, INK = 56, 512, 19   # 光源の点（画面の横・縦）、地図の絵の左端の横、光の色の番号

if __name__ == '__main__':
    im = np.asarray(Image.open(os.path.join(ROOT, 'bg', 'gh_1-2.png')).convert('RGBA'))[..., 3]
    g = Game(); g.start(0, '1-2'); full, was, n, bad = [0], 0, 0, []
    for f in range(int(sys.argv[1]) if len(sys.argv) > 1 else 1100):
        guard(g.e, full); g.e.step(right(f)); x, y = cam(g.e.ram()[WRAM])
        red = struct.unpack('>256H', bg.blocks(g.e.save())['PPU'][63:575])[INK] & 31; lit = 1 if red > was or red == 31 else 0 if red < was or red == 0 else None; was = red
        if f < 110 or lit is None: continue
        X, Y = (x + LIT & ~15) - LEFT, y + LIT & ~15; c = im[Y:Y + 16, max(0, X):X + 16]; n += 1
        if (c.size > 0 and not c.any()) != bool(lit): bad.append(f)
    print('比べたフレーム', n, '、合わないフレーム', len(bad), bad[:20])
