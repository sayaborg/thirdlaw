#!/usr/bin/env python3
"""ヴァルケンの敵の弾の絵を、実機の状態の VRAM と色の表から描く。
弾は、物の表の欄 ＋06 の語（駒の番号 9 bit・色の組 3 bit・左右上下の返し）が指す 16×16 px の絵 1 枚で、語を替えて動かす（実：語と画面の駒を並べて確かめた。＋04 が 0 と $8005 の物）。
表 SHOTS：名前 → (状態ファイル, 語の並び, 1 コマの f 数)。語は、ひな形・コマの表・実の記録から（検証の章は docs/handoff/coverage.md の弾の行）。
絵は 1 f ＝ 16 px のコマを横に並べた 1 枚（描く側は f ごとに次のコマを出す）。名前の決まりは src/page.html の shotPic：面（v5 など）＝その面のふつうの弾、飛び方の名前、または弾の欄 art。
使い方：python3 -W ignore romtools/valken_shots.py → assets/original/sprites/shots/*.png。そのあと python3 tools/add_vscene_art.py"""
import os
from PIL import Image
from emu import Emu
from snesgfx import parse2, tile4, rgb555
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'original')
X = lambda v: (v, v ^ 0x4000)   # 毎 f 左右を返す（ふつうの弾の処理 $82:A550・A535・A54B）
Y = lambda v: (v, v ^ 0x8000)   # 毎 f 上下を返す（$82:CBA3・A594）
SHOTS = {
    'v1': ('st_s2_gate', (0x3DC0,), 1), 'v2': ('st_s3_k46', X(0x2B2C), 1), 'v3': ('st_s3_k46', X(0x2B2C), 1), 'v5': ('st_s5_play', X(0x2968), 1), 'v6': ('st_s6_late', X(0x2968), 1), 'v7': ('st_sc07_boss', X(0x2900), 1), 'v8': ('st_sc08_play', X(0x2D24), 1),
    'v12': ('st_sc12_play', X(0x298C), 1), 'v13': ('st_sc13_play', X(0x298C), 1), 'v14': ('st_sc14_play', X(0x3B68), 1), 'v14bit': ('st_sc14_play', X(0x3BCC), 1), 'v16': ('st_sc16_play', X(0x2B26), 1), 'v16man': ('st_sc16_play', (0x3B26,), 1),
    'v17': ('st_sc17_play', (0x3D6C, 0x3D6E), 2), 'v17fly': ('st_sc17_play', (0x3988,), 1),
    'v8side': ('st_sc08_play', (0x25AE, 0xE5AE), 1), 'v8slant': ('st_sc08_play', (0x25CC, 0xE5CC), 1), 'v8down': ('st_sc08_play', (0x25CE, 0xE5CE), 1),
    'mis7': ('st_sc07_11', (0x2D04,), 1), 'fall': ('st_sc07_11', (0x2D2C,), 1), 'falldn': ('st_sc07_11', (0x2D2E,), 1),
    'v7bat': ('st_sc07_11', (0x314E, 0x316E), 4), 'drop6': ('st_s6_late', X(0x2B46), 1), 'lob30up': ('st_sc07_boss', (0x396E,), 1), 'lob30': ('st_sc07_boss', (0x39A2, 0x39A0, 0x39A0, 0x394E), 4), 'drop11': ('st_sc11_guns_shot', (0x2B6A,), 1),
    'bounce': ('st_sc09_late', (0x292A, 0x6908, 0x690A, 0xE908, 0xA92A, 0xA908, 0x290A, 0x2908), 2), 'beam32': ('st_sc07_11', Y(0x216A), 1), 'beam32mid': ('st_sc07_11', (0x2168, 0xE168), 1),
}

def one(P, v):
    im = Image.new('RGBA', (16, 16))
    for t in range(4):
        T = tile4(P['vram'], 0x8000 + ((v & 0x1FF) + (t & 1) + 16 * (t >> 1)) * 32)
        for y in range(8):
            for x in range(8):
                if not T[y, x]: continue
                a, b = (t & 1) * 8 + x, (t >> 1) * 8 + y
                im.putpixel((15 - a if v & 0x4000 else a, 15 - b if v & 0x8000 else b), (*rgb555(P['cg'][128 + 16 * (v >> 9 & 7) + T[y, x]]), 255))
    return im

if __name__ == '__main__':
    e = Emu('v'); out = os.path.join(ROOT, 'sprites', 'shots'); os.makedirs(out, exist_ok=True); P = {}
    for name, (st, words, hold) in SHOTS.items():
        if st not in P: e.load(open(os.path.join(ROOT, 'romdata', 'states', st + '.bin'), 'rb').read()); P[st] = parse2(e.save())
        while not any(P[st]['cg'][129:]): e.step(); P[st] = parse2(e.save())   # 暗くしてある状態（場面 8）は、明るくなるまで進める
        fr = [one(P[st], v) for v in words for _ in range(hold)]; im = Image.new('RGBA', (16 * len(fr), 16))
        for i, f in enumerate(fr): im.paste(f, (16 * i, 0))
        im.save(os.path.join(out, name + '.png'))
