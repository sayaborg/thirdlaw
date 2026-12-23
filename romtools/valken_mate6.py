#!/usr/bin/env python3
"""ヴァルケン場面 6 の甲板の、傷ついた味方の絵（試作 514。検証 469.3。処理 $82:D2F3 → 9EE1）。mate_0：ひざをついた形（時計 625）、mate_1：右へ歩く形（時計 1912 から 12 f 後。左向きに返して置く）。
  状態 st_s6_start.bin から進め、色の組 4 の部品だけを取る（まわりの爆発は別の組）。横は物の位置をまん中に、縦は下の端を足もとに。
  python3 -W ignore romtools/valken_mate6.py   → art.json へ入れるのは tools/add_vscene_art.py。原作のもの。assets/original/ の外へは出さない"""
import sys, struct; sys.path[:0] = ['romtools', 'tools']
from PIL import Image, ImageOps
from emu import Emu
from snesgfx import parse2, render2
from art_place import centered
D = 'assets/original/'; e = Emu('v'); e.load(open(D + 'romdata/states/st_s6_start.bin', 'rb').read()); W = lambda m, a: struct.unpack_from('<h', m, a)[0]
for f in range(3973):
    m = bytes(e.ram()[0x7E0000]); e.data.memory.assign(0x7E14D4, '<u2', 300)
    if f in (1000, 3972):
        cx, cy = W(m, 0x159A), W(m, 0x159E); im = Image.fromarray(render2(parse2(e.save()), 3, 0x4000, sel=lambda o: o['pal'] == 4 and abs(o['x'] + 8 - cx) < 40 and abs(o['y'] + 8 - cy) < 44)); b = im.getbbox(); im = im.crop(b)
        im = centered(im, cx - b[0], cy - b[1], True); k = int(f > 1000); (ImageOps.mirror(im) if k else im).save(D + 'sprites/scene6/mate_%d.png' % k); print(k, (cx, cy), b, im.size)
    e.step((['A'] if f % 16 < 3 else []) if W(m, 0x1B7A) else [])
