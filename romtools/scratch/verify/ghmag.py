#!/usr/bin/env python3
"""ガンハザードの主武器の弾倉・撃つ間・弾の戻りを、デバッグ画面の状態（熟練度 50%）で測る：主記憶の残弾（撃つたびに 1 減る語）を 1 f ごとに読む
  python3 romtools/scratch/verify/ghmag.py <種類 0〜3>   段 1〜5"""
import os
import sys
sys.path[:0] = [os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')]
import numpy as np
from ghplay import WRAM
import gunhazard as H

g = H.Game(); e = g.e; k = int(sys.argv[1]); size = 23 if k < 2 else 26 if k == 2 else 20; base = (0x2EE91, 0x2EF04, 0x2EF77, 0x2F053)[k]
word = lambda: np.frombuffer(bytes(e.ram()[WRAM][:0x2000]), '<u2').astype(int)
for lv in range(5):
    g.start(0, '5-1', arm=(k, lv)); a = 0xF8 // 2; n = full = word()[a]; shot = []; dry = None; back = []   # $00F8：持っている主武器の残弾
    for f in range(4000):
        e.step(['Y'] if dry is None else []); v = word()[a]
        if v < n: shot.append(f)
        if v == 0 and dry is None: dry = f
        if dry is not None and v > n: back.append((f - dry, v))
        n = v
        if len(back) > 3 or (back and v == full): break
    r = H.data[base + size * lv:][:size]
    print(k, '段', lv + 1, '弾倉', full, '間', np.unique(np.diff(shot), return_counts=True), '戻り', back[:4], 'ROM', list(map(int, r[:12])), flush=True)
