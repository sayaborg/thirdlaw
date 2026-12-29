#!/usr/bin/env python3
"""ガンハザードの武器に掛かる熟練度の倍率を ROM から読む：特殊武器の記録（番地の表 $C2:EDDF）の ＋6・＋7 が、残弾・威力・間に使う計算の番号（表 $C4:2950）
  python3 romtools/scratch/verify/ghscale.py [p（既定 64 ＝ 50%）]   段 1〜5 の、倍率を掛けた残弾・威力・間"""
import os
import sys
sys.path[:0] = [os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')]
import gunhazard as H

d = H.data; word = lambda a: int(d[a]) | int(d[a + 1]) << 8; p = int(sys.argv[1]) if len(sys.argv) > 1 else 64
# 計算の入口 → 値と p から（$C4:0B0D 引く・0B27 足す・0B3F と 0B4D 半分＋。端数は切り捨て）
CALC = {0x0B0D: lambda v: v - v * (p // 2) // 256, 0x0B27: lambda v: v + v * (p // 2) // 256, 0x0B3F: lambda v: (v >> 1) + v * p // 256, 0x0B4D: lambda v: (v >> 1) + v * p // 256}


def kind(n):
    """表の n 番の係が呼ぶ計算と、値を 1 バイトに切るか"""
    a = 0x40000 + word(0x42950 + 2 * n); q = bytes(d[a:a + 12]); i = q.find(b'\x20')
    if i < 0 or word(a + i + 1) not in CALC: return None
    return word(a + i + 1), b'\x29\xff\x00' in q[:i]


for k, name in enumerate(H.SPECIAL):
    rows = []
    for lv in range(5):
        r = 0x20000 + word(0x2EDDF + 2 * (5 * k + lv)); n = [d[r + 6] & 15, d[r + 6] >> 4, d[r + 7] & 15]; out = []
        for i, c in enumerate(n):
            v = word(r + 8 + 2 * i); q = kind(c) if c else None; out.append(CALC[q[0]](v & 255 if q[1] else v) if q else v)
        rows.append(out)
    print(name, '番号', n, ['%04X' % kind(c)[0] if c and kind(c) else '-' for c in n], '残弾', [q[0] for q in rows], '威力', [q[1] for q in rows], '間', [q[2] for q in rows])
