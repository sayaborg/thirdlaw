"""ガンハザード：面 1-4 で兵 3 人が撃たれる間を測る：ghgi.py（先に ghfoot.py を動かして /tmp/ghfoot_s9.st を作る。3 分ほど）
兵の枠は $11C0・$1200・$1240。撃たれると ＋24（耐久）が 0 になる。窓は、文の番地 $0150 が動き始めた所で開く"""
import sys; import os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'))
import numpy as np
from gunhazard import WRAM, Game
from gunhazard_map import tap
g = Game(); g.e.load(open('/tmp/ghfoot_s9.st', 'rb').read()); old, opened = {}, 0
for f in range(3400):
    r = np.frombuffer(bytes(g.e.ram()[WRAM]), np.uint8); w = lambda a: int(r[a]) | int(r[a + 1]) << 8
    g.e.step((['LEFT'] * (w(0xE16) > 150) or ['DOWN'] + ['B'] * (f % 60 < 8)) if w(0x1CE4) == 9 and f < 340 else tap(f))
    now = {s: w(s + 0x24) for s in (0x11C0, 0x1200, 0x1240)}
    if w(0x150) == 0xAE and old.get('msg') != 0xAE: opened = f
    for s, hp in now.items():
        if f > 340 and old[s] and not hp: print(f'兵 ${s:04X}（画面の横 {w(s + 0x16)}）：窓から {f - opened} f')
    old = {**now, 'msg': w(0x150)}
