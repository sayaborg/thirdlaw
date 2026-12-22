#!/usr/bin/env python3
# ヴァルケン場面 9 の始まりに自機が背負う噴射器の絵を、実機の画面のスプライト 2 枚（部品 5・6。16×16 が横に 2 つ）から取り、art.json の v9pack に足す（試作 388。原作の絵は assets/original の外へ出さない）。
# 使い方：python3 -W ignore romtools/valken_pack9.py   → 位置の列も表示する（自機の世界と画面の位置、速さ）
import sys, struct, json, io, base64; sys.path[:0] = ['romtools']
import numpy as np
from PIL import Image
from emu import Emu
from snesgfx import blocks, tile4, rgb555, CG_OFF, OAM_OFF
e = Emu('v'); e.load(open('assets/original/romdata/states/st_sc13_play.bin', 'rb').read())
ram = lambda: e.ram()[0x7E0000]
r = lambda a: struct.unpack_from('<h', ram(), a)[0]
W = lambda a, v: [e.data.memory.assign(0x7E0000 + a + i, '|u1', (v >> (8 * i)) & 255) for i in (0, 1)]
W(0x19D0, 8); W(0x0202, 0); W(0x01FE, 2); W(0x14D2, 0x8026)   # 場面替えで場面 9 に入る（vscenestart.py と同じ）
st = None
for f in range(3000):
    W(0x14D4, 256); e.step(['B'] if f % 24 < 2 else [])
    if st is None:
        if r(0x19D0) == 9 and f > 60 and r(0x14CA): st = f
        continue
    g = f - st
    if g % 20 == 0: print(g, '世界', r(0x14EC) + r(0x19CC), r(0x14F0) + r(0x19CE), '画面', r(0x14EC), r(0x14F0), '数え', r(0x14DC))
    if g == 240: break
b = blocks(e.save()); ppu, vram = b['PPU'], b['VRA']; cg = struct.unpack('>256H', ppu[CG_OFF:CG_OFF + 512]); oam = ppu[OAM_OFF:OAM_OFF + 544]
img = np.zeros((16, 32, 4), np.uint8); x0 = oam[5 * 4]
for i in (5, 6):
    x, y, t, at = oam[i * 4:i * 4 + 4]; nm = t | ((at & 1) << 8); pal = (at >> 1) & 7
    for j in range(4):
        ty, tx = divmod(j, 2); tn = (nm & 0x100) | ((nm + (ty << 4)) & 0xF0) | ((nm + tx) & 15); T = tile4(vram, ((0x4000 + ((tn & 255) << 4) + (0x1000 if tn & 256 else 0)) & 0x7FFF) * 2)
        for py in range(8):
            for px in range(8):
                if T[py, px]: img[ty * 8 + py, x - x0 + tx * 8 + px] = (*rgb555(cg[128 + pal * 16 + T[py, px]]), 255)
o = io.BytesIO(); Image.fromarray(img).save(o, 'PNG'); art = json.load(open('assets/original/art.json'))
art['v9pack'] = 'data:image/png;base64,' + base64.b64encode(o.getvalue()).decode(); json.dump(art, open('assets/original/art.json', 'w')); print('v9pack 32×16')
