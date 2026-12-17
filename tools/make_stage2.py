#!/usr/bin/env python3
"""ステージ2（軌道の巣窟）の当たりと配置を assets/original/stage2data.js に書き出す。
  python3 tools/make_stage2.py
元は assets/original/romdata/scenes/ の scene_01_attr.npy（ブロックごとの当たり）と objects.json（配置表）。
前半（マップ x 2130 より左）は、原作で画面に出る上 14 行だけが本物。それより下は使われない埋め草なので捨てる。
"""
import os, json
import numpy as np
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sc = os.path.join(root, 'assets', 'original', 'romdata', 'scenes')
A = np.load(os.path.join(sc, 'scene_01_attr.npy')) != 0
H, W = A.shape
A[14:, :134] = False
rects = []
open_ = {}
for r in range(H):
    runs = []
    c = 0
    while c < W:
        if A[r, c]:
            c0 = c
            while c < W and A[r, c]:
                c += 1
            runs.append((c0, c))
        else:
            c += 1
    nxt = {}
    for run in runs:
        if run in open_:
            nxt[run] = open_.pop(run)
        else:
            nxt[run] = r
    for run, r0 in open_.items():
        rects.append([run[0] * 16, r0 * 16, run[1] * 16, r * 16])
    open_ = nxt
for run, r0 in open_.items():
    rects.append([run[0] * 16, r0 * 16, run[1] * 16, H * 16])
rects.sort()
objs = json.load(open(os.path.join(sc, 'objects.json')))['1']
# 絵の大きさと基準点 [幅, 高さ, 基準 x, 基準 y]
art = {"s2rock": [27, 25, 12, 13], "s2e1e": [32, 31, 16, 14], "s2e22": [59, 49, 26, 23], "s2boss": [128, 96, 40, 71], "s2bossrock": [32, 32, 16, 14], "s2turret": [16, 16, 8, 8], "s2mine": [32, 16, 16, 8], "s2mineB": [32, 13, 16, 5], "s2e28": [59, 49, 27, 24]}
# 種類 $1E・$20 の目標の点（$84:A87D。検証 88 章。プ＋実）：x ＝ 128 ＋ (r & 63) ＋ C。y ＝ base ＋ (r & mask) ＋ C（C は乱数の足し算の桁上がり 0 か 1）。
#  y の [base, mask] は表 $83:9F0A を、地図の x の区切り（min(地図の x, $800) ÷ 256。0〜8）と機体の ＋28 のビット 2（0 上の組・1 下の組）で引く
# ステージ2 のボス（検証 92・93 章。プ＋実）。
#  tt：段の時刻表 $83:9ECE（6 バイトずつ：時刻、書く欄、値）。数え ＋12 がその時刻になったら欄に値を書く。終わりの行のあとは数えを 0 にし、loop 番目の行（時刻 128）へ戻る。
#   欄 aim＝＋28（向かう点の選び方）：'grab'＝$A646（出てくる段を終える）・0＝$A65A・1＝$A66B（B2T.mode の番号）・None＝$A6BE（選ばない）。
#   欄 lay＝＋10（岩の並び）：'tbl'＝$A6C3（表の並びを数えのビット 8 で入れかえる）・'ring'＝$A6DB（輪）・'end'＝$A701（輪を終える）・None＝$A6BE。
#  rocks：岩の番号 0〜7 の並び（ボスからの px）。tbl は表 $83:9E6E と $83:9E8E、ring は表 $83:9EAE の [角度（256 で 1 周）, 半径]
boss = {"tt": [[96, "aim", "grab"], [128, "aim", 0], [144, "lay", "tbl"], [400, "lay", "ring"], [560, "aim", None], [608, "aim", 1], [768, "lay", "end"], [784, "lay", "tbl"], [1056, "lay", None]], "loop": 1,
        "rocks": {"tbl": [[[-72, -80], [-72, 32], [-24, -96], [-24, 48], [24, -112], [24, 64], [72, -128], [72, 80]],
                          [[-56, -208], [-64, -162], [-72, -116], [-80, -76], [-56, 96], [-64, 50], [-72, 4], [-80, -36]]],
                  "ring": [[0, 127], [32, 127], [64, 127], [96, 127], [128, 127], [160, 127], [192, 127], [224, 127]]}}
aim = {"x": [128, 63], "every": 64, "y": [[[0, 127], [96, 127]], [[0, 127], [96, 63]], [[80, 63], [128, 63]], [[0, 63], [160, 63]], [[0, 63], [160, 63]], [[0, 127], [32, 127]], [[96, 63], [128, 63]], [[0, 63], [160, 63]], [[0, 127], [96, 127]]]}
dump = lambda o: json.dumps(o, separators=(',', ':'))
out = ("// ステージ2（軌道の巣窟）のデータ。tools/make_stage2.py が作る。手で直さない。\n"
       "// rects：当たりの四角 [x0, y0, x1, y1]（マップの px、左上原点）。objs：原作の配置表 [種類, x, y, 副番号]（x は進んだ距離 $7E19CC の値）。\n"
       "// art：絵の大きさと基準点 [幅, 高さ, 基準 x, 基準 y]。aim：種類 $1E・$20 の目標の点の選び方（$84:A87D・表 $83:9F0A）。boss：ボスの段の時刻表と岩の並び（$83:9ECE・$83:9E6E・$83:9E8E・$83:9EAE）\n"
       "const STAGE2 = {\n  W: %d, H: %d, loopW: 2048, loops: 3, gateX: 2130,\n  objs: %s,\n  rects: %s,\n  art: %s,\n  aim: %s,\n  boss: %s,\n};\n"
       "if (typeof module !== 'undefined') module.exports = { STAGE2 };\n") % (W * 16, H * 16, dump(objs), dump(rects), dump(art), dump(aim), dump(boss))
# 原作から取り出したデータなので、assets/original/ の中に置く（src/ には写さない）
open(os.path.join(root, 'assets', 'original', 'stage2data.js'), 'w', encoding='utf-8').write(out)
print('rects', len(rects), 'objs', len(objs))
