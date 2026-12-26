"""試作 585：物の腕の付け根の高さ（物体 ＋16 ＝ r11＋14。1/16 px、下が＋。検証 436.2）を、状態を f 数 進めながら処理の番地と、足の段の番地（物体 ＋0）ごとに集める（実）。
  python3 l2armroot.py 状態 f数"""
import sys, os
from collections import defaultdict, Counter
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from saturn_emu import Sat
from rom_paths import SATURN_SAVE
OT = 0x06018824; e = Sat(); e.run(2)
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
s16 = lambda v: v - 65536 if v & 0x8000 else v
e.load((SATURN_SAVE / (sys.argv[1] + '.st')).read_bytes()); e.run(1)
for _ in range(30):
    if not e.peek16(0x06018A58) & 0x200: break
    for _ in range(10): e.step(['START'])
    for _ in range(10): e.step([])
D = defaultdict(Counter)
for f in range(int(sys.argv[2])):
    e.poke8(OT + 360 + 0x1C, 2); e.poke8(OT + 360 + 0x1D, 188); e.step([])
    for k in list(range(3, 19)) + list(range(81, 113)):
        b = OT + 120 * k; h = L(b + 4)
        if h: D[(k, hex(h), hex(L(b)))][s16(e.peek16(b + 22)) / 16] += 1
for (k, h, p), c in sorted(D.items()): print(k, h, p, dict(c.most_common(6)))
