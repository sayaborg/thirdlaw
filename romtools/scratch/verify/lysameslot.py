# レイノス：同じ武器を 2 つの枠に入れ、撃つ・撃ち切る・持ちかえる（検証 641 章）。残りの弾 $D09A〜 は枠ごとか、空の枠を C が飛ばすか。
# 使い方：python3 romtools/scratch/verify/lysameslot.py 武器の番号（1〜14）
import sys; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, D
W = int(sys.argv[1]); e = emu(); e.load(open(D + 'st_stage2_play.bin', 'rb').read()); e.step([])
def rd(a): return w16(mem(e), a) & 0xFFFF
def word(a, v): e.data.memory.assign(0xFF0000 + a, '>i2', v)
def run(n, keys=()):
    for _ in range(n): e.data.memory.assign(0xFFB044, '|u1', 16); e.step(list(keys))
def show(t): print('%-26s 選んでいる枠 %d 残り %s' % (t, rd(0x8096), ['%X' % rd(0xD09A + 2 * i) for i in range(4)]))
word(0x8096, 0)
for i, (n, q) in enumerate([(W, 3), (W, 0x50), (1, 0x20), (0, 0), (0, 0), (0, 0)]): word(0xD056 + 2 * i, n); word(0xD09A + 2 * i, q)
run(8); show('武器 %d を 2 つ' % W)
for k in range(8): run(4, ['A']); run(56)
show('8 回押した（1 つ目は 3）'); run(4, ['C']); run(10); show('C'); run(4, ['A']); run(56); show('1 回押した')
for t in range(3): run(4, ['C']); run(10); show('C')
