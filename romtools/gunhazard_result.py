#!/usr/bin/env python3
"""ガンハザード：任務の終わりの画面「Mission Complete」の絵を、背景と字に分けて取り出す。
  /tmp/venv/bin/python romtools/gunhazard_result.py <面を終えた状態 .st>   状態は romtools/scratch/verify/ghelene.py などが残す（/tmp/ghelene_won.st）
字は背景に足し算で重なる 2 枚目の面。出方〔測〕：状態から数えて 57〜71 f で背景が明るくなり、86 f から字が 4 f に 1 段（32 段）ずつ明るくなる。283 f で 20 段へ落ち、1 f に 1 段ずつ 6 段まで暗くなる。297 f に「作戦成功」、389 f に倒した数、453 f に合計が出る。
絵は原作のもの。assets/original/ の下にだけ置く。"""
import os
import sys

import numpy as np
from PIL import Image

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify'))
from ghplay import Play

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'original', 'sprites', 'gunhazard')
BACK, FULL = 80, 250   # 背景だけの f、字がいちばん明るい f

p, shot = Play(sys.argv[1], 'result'), {}
for f in range(FULL + 1):
    p.step([])
    if f in (BACK, FULL): shot[f] = np.array(p.e.img().convert('RGB')).astype(int)
back, ink = shot[BACK], shot[FULL] - shot[BACK]
on = ink.max(2) > 0; near = np.where((shot[FULL] < 248).any(2), ink.max(2), 248)   # 白で頭打ちの所は、いちばん明るい段
Image.fromarray(back.astype(np.uint8)).save(os.path.join(OUT, 'ghdone.png'))
Image.fromarray(np.dstack([near] * 3 + [on * 255]).astype(np.uint8), 'RGBA').save(os.path.join(OUT, 'ghdoneword.png'))
print('背景', back.shape, '字の画素', int(on.sum()), '段', np.unique(near[on], return_counts=True))
