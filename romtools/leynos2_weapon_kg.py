#!/usr/bin/env python3
"""レイノス2 の自機の武器と盾の重さを、ディスクの DIR04/PROGRAM/MAIN.BIN（$06050000 に読まれる）から取り出す。
使い方：python3 romtools/leynos2_weapon_kg.py MAIN.BIN  -> assets/original/romdata/leynos2/weapon_kg.json（武器の番号 → 重さ）
武器の重さの合計は $06053530：番号（1 は空き）を表 $0605ED70（1 バイト）で行の番号に直し、表 $0605EC50（16 ビット）を足す。
確かめ方：プ＋実（LEYNOS 2 の始めの組 SG-V20・MSL.45-A・MG-120・PUNCH・ASR-15・SHIELD の合計が、準備の画面の WEIGHT の WEAPON 730 と同じ）"""
import json, os, sys
d = open(sys.argv[1], 'rb').read(); at = lambda a: d[a - 0x06050000]
kg = {str(n): at(0x0605EC50 + 2 * at(0x0605ED70 + n)) << 8 | at(0x0605EC51 + 2 * at(0x0605ED70 + n)) for n in range(2, 74)}
assert sum(kg[str(n)] for n in (2, 5, 13, 28, 35, 41)) == 730
json.dump(kg, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'original', 'romdata', 'leynos2', 'weapon_kg.json'), 'w'), separators=(',', ':'))
