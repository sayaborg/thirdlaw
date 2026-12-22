#!/usr/bin/env python3
# ヴァルケンのステージ2 のボスの場のミサイル（$82:AF07。絵の表 $83:9C76・$9C86）の絵を、実機の状態の絵の記憶（タイル $10C・$10E。左右反転、色の組 0）から描き、
#  frames/scene1/pod.png と index.json に入れる。種類 $28 のミサイル（scene1/k28 の 1 コマ目）と同じタイルで、色の組だけが違う。
#  このあと tools/art_pick.py を回すと art.json の s2pod になる。使い方：python3 -W ignore romtools/valken_pod.py
import sys, json; sys.path[:0] = ['romtools']
import numpy as np
from PIL import Image
from emu import Emu
from snesgfx import parse2, tile4, rgb555
O = 'assets/original/frames/'
e = Emu('v'); e.load(open('assets/original/romdata/states/st_s2_bossarea.bin', 'rb').read()); e.step([]); p = parse2(e.save())
a = np.zeros((16, 32), int)
for i, t in enumerate((0x10C, 0x10E)):
    for dx in (0, 1):
        for dy in (0, 1): a[dy * 8:dy * 8 + 8, i * 16 + dx * 8:i * 16 + dx * 8 + 8] = tile4(p['vram'], 0x8000 + (t + dx + 16 * dy) * 32)
a = a[:, ::-1]; im = np.zeros((16, 32, 4), np.uint8)
for y, x in zip(*np.nonzero(a)): im[y, x] = (*rgb555(p['cg'][128 + a[y, x]]), 255)
ys = np.nonzero(a.any(1))[0]; y0, y1 = int(ys[0]), int(ys[-1]) + 1
Image.fromarray(im[y0:y1]).save(O + 'scene1/pod.png')
d = json.load(open(O + 'index.json'))
d['scene1/pod'] = {'size': [32, y1 - y0], 'frames': [{'x': 0, 'y': 0, 'w': 32, 'h': y1 - y0, 'ax': 16, 'ay': 8 - y0, 'n': 1, 'tbl': ['9C76', '9C86'], 'one': False}], 'seq': [0]}
json.dump(d, open(O + 'index.json', 'w'), ensure_ascii=False); print(im.shape, y0, y1)
