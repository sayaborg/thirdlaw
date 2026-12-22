#!/usr/bin/env python3
# ヴァルケンの壊せる区画（種類 00）が壊れた時の地図の書きかえ（検証 371.1。試作 393）を ROM と実機の状態から取る。
#  breaks.json：rows ＝ { 副番号: [[ますの番号, 横, 縦], …] }（表 $83:EE0C → バンク $85、1 行 6 バイト。書きかえる順。横・縦は区画の中心から px）、attr ＝ { ますの番号: 当たりの値 }（表 $7F:1112）
#  frames/big/s3brk.png：書きかえ後のますの絵（16×16 を横に。並びは breaks.json の pics）。このあと tools/make_stage3.py と tools/art_pick.py
# 使い方：python3 -W ignore romtools/valken_breaks.py
import json, sys; sys.path[:0] = ['romtools']
import numpy as np
from PIL import Image
from emu import Emu
from blk import render_blocks
Z = open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc', 'rb').read()
w = lambda b, a: int.from_bytes(Z[(b & 127) * 0x8000 + (a & 0x7FFF):][:2], 'little'); sg = lambda v: v - 65536 if v > 32767 else v
def rows(sub):
    a = w(0x83, 0xEE0C + sub); L = []
    while w(0x85, a) < 0x8000: L.append([w(0x85, a), sg(w(0x85, a + 2)), sg(w(0x85, a + 4))]); a += 6
    return L
R = {sub: rows(sub) for sub in range(2, 13, 2)}   # ステージ3 の外にある副番号
e = Emu('v'); e.load(open('assets/original/romdata/states/st_s3_dome.bin', 'rb').read()); e.step([]); ram = e.ram()
nums = sorted({r[0] for L in R.values() for r in L}); V = {n: int(ram[0x7E0000][0x11112 + n]) for n in nums}; pics = [n for n in nums if n]
B = render_blocks(e.save()); S = Image.new('RGBA', (16 * len(pics), 16))
for i, n in enumerate(pics): S.paste(Image.fromarray(B[n // 32 * 16:n // 32 * 16 + 16, n % 32 * 16:n % 32 * 16 + 16]), (i * 16, 0))
S.save('assets/original/frames/big/s3brk.png'); json.dump({'rows': R, 'attr': V, 'pics': pics}, open('assets/original/romdata/scenes/breaks.json', 'w'))
print('ますの絵', len(pics), '当たりの値', sorted(set(V.values())), {hex(k): len(v) for k, v in R.items()})
