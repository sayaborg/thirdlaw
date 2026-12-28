#!/usr/bin/env python3
"""ガンハザードの店の品ぞろえと値段を、ROM から直接読む。
  python3 romtools/gunhazard_shop.py items   … 品の一覧（番号・型番・使える人の段・値）
  python3 romtools/gunhazard_shop.py         … 店ごとの品と値段
品の行（$C7:8B58 から 16 バイト）：＋0 型番の字の番地（$E9:0000 から）、＋6 種類、＋7 使える人の段の下限、＋8 値。
店の行（$C7:23E0 から 6 バイト）：掛け率、機体の品の並び、人の武器の並び（どちらも $FF まで）。値段 ＝ 品の値 × 掛け率（$C0:DD90）。
店の番号は、地域 $D2 と場所 $D4 から $C2:54B0 の並びで決まる（$C0:7A8B）。並びに無い 10〜13 番のうち 13 番は全部の品を持つ。"""
import sys

from gunhazard_dis import ROM
from gunhazard_tables import at

ITEM, SHOP, SPOT, NAME = 0x78B58, 0x723E0, 0x254B0, 0x290000
ALPHA = '0123456789' + 'ABCDEFGHJKLMNOPQRSTUVWXYZ'   # 字の番号 $19 から。I は 1 で代える


def bytes_to(p, end):
    return ROM[p:ROM.index(end, p)]


def item(i):
    p = ITEM + 16 * i
    name = ''.join('-' if c == 0x50 else ALPHA[c - 0x19] for c in bytes_to(NAME + at(p), 0))
    return {'id': i, 'name': name, 'kind': ROM[p + 6], 'level': ROM[p + 7], 'value': at(p + 8)}


def shop(n):
    rate, units, arms = (at(SHOP + 6 * n + 2 * k) for k in range(3))
    return rate, [item(i) for i in bytes_to(0x70000 + units, 0xFF)], list(bytes_to(0x70000 + arms, 0xFF))


def spots():
    """店の番号 → (地域 $D2、場所 $D4)"""
    out, n = {}, 0
    for area, row in enumerate(bytes(bytes_to(SPOT, 0xFF)).split(b'\0')):
        for place in row:
            out[n] = (area, place); n += 1
    return out


if __name__ == '__main__':
    if sys.argv[1:] == ['items']:
        for i in range(202):
            print('{id:3} {name:8} 種{kind:<2} 段 {level:3} 値 {value}'.format(**item(i)))
    else:
        where = spots()
        for n in range(14):
            rate, units, arms = shop(n)
            print(f'店 {n}（地域・場所 {where.get(n, "—")}、掛け率 {rate}）人の武器 {arms}')
            print('  ' + '、'.join(f'{u["name"]} {u["value"] * rate}' for u in units))
