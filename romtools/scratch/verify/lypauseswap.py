# レイノス：START の表示で武器を選ぶ（検証 637 章）。枠 $D056〜 に 4 つ入れてから、START → → → START で替え、撃てるかを見る。
# 使い方：python3 romtools/scratch/verify/lypauseswap.py [画面を置く所.png（リポジトリの外）]
import sys; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, D
from PIL import Image
e = emu(); e.load(open(D + 'st_stage2_play.bin', 'rb').read()); e.step([]); ims = []
def rd(a): return w16(mem(e), a)
def word(a, v): e.data.memory.assign(0xFF0000 + a, '>i2', v)
def show(t): ims.append(Image.fromarray(e.em.get_screen()).convert('RGB')); print('%-16s 枠 %s 選んでいる枠 %d 残り %s' % (t, [rd(0xD056 + 2 * i) for i in range(6)], rd(0x8096), ['%X' % rd(0xD09A + 2 * i) for i in range(16)]))
def press(k, n=4, g=30):
    for _ in range(n): e.step([k])
    for _ in range(g): e.step([])
show('始め')
for i, n in enumerate([1, 3, 13, 5]): word(0xD056 + 2 * i, n); word(0xD09A + 2 * (n - 1), 0x99)
press('A'); show('枠に 4 つ入れた'); press('START'); show('START'); press('RIGHT'); press('RIGHT'); show('右を 2 回'); press('LEFT'); press('LEFT'); press('LEFT'); show('左を 3 回'); press('LEFT'); show('もう 1 回左'); press('START'); show('START で閉じた')
b = [rd(0xD09A + 2 * i) for i in range(16)]; f = 0
while [rd(0xD09A + 2 * i) for i in range(16)] == b and f < 200: e.step(['A']); f += 1
show('撃つ（%d f）' % f)
for _ in range(20): e.step([])
c = []
for _ in range(5): press('C'); c.append(rd(0x8096))
print('C を 5 回：選んでいる枠', c)
if len(sys.argv) > 1:
    w, h = ims[0].size; im = Image.new('RGB', (w * 3, h * 3)); [im.paste(x, (i % 3 * w, i // 3 * h)) for i, x in enumerate(ims)]; im.save(sys.argv[1])
