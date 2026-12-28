#!/usr/bin/env python3
"""ガンハザードの熟練度が 1 回当てるごとに増える量：撃った弾の枠の ＋32（弾の記録。バンク $C2）を引き、記録の ＋05 の下 4 bit を読む（$C4:09A4。主武器は 3 ×（数 ＋ 1）、特殊武器は 8 ×（数 ＋ 4）＋ 8）
  python3 romtools/scratch/verify/ghskill.py <main|0|1|2|3>   主武器 4 種、または特殊武器 4 種類ずつの組。段 1"""
import os
import sys
sys.path[:0] = [os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')]
from ghplay import WRAM, u
import gunhazard as H

g = H.Game(); e = g.e


def shoot(name, key):
    seen = set()
    for f in range(30):
        e.step([key] if f < 3 else []); w = e.ram()[WRAM]
        seen |= {u(w, a + 0x32) for a in range(0x880, 0xE00, 0x40) if u(w, a) and u(w, a + 0x32)}
    for r in sorted(seen):
        v = H.data[0x20004 + r] | H.data[0x20005 + r] << 8; n = v >> 8 & 15
        print(name, '記録 %04X' % r, '数', n, '1 回に', 8 * (n + 4) + 8 if v & 0x8000 else 3 * (n + 1), '（特殊）' if v & 0x8000 else '（主）', flush=True)


if sys.argv[1] == 'main':
    for k, name in enumerate(('バルカン', 'ショットガン', 'レーザー', 'ナパーム')): g.start(0, '5-1', arm=(k, 0)); shoot(name, 'Y')
else:
    grp = int(sys.argv[1]); hold = g.special(grp)
    for j in range(4): hold(j); shoot(H.SPECIAL[4 * grp + j], 'A')
