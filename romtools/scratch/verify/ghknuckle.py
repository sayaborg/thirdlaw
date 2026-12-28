#!/usr/bin/env python3
"""ガンハザードの特殊武器ハードナックル：殴る腕の動きの表と、機体ごとの拳の置き場を読み、画面での進みと並べる。
動きの表は $C4（機体の記録に番地。1 行 3 バイト：絵の番地と、続く f − 1）。絵の頭の命令 08 が、拳の当たりを見る係を呼ぶ（08・横・縦・係の番地 − 1。横と縦は体の中心から px）。
  係 $C1:C36B：拳の置き場の ±4 px（箱 $C2:FC40）に敵の箱が重なると傷。1 回振るごとに 1 体（自機の枠 ＋2E の bit 12）。続けて同じ印が立っている間に地形に触れると、自機が後ろへ 2、上へ 2 px/f で返る（$C1:DD37）
  python3 romtools/scratch/verify/ghknuckle.py"""
import os
import sys
sys.path[:0] = [os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')]
from ghplay import WRAM, two, u
import gunhazard as H
from gunhazard_art import BODY

HAND = H.SPECIAL.index('ハードナックル'); d = H.data; s16 = lambda a: int.from_bytes(d[a:a + 2], 'little', signed=True); word = lambda a: d[a] | d[a + 1] << 8


def fists(pic):
    """絵の頭の命令 08 [(横, 縦（下が ＋）, 係)]"""
    a, out = 0x40000 + pic, []
    while d[a] == 8: out.append((s16(a + 1), s16(a + 3), hex(word(a + 5) + 1))); a += 7
    return out


def swing(a):
    """動きの表の行 [(絵の番地, 続く f)]"""
    out = []
    while word(0x40000 + a): out.append((word(0x40000 + a), d[0x40002 + a] + 1)); a += 3
    return out


if __name__ == '__main__':
    g = H.Game()
    for n, body in BODY.items():
        hold = g.special(0, body=body, only=HAND); hold(0); e = g.e; seen = []
        for f in range(60):
            e.step(['A'] if f < 12 else []); w = e.ram()[WRAM]; pic, row = u(w, 0xE08), u(w, 0xE2A)
            if not seen or seen[-1][1:] != (pic, row): seen.append((f, pic, row))
        go = next((q for q in seen if fists(q[1]) and fists(q[1])[0][2] == '0xc36b'), None)
        print('機体', n, '記録', hex(u(w, 0xE30)), '進み [f, 絵, 表の行]', [(f, hex(p), hex(r)) for f, p, r in seen][:16], flush=True)
        if go:
            k = next(i for i, q in enumerate(seen) if q is go); a = seen[1][2]
            for pic, t in swing(a): print('   絵 %04X %2d f 拳' % (pic, t), fists(pic))
