#!/usr/bin/env python3
"""ガンハザードの面を歩いて、手前の面（BG1）と奥の面（BG2）の絵をつなぐ。出す所：assets/original/bg/
  python3 romtools/gunhazard_map.py 1-1    → gh_1-1.png（地図）・gh_1-1_far.png（奥の景色）
画面の位置は主記憶 $2C（横）・$2E（縦）。会話の窓が出ている間、PPU の値は窓の面の物になるので、送りは主記憶から、絵の置き場は窓の無いフレームの値から取る。
面 1-1 は横 1362 から 2962 まで送られ、床は画面の座標で縦 176 px。空の色は行ごとの塗りで、BG2 の絵には入らない。"""
import os
import sys

import numpy as np
from PIL import Image

import bg
from gunhazard import WRAM, Game
from valken_shots import ROOT

EDGE = 8   # 面の地図は横 256 px で一巡するので、画面の右端の 8 px までには、まだ前の列が残る


def main(stage, frames=2200, every=48):
    regs, base = bg.regs, []
    def steady(ppu):
        R, mode = regs(ppu)
        if R[0]['h']: base[:] = [r['nb'] for r in R]
        for r, nb in zip(R, base): r['nb'] = nb
        return R, mode
    g = Game(); g.start(0, stage); e = g.e
    cam = lambda w: (w[0x2C] + 256 * w[0x2D], w[0x2E] + 256 * w[0x2F])
    shots, last = [], None
    for f in range(frames):
        e.step(['RIGHT'] + ['Y'] * (f % 90 < 50) + ['B'] * (f % 130 < 40) + ['A'] * (f % 40 < 3))
        at = cam(e.ram()[WRAM])
        if (last is None or abs(at[0] - last[0]) >= every or at[1] < last[1]):
            last = at; shots.append((at, e.save()))
    for _, st in shots: steady(bg.blocks(st)['PPU'])   # 窓の無いフレームの置き場を先に見つける
    bg.regs = steady
    far = [(regs(bg.blocks(st)['PPU'])[0][1]) for _, st in shots]   # 奥の面の送りは、窓が出ていても PPU の値のまま
    d = os.path.join(ROOT, 'bg'); os.makedirs(d, exist_ok=True)
    for layer, name, at in ((0, '', [q[0] for q in shots]), (1, '_far', [(r['h'], r['v']) for r in far])):
        x0, wide = min(x for x, _ in at), max(x for x, _ in at) - min(x for x, _ in at) + 256 - EDGE; out = np.zeros((max(y for _, y in at) + 224, wide, 4), np.uint8)
        for (x, y), (_, st) in zip(at, shots):
            im = bg.bgmap(st, layer)[0]; a, b = (0 if x == x0 else EDGE), 256 - EDGE
            ys, xs = (np.arange(224) + y) % im.shape[0], (np.arange(a, b) + x) % im.shape[1]
            out[y:y + 224, x - x0 + a:x - x0 + b] = im[np.ix_(ys, xs)]
        Image.fromarray(out).save(os.path.join(d, f'gh_{stage}{name}.png')); print(stage + name, '画面', len(shots), '枚、絵', wide, '×', out.shape[0], '、横の始まり', x0)


if __name__ == '__main__':
    main(*sys.argv[1:])
