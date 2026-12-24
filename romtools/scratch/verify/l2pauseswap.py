# レイノス2：任務の途中に START の画面（SET WEAPON）で、使い切った武器を控えの武器と入れかえ、撃てるかを見る（検証 637 章）。
# 使い方：python3 -W ignore romtools/scratch/verify/l2pauseswap.py [画面を置く所.png（リポジトリの外）]
import sys; sys.path.insert(0, 'romtools')
from saturn_emu import Sat
from PIL import Image
e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_run_m1_12000.st', 'rb').read()); e.run(30); shots = []
def show(t):
    shots.append(e.img().convert('RGB').copy()); print('%-22s 並び %s' % (t, [e.peek8(0x60FB7E0 + k) for k in (0, 1, 3, 5, 10, 11)]), '枠ごとの（武器の番号, 残り, 予備か）', [(e.peek8(0x60FB600 + 64 * n), e.peek16(0x60FB600 + 64 * n + 8), e.peek16(0x60FB600 + 64 * n + 10)) for n in range(7)])
def press(k, n=1):
    for _ in range(n): e.run(6, [k]); e.run(50)
show('始め'); press('START'); press('B'); press('DOWN'); press('B'); press('DOWN'); press('RIGHT'); press('B'); show('ASR-15 と入れかえ'); press('START'); press('START'); show('任務へもどる')
def ram(): return [e.peek16(0x60FB600 + 64 * n + 8) for n in range(7)]
a = ram(); e.run(200)
for _ in range(6): e.run(4, ['B']); e.run(40)
print('B を 6 回押した：残り', a, '→', ram()); show('撃ったあと')
if len(sys.argv) > 1:
    w, h = shots[0].size; im = Image.new('RGB', (w * 2, h * 2)); [im.paste(s, (i % 2 * w, i // 2 * h)) for i, s in enumerate(shots)]; im.save(sys.argv[1])
