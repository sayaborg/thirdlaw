#!/usr/bin/env python3
"""ガンハザード：会話の窓の顔を、番号ごとに全部取り出す（原作の会話を、顔を 1 つずつ替える文に置きかえて開く。替えた ROM は一時ファイルにだけ置く）。
  /tmp/venv/bin/python romtools/gunhazard_faces.py sheet 出力.png [番号…]      … 番号順の一覧（横 16 列。番号を書かなければ 00〜BA の全部）
  /tmp/venv/bin/python romtools/gunhazard_faces.py cut 出力フォルダ [番号…]    … g_<番号>.png（32 × 40）。会話の表（gunhazard_dialog.json の who）も同じ番号で顔を指す"""
import os
import sys

import numpy as np
from PIL import Image

import gunhazard as G

TALK, MARK = 0x51F61, 0x0F   # 面 1-1 の始めの会話（$C5:1F61）。頁の区切り
COUNT = 0xBB   # 顔の数。この先の番号は、顔でない絵になる


def shots(ids):
    """番号 → 顔の絵（32 × 40）"""
    page = b''.join(bytes([4, i, 0x40, MARK]) for i in ids) + b'\0'; G.data[TALK:TALK + len(page)] = page
    g = G.Game(); g.start(0, '1-1'); e = g.e; out = {}; last = None; still = 0
    for f in range(400 + 60 * len(ids)):
        im = np.array(e.img())[:224, :256]; face = im[175:215, 16:48]; key = face.tobytes(); still = still + 1 if key == last else 0; last = key
        window = (im[172:216, 60:230].astype(int)[..., 0] < 24).mean() > .5
        if window and still == 24 and len(out) < len(ids): out[ids[len(out)]] = face.astype(np.uint8); e.step(['A']); e.step(['A']); still = 0; last = None; continue
        e.step([])
        if len(out) == len(ids): break
    return out


if __name__ == '__main__':
    mode, out, *ids = sys.argv[1:]; ids = [int(a, 16) for a in ids] or list(range(COUNT)); got = shots(ids)
    if mode == 'cut':
        for i, a in got.items(): Image.fromarray(a).save(os.path.join(out, f'g_{i:02x}.png'))
    else:
        O = Image.new('RGB', (16 * 34, 12 * 42))
        for i, a in got.items(): O.paste(Image.fromarray(a), (i % 16 * 34, i // 16 * 42))
        O.save(out)
