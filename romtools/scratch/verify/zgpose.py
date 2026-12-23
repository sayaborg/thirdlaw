# 検証 485：実機の無重力の自機を、なし・右・左・上・下を 90 f 押した時で並べて写す（1 列 5 枚、3 倍）。使い方：python3 zgpose.py v|l 出力.png 状態…（状態は拡張子なし。例 v：st_s2_right_bot st_s4_at_1304_920、l：st_scene8c）。出力は原作の絵なので /tmp に置く
import os, sys
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(H, '..', '..'))
import numpy as np
from PIL import Image
kind, out, names = sys.argv[1], sys.argv[2], sys.argv[3:]
if kind == 'v':
    from emu import Emu
    e = Emu('v'); D = os.path.join(H, '../../../assets/original/romdata/states/')
    def hold():
        for a in (0x14D4, 0x14FE): e.data.memory.assign(0x7E0000 + a, '<u2', 256)
    def at():   # 画面の点。場面 2・4 は自機の番地がそのまま画面の px
        r = bytes(e.ram()[0x7E0000]); return r[0x14EC] | r[0x14ED] << 8, r[0x14F0] | r[0x14F1] << 8
else:
    from leynos_watch import emu, mem, w16, D
    e = emu()
    def hold(): e.data.memory.assign(0xFFB044, '|u1', 99)
    def at(): m = mem(e); return w16(m, 0xB03C) - w16(m, 0xF096), w16(m, 0xB038) - w16(m, 0xF098)
c = Image.new('RGB', (5 * 244, len(names) * 292))
for j, st in enumerate(names):
    for i, keys in enumerate(([], ['RIGHT'], ['LEFT'], ['UP'], ['DOWN'])):
        e.load(open(D + st + '.bin', 'rb').read())
        for _ in range(90): hold(); e.step(keys)
        x, y = at(); print(st, keys, x, y)
        c.paste(Image.fromarray(np.array(e.em.get_screen())).convert('RGB').crop((x - 40, y - 44, x + 40, y + 52)).resize((240, 288), 0), (i * 244, j * 292))
c.save(out)
