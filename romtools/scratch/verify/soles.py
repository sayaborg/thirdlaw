# 自機の足の裏の高さ（位置の点から下へ何 px か）を測る（検証 324 章）。立って止まった自機のまわりを、画面の絵のまま大きく切り出す
# 使い方：python3 romtools/scratch/verify/soles.py v|l 状態のファイル 出す絵.png    切り出しは横・縦とも位置の点から −32〜＋31 px、12 倍
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
from PIL import Image
g, st, out = sys.argv[1:4]; e = Emu(g); e.load(open(st, 'rb').read())
for f in range(120): e.step([])
if g == 'v': R = e.ram()[0x7E0000]; x, y = (struct.unpack_from('<h', R, a)[0] for a in (0x14EC, 0x14F0)); print('位置', x, y, '体の半分 $14DA', struct.unpack_from('<h', R, 0x14DA)[0])
else:
    from leynos_watch import mem, w16
    m = mem(e); x, y = w16(m, 0xB03C), w16(m, 0xB038); print('位置', x, y)
Image.fromarray(e.em.get_screen()).crop((x - 32, y - 32, x + 32, y + 32)).resize((768, 768), 0).save(out)
