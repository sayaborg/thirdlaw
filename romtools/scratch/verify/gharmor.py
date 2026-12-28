#!/usr/bin/env python3
"""ガンハザードの自機の装甲 $1C66：機体の段（$1C68）ごとに、熟練度の語（$7E73C8 の表の 115 番から）と並べて読む。
決まり（$C4:23AA）：段の表 $C2:FD10 の値 × 熟練度（0%＝0、100%＝128、120%＝153）÷ 256 を切り捨て、さらに半分
  python3 romtools/scratch/verify/gharmor.py"""
import os
import sys
sys.path[:0] = [os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')]
from ghplay import WRAM, u
import gunhazard as H

base = [H.data[0x2FD10 + 2 * i] | H.data[0x2FD11 + 2 * i] << 8 for i in range(5)]
skill = lambda v: 153 if v >= 0xD666 else 128 if v >= 0x8000 else v >> 8
plate = lambda lv, t: (base[lv] * t >> 8) >> 1
g = H.Game()
for body in (5, 0, 1, 2, 3):   # デバッグ画面の番号。4 は機体に乗っていない
    g.start(body, '5-1'); w = g.e.ram()[WRAM]; lv = u(w, 0x1C68); v = u(w, 0x73C8 + 230 + 2 * lv)
    print('機体', body, '段', lv, '熟練度', hex(v), '装甲', u(w, 0x1C66), '式', plate(lv, skill(v)), flush=True)
for name, t in (('0%', 0), ('50%', 64), ('100%', 128), ('120%', 153)): print(name, [plate(lv, t) for lv in range(5)])
