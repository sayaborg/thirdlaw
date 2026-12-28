#!/usr/bin/env python3
"""ガンハザードで、弾が当たった壁・床の升が欠けた絵に替わるのを測る：python3 romtools/scratch/verify/ghchip.py [面]
撃つ前と後の、主記憶に広げた地図の部品の番号を比べて、替わった升と、その時の当たりの種類を出す"""
import os
import sys

import numpy as np

sys.path[:0] = [os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')]
from gunhazard import WRAM, Game
from gunhazard_field import SOLID, parts
from gunhazard_map import tap

g = Game(); e = g.e; g.start(0, sys.argv[1] if len(sys.argv) > 1 else '2-5B')
for f in range(340): e.step(tap(f))
look = lambda: np.frombuffer(bytes(e.ram()[WRAM]), np.uint8)
old = parts(look())
for name, keys in (('水平', ['Y']), ('斜め下', ['Y', 'DOWN']), ('斜め上', ['Y', 'UP'])):
    for f in range(260):
        for i, v in enumerate((600 & 255, 600 >> 8)): e.data.memory.assign(0x7E0E24 + i, '|u1', v)
        e.step(keys); now = look(); new = parts(now)
        for y, x in zip(*np.where(new != old)): print(name, f, 'f 升', (int(x) * 16, int(y) * 16), '部品', int(old[y, x]), '→', int(new[y, x]), '当たり', hex(now[SOLID + old[y, x]]), '→', hex(now[SOLID + new[y, x]]), flush=True)
        old = new
