#!/usr/bin/env python3
"""ガンハザードの火炎（ファイアーバーナー）が、面に当たった後にどう進むか。砲の向きを変えて床と壁へ撃ち、1 発ごとの場所・速さ・地形の印（枠の ＋28）・向き（＋37）を並べる。
  係は $C1:C0E3。地形の印が前の f と違う時だけ、$C1:C58F が向きを決め直し、$C4:45BB が 2.75 px/f の速さを引き直す
  python3 romtools/scratch/verify/ghflame.py [面] [絵の出力先]"""
import os
import sys
sys.path[:0] = [os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')]
from ghplay import WRAM, two, u
import gunhazard as H

stage = sys.argv[1] if len(sys.argv) > 1 else '5-1'; out = sys.argv[2] if len(sys.argv) > 2 else None
g = H.Game(); hold = g.special(0, stage=stage, only=H.SPECIAL.index('ファイアーバーナーガン')); e = g.e
for name, before, walk in (('下へ', ['DOWN'], 0), ('右へ歩いてから', ['RIGHT'], 300), ('左へ歩いてから', ['LEFT'], 300), ('右の壁で下へ', ['RIGHT'], 300), ('右の壁で上へ', ['RIGHT'], 300)):
    hold(0)
    for f in range(walk): e.step(before)
    aim = ['DOWN'] if '下へ' in name else ['UP'] if '上へ' in name else []
    for f in range(20): e.step(aim)
    w = e.ram()[WRAM]; print(name, '自機', two(w, 0xE16), two(w, 0xE1A), flush=True); seen = {}
    for f in range(40):
        e.step(['A'] if f < 20 else []); w = e.ram()[WRAM]
        for a in range(0x880, 0xE00, 0x40):
            if u(w, a) in (0xC0E3, 0xC0E6) or u(w, a) and a in seen: seen.setdefault(a, []).append((f, two(w, a + 0x16), two(w, a + 0x1A), round(two(w, a + 0x0D) / 256, 2), round(two(w, a + 0x11) / 256, 2), hex(u(w, a + 0x28)), hex(w[a + 0x37])))
        if out and f == 18: e.shot(f'{out}/flame{name}.png')
    for a, v in list(seen.items())[:2]: print('  %04X' % a, *v[:24:2])
