"""レイノス2：任務 2 の上の方（飛ぶ敵 $060A862C が出る所）に自機を運んだ状態を作る（解析 49 の 4 章）。
  python3 romtools/leynos2_m2_top.py   # l2_run_m2_1500.st から作り、/home/claude/rom/saturn_save/l2_m2_top.st に書く
やり方：限界（$060202E0 から左・右・上・下。1/16 px、＋1024 の系。解析 14）の右を 4320、上を 0 に書き（門の敵を壊したときと同じ値）、
自機の位置（$06018960 の ＋9C が横 32 ビット、＋A2 が縦。1/16 px）を (2700, 300) に 3 フレーム書く。そのあと 400 フレーム進める（自機の耐久力は 700 に保つ）。
任務の進行の段階は書きかえていない（門を壊したあとの会話・基地の中の段階には進まない）。"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from saturn_emu import Sat
SAVE = '/home/claude/rom/saturn_save/'; P = 0x06018960
e = Sat(); e.run(2); e.load(open(SAVE + 'l2_run_m2_1500.st', 'rb').read()); e.run(1)
def W16(a, v): e.poke8(a, (v >> 8) & 255); e.poke8(a + 1, v & 255)
def W32(a, v):
    for i in range(4): e.poke8(a + i, (v >> (24 - 8 * i)) & 255)
for f in range(400):
    W32(0x060202E0 + 4, (4320 + 1024) * 16); W32(0x060202E0 + 8, 1024 * 16)
    if f < 3: W32(P + 0x9C, 2700 * 16); W16(P + 0xA2, 300 * 16)
    W16(0x060189A8, 700); e.step([])
open(SAVE + 'l2_m2_top.st', 'wb').write(e.save()); print('書いた', SAVE + 'l2_m2_top.st')
