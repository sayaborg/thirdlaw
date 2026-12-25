# レイノス2：装置 EXTRA WEAPON BAY（番号 22・23）を付けると、武器の枠がいくつ増えるか（検証 638 章）。
# 使い方：python3 -W ignore romtools/scratch/verify/l2bay.py "装置 4 つ" [画面を置く所.png（リポジトリの外）] [武器 7 つ]
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from rom_paths import SATURN_SAVE
from saturn_emu import Sat
from PIL import Image
e = Sat(); e.run(2); e.load((SATURN_SAVE / 'l2_setup2.st').read_bytes()); e.run(2)
def put():
    for i, d in enumerate(sys.argv[1].split(',')): e.poke8(0x606EA5A + i, int(d))
    if len(sys.argv) > 3:
        for i, d in enumerate(sys.argv[3].split(',')): e.poke8(0x606EA4A + i, int(d))
def press(k): e.run(6, [k]); e.run({'B': 120, 'A': 80}.get(k, 40))
put(); shots = []
def show(t): print('%-8s 装置 %s 武器 %s 残りの重さなどは画面' % (t, [e.peek8(0x606EA5A + k) for k in range(4)], [e.peek8(0x606EA4A + k) for k in range(7)])); shots.append(e.img().convert('RGB').copy())
for k in ['DOWN', 'UP', 'DOWN', 'B']: press(k); show(k)
for k in ['DOWN', 'DOWN', 'RIGHT', 'RIGHT', 'B']: press(k); show(k)
if len(sys.argv) > 2:
    w, h = shots[0].size; im = Image.new('RGB', (w * 3, h * 3))
    for i, s in enumerate(shots): im.paste(s, (i % 3 * w, i // 3 * h))
    im.save(sys.argv[2])
