#!/usr/bin/env python3
# ヴァルケンの固定砲台（種類 0A）の砲身の絵を、実機の画面のスプライトから 5 方向（上から右へ 22.5° ずつ）取り、frames/scene0/barrel.png と index.json に入れる（試作 391）。
#  前の絵（scene0/k0A）は、伸びた砲身が砲台の絵や画面の端に隠れて欠けた切れはしだった。このあと tools/art_pick.py を回すと art.json の barrel になる。
#  基準点は砲身の絵の真ん中（描く所は、砲台の中心から砲身の向きへ 伸び÷2 px。$82:9F99）。使い方：python3 -W ignore romtools/valken_barrel.py
import sys, json; sys.path[:0] = ['romtools']
import numpy as np
from PIL import Image
from emu import Emu
from snesgfx import parse2, render2
O = 'assets/original/frames/'; W = lambda r, a: int(r[a]) | int(r[a + 1]) << 8
fr = []; e = Emu('v')
for k in range(5):
    a8 = k * 16; e.load(open('assets/original/romdata/states/st_bot_4800.bin', 'rb').read()); e.step([])
    n = next(a for a in range(0x610, 0x1A00, 0x3A) if W(e.ram()[0x7E0000], a) == 0x9F7A and W(e.ram()[0x7E0000], a + 0x26) < 200 and W(e.ram()[0x7E0000], a + 0x2C) == 56)
    for f in range(140):   # 状態の始めは撃たれた点滅の色なので、消えるまで待つ。 角と、撃つ数え（撃つと火花が重なる）と、画面の中ほどの位置を入れる
        for a, v in ((0x2A, a8), (0x12, 0), (0x22, 128), (0x26, 110)): e.data.memory.assign(0x7E0000 + n + a, '|u1', v & 255); a == 0x2A or e.data.memory.assign(0x7E0000 + n + a + 1, '|u1', 0)
        e.step([])
    r = e.ram()[0x7E0000]; t = np.pi * a8 / 128; cx, cy = W(r, n + 0x22) + 28 * np.sin(t), W(r, n + 0x26) - 28 * np.cos(t)
    im = render2(parse2(e.save()), 3, 0x4000, sel=lambda o: abs(o['x'] + o['size'] / 2 - cx) <= 16 and abs(o['y'] + o['size'] / 2 - cy) <= 16)
    x, y = int(round(cx)) - 16, int(round(cy)) - 16; fr.append(Image.fromarray(np.asarray(im))
        .crop((x, y, x + 32, y + 32))); print('%02X' % a8, W(r, n + 0x22), W(r, n + 0x26), W(r, n + 0x2C), fr[-1].getbbox())
S = Image.new('RGBA', (32 * 5, 32)); [S.paste(m, (i * 32, 0)) for i, m in enumerate(fr)]; S.save(O + 'scene0/barrel.png')
d = json.load(open(O + 'index.json')); d['scene0/barrel'] = {'size': [160, 32], 'frames': [{'x': i * 32, 'y': 0, 'w': 32, 'h': 32, 'ax': 16, 'ay': 16, 'n': 1, 'tbl': [], 'deg': -90 + 22.5 * i} for i in range(5)]}
json.dump(d, open(O + 'index.json', 'w'), ensure_ascii=False)
