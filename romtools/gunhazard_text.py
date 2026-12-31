#!/usr/bin/env python3
"""ガンハザードの文を、ROM から直接読む（会話は圧縮されていない）。
  python3 romtools/gunhazard_text.py C5:2100 C5:2A00   … この範囲の文を、番地・話す人の顔の番号と並べる
  python3 romtools/gunhazard_text.py find ルヴェン       … この語が出る文
  python3 romtools/gunhazard_text.py font 出力.png       … 文字の絵の一覧（番号順）
文の置き場：会話はおよそ $C5:2000〜$C6:EFFF（面の順に近い）、品と武器の名と説明は $E9:0000 から。文は 0 で終わる。
文字の番号：0x18〜0xFB は 1 バイト、0xFC 以上は 2 バイト（頭のバイトと次のバイト）。文字の絵は $E5:FDC2 から 24 バイトずつ（12 × 12。1 行 2 バイト）で、番号順に並ぶ。
  番号と字の対応は assets/original/text/gunhazard_charmap.json（通した面の会話と ROM の並びを照らし、残りは文字の絵を見て起こした）。
制御の番号：04 話す人（次のバイトが顔の番号）、02 同じ窓のまま顔を替える（同じ）、05 離れた所から話す人（窓の側と、顔の番号）、06・14〜16 ほかの命令（値が続く）、0E 改行、0F 頁を替える、13 主人公の名。"""
import json
import os
import re
import sys

from gunhazard_dis import ROM

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
CHARS = {int(k, 16): v for k, v in json.load(open(os.path.join(ROOT, 'assets', 'original', 'text', 'gunhazard_charmap.json'), encoding='utf-8')).items()}
TALK, FONT, SIZE = (0x52000, 0x6F000), 0x25FDC2, 24
MARK = {0x18: '　', 0x0E: '／', 0x0F: '\n        ', 0x13: '［主人公］'}
FACE = {0x02: 1, 0x04: 1, 0x05: 2}   # 顔の番号が付く命令 → 番号までのバイト数
VALUED = {0x06: 2, 0x14: 1, 0x15: 1, 0x16: 1}   # 値の付く命令 → 値のバイト数
LEAD = bytes([0x02, 0x25])   # 命令 06 の後に付く、顔ではない 4 バイト（02 25 と、番地のような 2 バイト。2 つ目はいつも $6B。意味は読んでいない）


def index(code):
    """文字の番号 → 文字の絵の並びの何番目か"""
    return code if code < 0x100 else 0xFC + ((code >> 8) - 0xFC) * 256 + (code & 0xFF)


def read(p):
    """番地 p からの 1 つの文 → (文, 次の番地)"""
    out = ''
    while ROM[p]:
        c = ROM[p]
        if c >= 0xFC: c = c << 8 | ROM[p + 1]; p += 1
        if bytes(ROM[p:p + 2]) == LEAD and ROM[p + 3] == 0x6B: p += 3
        elif c in FACE: p += FACE[c]; out += f'\n  {ROM[p]:02X}：' + '〔無線〕' * (c == 5)
        elif c in VALUED: out += '〔' + bytes(ROM[p:p + 1 + VALUED[c]]).hex(' ').upper() + '〕'; p += VALUED[c]
        else: out += CHARS.get(c) or MARK.get(c) or f'〔{c:02X}〕'
        p += 1
    return out, p + 1


def texts(a, b):
    while a < b:
        s, n = read(a)
        if s: yield a, s
        a = n


def font(out):
    import numpy as np
    from PIL import Image
    n = max(map(index, CHARS)) + 1; rows = np.frombuffer(bytes(ROM[FONT:FONT + n * SIZE]), '<u2').reshape(n, 12)
    ink = (rows[:, :, None] >> (15 - np.arange(12)) & 1).astype(np.uint8); w = 32; sheet = np.zeros((-(-n // w) * 14, w * 14), np.uint8)
    for i, g in enumerate(ink): y, x = i // w * 14, i % w * 14; sheet[y:y + 12, x:x + 12] = g
    Image.fromarray(255 - sheet * 255).save(out)


if __name__ == '__main__':
    if sys.argv[1] == 'font': font(sys.argv[2])
    else:
        word = sys.argv[2] if sys.argv[1] == 'find' else ''
        span = TALK if word else [int(re.sub('^C|:', '', v), 16) for v in sys.argv[1:3]]
        for a, s in texts(*span):
            if word in re.sub('[／\n 　]', '', s): print(f'C{a >> 16:X}:{a & 0xFFFF:04X} {s}')
