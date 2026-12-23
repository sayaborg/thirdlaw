#!/usr/bin/env python3
"""ヴァルケン場面 12 の始まり（試作 466）の、傷ついた艦の絵 frames/s12ship.png（奥の面 BG2。艦の原点は $08B0・$08B4。絵の左上は原点から上へ 8 px）と、art.json の vx_s12ship を作る。
  場面 12 を始めから進めて、艦が止まった所（始まりの処理から 372 f）で取り出す。先に出る味方は場面 0 と同じ絵 s1mate（romtools/valken_open0.py）
  続けて、場面 7 の始まりの、傷ついた艦の絵 frames/s7ship.png（手前の面 BG1。st_sc07_start から会話の間の f まで進める。画面に見える、艦の先 240 px）も作る（試作 576）
  python3 -W ignore romtools/valken_open12.py   原作のもの。assets/original/ の外へは出さない"""
import sys, json, io, base64, struct; sys.path[:0] = ['romtools']
import numpy as np
from PIL import Image
from emu import Emu
from bg import bgmap
D = 'assets/original/'; e = Emu('v'); e.load(open(D + 'romdata/states/st_sc13_play.bin', 'rb').read())
r = lambda a: struct.unpack_from('<h', e.ram()[0x7E0000], a)[0]
W = lambda a, v: [e.data.memory.assign(0x7E0000 + a + i, '|u1', (v >> (8 * i)) & 255) for i in (0, 1)]
W(0x19D0, 11); W(0x0202, 0); W(0x01FE, 2); W(0x14D2, 0x8026); on = t0 = None
for f in range(4000):
    W(0x14D4, 256); e.step(['B'] if f % 24 < 2 else [])
    if on is None: on = 1 if r(0x19D0) == 12 else None; continue
    if t0 is None: t0 = f if r(0x14CA) & 0xFFFF == 0x8A92 else None; continue
    if f - t0 == 372: break
bg = bgmap(e.save(), 1)[0]; a = np.roll(bg, 8, 0)[:112, :408].copy(); a[80:, 384:] = 0   # 右下の 3 ますは、奥の面の置き場に残った別の絵（動いている間の画面には出ない）
Image.fromarray(a).save(D + 'frames/s12ship.png'); print('艦', a.shape)
e.load(open(D + 'romdata/states/st_sc07_start.bin', 'rb').read()); [e.step(['A'] if f % 20 < 2 else []) for f in range(700)]
a = bgmap(e.save(), 0)[0][136:216, :240]; Image.fromarray(a).save(D + 'frames/s7ship.png'); print('場面 7 の艦', a.shape)   # このあと tools/add_vscene_art.py
