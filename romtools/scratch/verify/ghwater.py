#!/usr/bin/env python3
"""ガンハザードの水中の動きを原作で測る。
  python3 romtools/scratch/verify/ghwater.py            … 面 7-11 で、跳んだあとに入れた操作ごとの速さ（px/f）
  python3 romtools/scratch/verify/ghwater.py level 7-11 … 水面（主記憶 $1BB1。0 は水なし、負は画面の全部が水）と、落ちると助からない高さ（$1BB5）
水の中の印は、自機の枠の ＋1E の bit 1。機体が宙にいる間の動きの記録は $C2:E675。"""
import os
import sys

sys.path[:0] = [os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')]
from gunhazard import WRAM, Game
from gunhazard_map import tap

g = Game(); e = g.e


def r(a, s=False):
    m = e.ram()[WRAM]; v = int(m[a]) | int(m[a + 1]) << 8
    return v - 65536 if s and v > 32767 else v


def begin(stage):
    g.start(0, stage)
    for f in range(500): e.step(tap(f))
    for f in range(120): step([])


def step(keys):
    for i, v in enumerate((600 & 255, 600 >> 8)): e.data.memory.assign(0x7E0E24 + i, '|u1', v)
    e.step(keys)


if len(sys.argv) > 2:
    begin(sys.argv[2]); print(sys.argv[2], '水面', r(0x1BB1, True), '底', r(0x1BB5, True), '画面', r(0x2C), r(0x2E), flush=True)
else:
    begin('7-11'); st = e.save(); at = lambda: (r(0xE16) + r(0x2C) + r(0xE14) / 65536, r(0xE1A) + r(0x2E) + r(0xE18) / 65536)
    for name, keys in (('離す', lambda f: []), ('上', lambda f: ['UP']), ('下', lambda f: ['DOWN']), ('右', lambda f: ['RIGHT']), ('左', lambda f: ['LEFT']), ('跳ぶを 1 回', lambda f: ['B'] * (f < 4)), ('跳ぶを 20 f ごと', lambda f: ['B'] * (f % 20 < 4)), ('跳ぶを押し続け', lambda f: ['B'])):
        e.load(st); p = None; out = []
        for f in range(150):
            step((['B'] if f < 12 else []) if f < 46 else keys(f - 46)); q = at()
            if f >= 46: out.append((round(q[0] - p[0], 3), round(q[1] - p[1], 3)))
            p = q
        print(name, '水の印', r(0xE1E) >> 1 & 1, '横', [o[0] for o in out[::10]], '縦', [o[1] for o in out[::10]], flush=True)
