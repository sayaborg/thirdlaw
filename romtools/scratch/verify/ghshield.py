#!/usr/bin/env python3
"""ガンハザードの自機の盾：機体 5 機 × 短い・長いで、構えた盾の箱を読み（$C2:E9E2 の番地。頭の 1 バイトが箱の数 × 2 ＋ 1、続いて 1 箱ごとに横・幅・縦・高さ（体の中心から px）と札。初めの箱が盾で札 3。読む係は $C1:01E4）、番号 1〜4 で、押してから箱が出るまでと、離してから消えるまでの f を測る。
  python3 romtools/scratch/verify/ghshield.py"""
import os
import sys
sys.path[:0] = [os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')]
from ghplay import WRAM, two, u
import gunhazard as H
from gunhazard_art import BODY


def boxes(a):
    """箱の表の行 [その前の 1 バイト, 横, 幅, 縦, 高さ]。前の 1 バイトは、初めの箱では数の印（5 短い、7 長い盾。構えていない時は違う値）、次からは前の箱の札"""
    out = []; s16 = lambda i: int.from_bytes(H.data[0x20000 + i:0x20002 + i], 'little', signed=True)
    while H.data[0x20000 + a] & 1 and len(out) < 4: out.append((H.data[0x20000 + a], *(s16(a + k) for k in (1, 3, 5, 7)))); a += 9
    return out


g = H.Game()
for n, body in BODY.items():
    for no in (1, 2, 3, 4):
        g.start(body, '5-1', shield=no); on = lambda: any(b[0] in (5, 7) for b in boxes(u(g.e.ram()[WRAM], 0xE20))); T = []
        for lag in range(4):   # 押す時の拍をずらして、幅を見る
            g.e.load(g.at); up = down = 0
            for _ in range(lag): g.e.step([])
            while not on() and up < 60: g.e.step(['R']); up += 1
            for _ in range(25): g.e.step(['R'])
            w = g.e.ram()[WRAM]; rows = boxes(u(w, 0xE20)); y = two(w, 0xE1A)
            while on() and down < 60: g.e.step([]); down += 1
            T.append((up, down))
        print('機体', n, '盾', no, '中心の縦', y, '箱', rows[0], '[構える f, 下ろす f]', T, flush=True)
