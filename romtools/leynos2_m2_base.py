"""レイノス2：任務 2 の門を開けて、基地の中（最後の敵と、敵を出す物 3 種がいる所）まで自機を運んだ状態を作る（解析 50 の 1 章）。
  python3 romtools/leynos2_m2_base.py   # l2_run_m2_1500.st から作り、/home/claude/rom/saturn_save/l2_m2_base.st に書く
手順（どれも原作の進行をそのまま通す。書きかえるのは自機の位置と、門の耐久力だけ）：
  1. 出す頼みの記録 $0601ADF8 に門の敵（種類 11、$060A4190）を書いて出し、30 フレーム後に耐久力（＋1C）を 0 にする。
     門は自分の処理で壊れ、限界の右を 4320・上を 0 に開く（解析 14 の 5 章と同じ）。
  2. 自機の位置（$06018960 の ＋9C・＋A2）を右へ順に置き、各所で進める（会話は A と B を交互に押して送る）。
     カメラの横で任務の段階（$0601FDB8）が進む（解析 16 の 2 章）。横 5300 で基地の中の段階 $06038BDC に入る。
自機の耐久力は毎フレーム 700 に戻す。
物の位置は自機からの差で持つので、自機を書きかえた時に出ていた物は、その分だけ置き場からずれて残る（横 5300 で出た物は +800、5800 で出た物は +300 px）。この状態の物の位置は、置き場の表と比べない。"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from saturn_emu import Sat
SAVE = '/home/claude/rom/saturn_save/'; P = 0x06018960; OT = 0x06018824
e = Sat(); e.run(2); e.load(open(SAVE + 'l2_run_m2_1500.st', 'rb').read()); e.run(1)
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
def W16(a, v): e.poke8(a, (v >> 8) & 255); e.poke8(a + 1, v & 255)
def W32(a, v):
    for i in range(4): e.poke8(a + i, (v >> (24 - 8 * i)) & 255)
r1 = 0x0601ADF8
W32(r1 + 32, 0); W32(r1 + 44 + 32, 0); W16(r1 + 44 + 24, 0x4000 + 100 * 16); W16(r1 + 44 + 26, 0x4000 - 40 * 16); W16(r1 + 16, 1); W32(r1 + 40, 0x060A4190)
e.step([])
gate = [n for n in range(81, 113) if 0x060A4190 <= L(OT + 120 * n + 4) < 0x060A4700]
for f in range(30): e.step([])
for n in gate: W16(OT + 120 * n + 0x1C, 0)
for f in range(600): W16(0x060189A8, 700); e.step([])
for X, Y, N in ((2700, 300, 200), (3300, 300, 200), (3900, 300, 200), (4300, 300, 600), (4300, 300, 400), (4320, 400, 800), (4800, 400, 300), (5300, 400, 300), (5800, 400, 300), (6100, 400, 400)):
    for f in range(N):
        if f < 3: W32(P + 0x9C, X * 16); W16(P + 0xA2, Y * 16)
        W16(0x060189A8, 700); e.step(['A'] if f % 20 < 2 else ['B'] if 10 <= f % 20 < 12 else [])
    print(X, '段階 %08X' % L(0x0601FDB8), '限界', [L(0x060202E0 + 4 * i) / 16 - 1024 for i in range(4)])
open(SAVE + 'l2_m2_base.st', 'wb').write(e.save()); print('書いた', SAVE + 'l2_m2_base.st')
