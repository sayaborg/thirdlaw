#!/usr/bin/env python3
"""ガンハザードの面の間の画面（結果 → 地図 → 母艦 → カタパルト）を、gap f おきに並べる。
  python3 romtools/scratch/verify/ghresult.py <面を終えた状態 .st> <長さ f> <gap f> <この f から A を押す> <出力.png>
例：/tmp/ghelene_won.st（ghelene.py が残す）2500 84 600。撃墜の数・賞金・経験値・所持金（主記憶 $7E72F1、4 バイト）が順に出る"""
import sys
from PIL import Image
from ghplay import Play

state, n, gap, press, out = sys.argv[1], *map(int, sys.argv[2:5]), sys.argv[5]
p = Play(state, 'ghresult'); ims = []
for f in range(n):
    k = p.talk(); p.step((['A'] if f > press and f % 50 < 4 else []) if k is None else k)
    if f % gap == 0: ims.append(p.e.img().convert('RGB'))
sheet = Image.new('RGB', (256 * 5, 224 * -(-len(ims) // 5)))
for i, im in enumerate(ims): sheet.paste(im, (i % 5 * 256, i // 5 * 224))
sheet.save(out)
