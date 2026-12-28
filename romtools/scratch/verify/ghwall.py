"""ガンハザード：面 1-5 の終わりから続けて面 1-5c（基地の外壁）を通し、出る物の種類・所・耐久を並べる：ghwall.py（1 分ほど。先に ghfoot.py。状態は /tmp/ghwall_*.st に残し、gunhazard_stage.py wall が絵を取る）"""
import sys; import os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'))
import numpy as np
from gunhazard import WRAM, Game
from gunhazard_map import cam, right, tap
SUIT, MAN = 0xE00, 0xE40
two = lambda w, a: int(np.frombuffer(bytes(w[a:a + 2]), '<i2')[0])
four = lambda w, a: int(np.frombuffer(bytes(w[a:a + 4]), '<i4')[0]) / 65536
g = Game(); g.start(0, '1-1', 1); e = g.e; ram = lambda: e.ram()[WRAM]; e.load(open('/tmp/ghfoot_out.st', 'rb').read()); e.step([])


def heal():
    if 0 < two(ram(), SUIT + 0x24) < 200: e.data.memory.assign(0x7E0000 + SUIT + 0x24, '<u2', 480)


for f in range(3000):   # 1-5 の右の端の出口で、下とジャンプを押す。はじめは人の姿なので、一度離れてから機体に触れて乗る
    w = ram(); foot = bool(w[MAN] | w[MAN + 1]); x = two(w, (MAN if foot else SUIT) + 0x16) + cam(w)[0]
    if f > 300 and x < 1500: break
    e.step((['LEFT'] if foot and f < 50 else ['RIGHT'] if foot else ['DOWN', 'B'] if x >= 2015 and f % 40 < 10 else ['RIGHT'] if x < 2036 else []) + (tap(f) if f % 3 else []))
for _ in range(161): e.step([])
SAVE, seen = {0: 'in', 500: 'can', 590: 'gun', 640: 'box', 880: 'big', 960: 'crate', 1240: 'low', 2060: 'hop', 2300: 'ship'}, {}
for f in range(4000):
    w = ram(); c = cam(w)
    if f > 400 and c == (0, 0): print(f, '次の面へ'); break
    if f in SAVE: open(f'/tmp/ghwall_{SAVE[f]}.st', 'wb').write(e.save())
    if w[0x1F00] == 0x10 and seen.get('曲') != w[0x1F01]: seen['曲'] = w[0x1F01]; print(f, '曲 %02X' % w[0x1F01])
    for a in range(0xF40, 0x1300, 0x40):
        hp, on = two(w, a + 0x24), w[a] | w[a + 1]
        if on and hp > 0 and not seen.get(a): print(f'{f} 枠 {a:04X} 横 {two(w, a + 0x16) + c[0]} 縦 {two(w, a + 0x1A) + c[1]} 耐久 {hp}（自機は横 {two(w, SUIT + 0x16) + c[0]}）')
        seen[a] = on and hp > 0
    heal(); e.step(right(f) + (tap(f) if f % 3 else []))


def watch(st, keys, n):
    """弾の枠 $0BC0〜 に出た弾の、出た所と速さ"""
    e.load(open(f'/tmp/ghwall_{st}.st', 'rb').read()); e.step([]); on = set(); print(st)
    for f in range(n):
        w = ram(); c = cam(w); now = {a for a in range(0xBC0, 0xE00, 0x40) if w[a] | w[a + 1]}
        for a in now - on: print(f'  {f} 弾 横 {two(w, a + 0x16) + c[0]} 縦 {two(w, a + 0x1A) + c[1]} 速さ {four(w, a + 0xC):.2f} {four(w, a + 0x10):.2f}（自機 {two(w, SUIT + 0x16) + c[0]}, {two(w, SUIT + 0x1A) + c[1]}、耐久 {two(w, SUIT + 0x24)}）')
        on = now; heal(); e.step(keys)


watch('gun', [], 700); watch('big', [], 700); watch('hop', [], 700)
