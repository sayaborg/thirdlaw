"""ガンハザード：面 1-4 で兵 3 人が撃たれる間を測る：ghgi.py（先に ghfoot.py を動かして /tmp/ghfoot_s9.st を作る。3 分ほど）
兵の枠は $11C0・$1200・$1240。撃たれると ＋24（耐久）が 0 になる。窓は、文の番地 $0150 が動き始めた所で開く。
兵を撃つ弾（係 $C1:DFE4）の [窓から f, 出る縦（画面の px。横は画面の右の端 256）] と、消える所も出す。弾の絵を取る状態は /tmp/ghfoot_shot.st"""
import sys; import os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'))
import numpy as np
from gunhazard import WRAM, Game
from gunhazard_map import tap
g = Game(); g.e.load(open('/tmp/ghfoot_s9.st', 'rb').read()); old, opened, shots = {}, 0, {}
for f in range(3420):
    r = np.frombuffer(bytes(g.e.ram()[WRAM]), np.uint8); w = lambda a: int(r[a]) | int(r[a + 1]) << 8
    g.e.step((['LEFT'] * (w(0xE16) > 150) or ['DOWN'] + ['B'] * (f % 60 < 8)) if w(0x1CE4) == 9 and f < 340 else tap(f))
    now = {s: w(s + 0x24) for s in (0x11C0, 0x1200, 0x1240)}
    if w(0x150) == 0xAE and old.get('msg') != 0xAE: opened = f
    for s, hp in now.items():
        if f > 340 and old[s] and not hp: print(f'兵 ${s:04X}（画面の横 {w(s + 0x16)}）：窓から {f - opened} f')
    if opened and f - opened == 24: open('/tmp/ghfoot_shot.st', 'wb').write(g.e.save())
    for s in range(0xB80, 0x1340, 0x40):
        on, x, y, q = w(s) == 0xDFE4, w(s + 0x16), (w(s + 0x1A) ^ 0x8000) - 0x8000, shots.get(s)
        if q and (not on or x > q[3]): print(f'弾 {q[:3]} → {q[3:]}'); q = shots[s] = None
        if on: shots[s] = (q[:3] if q else (f - opened, x, y)) + (x, y)
    old = {**now, 'msg': w(0x150)}
