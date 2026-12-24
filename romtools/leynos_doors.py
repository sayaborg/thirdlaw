#!/usr/bin/env python3
"""レイノスの艦の扉（足場の板）の絵。艦は背景の A 面に描かれ、扉の段（$B760。0 閉・1 途中・2 開。表 $B33C・$B3AC）が替わると、扉のますだけが書きかわる。
3 面目の始めの実機の画面から、閉・途中の艦を切り出す（開いた絵は前からある leynos_planeA_s3_start.png。2 面目の着陸する艦は、その左右返し）。
状態は「面の始めの武器選びを START で抜けた所」。使い方：python3 -W ignore romtools/leynos_doors.py → assets/original/bg/leynos_planeA_s{2_landing,3_start}_{shut,half}.png"""
import os, sys
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__))]
import numpy as np
from PIL import Image
import mdgfx
from emu import Emu
BG = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'original', 'bg')
STATE = os.path.join(BG, '..', 'romdata', 'states', 'leynos', 'st_open3.bin')
AT, SIZE = (32, 75), (168, 48)   # 画面の中の艦（中心 112・99 から左 80・上 24 px）

def plane(e):
    P = mdgfx.parse(e.save()); r = P['reg']; A = (r[2] & 0x38) << 10; m = e.ram()[0xFF0000]; out = np.zeros((SIZE[1], SIZE[0], 4), np.uint8)
    pal = [tuple(((m[0xF980 + 2 * i + 1] << 8 | m[0xF980 + 2 * i]) >> k & 7) * 36 for k in (1, 5, 9)) for i in range(64)]
    hs = (r[13] & 0x3F) << 10; sx, sy = -mdgfx.w16(P, hs, True) & 0x1FF, m[0x8053] << 8 | m[0x8052]   # A 面の縦の送り $8052
    for y in range(SIZE[1]):
        for x in range(SIZE[0]):
            X, Y = AT[0] + x + sx & 0x1FF, AT[1] + y + sy & 0xFF; t = mdgfx.w16(P, A + ((Y >> 3) * 64 + (X >> 3)) * 2, True); u, v = X & 7, Y & 7
            if t >> 11 & 1: u = 7 - u
            if t >> 12 & 1: v = 7 - v
            o = ((t & 0x7FF) * 32 + v * 4 + (u >> 1)) ^ 1; c = P['vram'][o] >> (0 if u & 1 else 4) & 15
            if c: out[y, x] = (*pal[(t >> 13 & 3) * 16 + c], 255)
    return Image.fromarray(out)

if __name__ == '__main__':
    e = Emu('l'); e.load(open(STATE, 'rb').read()); pic = {}
    for f in range(40):
        e.step([])
        if f in (20, 28, 39): pic[f] = plane(e)
    old = Image.open(os.path.join(BG, 'leynos_planeA_s3_start.png')).convert('RGBA'); print('開いた絵と違う点', int((np.array(pic[39]) != np.array(old)).any(axis=2).sum()))
    for f, n in ((20, 'shut'), (28, 'half')):
        pic[f].save(os.path.join(BG, 'leynos_planeA_s3_start_%s.png' % n)); pic[f].transpose(Image.FLIP_LEFT_RIGHT).save(os.path.join(BG, 'leynos_planeA_s2_landing_%s.png' % n))
