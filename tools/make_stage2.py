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
aim = {"x": [128, 63], "every": 64, "y": [[[0, 127], [96, 127]], [[0, 127], [96, 63]], [[80, 63], [128, 63]], [[0, 63], [160, 63]], [[0, 63], [160, 63]], [[0, 127], [32, 127]], [[96, 63], [128, 63]], [[0, 63], [160, 63]], [[0, 127], [96, 127]]]}
dump = lambda o: json.dumps(o, separators=(',', ':'))
out = ("// ステージ2（軌道の巣窟）のデータ。tools/make_stage2.py が作る。手で直さない。\n"
       "// rects：当たりの四角 [x0, y0, x1, y1]（マップの px、左上原点）。objs：原作の配置表 [種類, x, y, 副番号]（x は進んだ距離 $7E19CC の値）。\n"
       "// art：絵の大きさと基準点 [幅, 高さ, 基準 x, 基準 y]。aim：種類 $1E・$20 の目標の点の選び方（$84:A87D・表 $83:9F0A）\n"
       "const STAGE2 = {\n  W: %d, H: %d, loopW: 2048, loops: 3, gateX: 2130,\n  objs: %s,\n  rects: %s,\n  art: %s,\n  aim: %s,\n};\n"
       "if (typeof module !== 'undefined') module.exports = { STAGE2 };\n") % (W * 16, H * 16, dump(objs), dump(rects), dump(art), dump(aim))
# 原作から取り出したデータなので、assets/original/ の中に置く（src/ には写さない）
open(os.path.join(root, 'assets', 'original', 'stage2data.js'), 'w', encoding='utf-8').write(out)
print('rects', len(rects), 'objs', len(objs))
