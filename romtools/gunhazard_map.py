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


def cam(w):
    return w[0x2C] + 256 * w[0x2D], w[0x2E] + 256 * w[0x2F]


def tap(f):
    return ['A'] * (f % 40 < 3)   # 会話を送る


def right(f):
    return ['RIGHT'] + ['Y'] * (f % 90 < 50) + ['B'] * (f % 130 < 40) + tap(f)


def left(f):
    return ['LEFT'] + ['Y'] * (f % 90 < 40) + ['B'] * (f % 100 < 45) + tap(f)


# 面ごとの道：[名前に足す物, 歩くフレームの数, 操作, 絵を取るか]。色が替わる所で名前を分ける
ROUTE = {'1-1': [('', 2200, right, 1), (None, 2000, tap, 0), ('_red', 4000, left, 1)]}
HP, WALK = 0x0E24, 0x65   # 自機の耐久と、機体で動いている時の印。道の途中で倒れないよう、耐久を始めの値へ戻す


def join(stage, tail, shots, base, every=48):
    """画面の並び（位置, 状態）から、手前と奥の 1 枚の絵を作る"""
    def steady(ppu):
        R, mode = regs(ppu)
        for r, nb in zip(R, base): r['nb'] = nb
        return R, mode
    regs, far = bg.regs, [bg.regs(bg.blocks(st)['PPU'])[0][1] for _, st in shots]   # 奥の面の送りは、窓が出ていても PPU の値のまま
    bg.regs = steady
    d = os.path.join(ROOT, 'bg'); os.makedirs(d, exist_ok=True)
    for layer, name, at in ((0, '', [q[0] for q in shots]), (1, '_far', [(r['h'], r['v']) for r in far])):
        x0, wide = min(x for x, _ in at), max(x for x, _ in at) - min(x for x, _ in at) + 256 - EDGE; out = np.zeros((max(y for _, y in at) + 224, wide, 4), np.uint8)
        back = shots[-1][0][0] < shots[0][0][0]   # 左へ歩いた時は、画面の左の端に前の列が残る
        for (x, y), (_, st) in zip(at, shots):
            im = bg.bgmap(st, layer)[0]; a, b = (0, 256 - EDGE) if back or x == x0 else (EDGE, 256 - EDGE)
            if back and x > x0: a = EDGE
            ys, xs = (np.arange(224) + y) % im.shape[0], (np.arange(a, b) + x) % im.shape[1]
            out[y:y + 224, x - x0 + a:x - x0 + b] = im[np.ix_(ys, xs)]
        Image.fromarray(out).save(os.path.join(d, f'gh_{stage}{name}{tail}.png')); print(stage + name + tail, '画面', len(shots), '枚、絵', wide, '×', out.shape[0], '、横の始まり', x0)
    bg.regs = regs


def main(stage, every=48):
    g = Game(); g.start(0, stage); e, base = g.e, []; full = None
    for tail, frames, keys, take in ROUTE[stage]:
        shots, last = [], None
        for f in range(frames):
            e.step(keys(f)); w = e.ram()[WRAM]; at = cam(w)
            if w[0x0E00] == WALK:
                hp = w[HP] + 256 * w[HP + 1]; full = full or hp
                if hp < full: [e.data.memory.assign(0x7E0000 + HP + i, '|u1', full >> 8 * i & 255) for i in (0, 1)]
            if take and (last is None or abs(at[0] - last[0]) >= every or at[1] != last[1]):
                last = at; shots.append((at, e.save())); R = bg.regs(bg.blocks(shots[-1][1])['PPU'])[0]
                if not base and R[0]['h']: base = [r['nb'] for r in R]   # 絵の置き場は、窓の無いフレームから
        if take: join(stage, tail, shots, base)


if __name__ == '__main__':
    main(*sys.argv[1:])
