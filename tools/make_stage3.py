#!/usr/bin/env python3
"""ステージ3（アーク・ノバ）の当たりと配置を assets/original/stage3data.js に書き出す。
  python3 tools/make_stage3.py
元は assets/original/romdata/scenes/ の scene_02_attr.npy（艦の外）・scene_03_attr.npy（艦内）と objects.json（配置表）。
ますの値の読み方と、四角へのまとめ方は tools/tiles.py（3 作品で共通）。
〔訂正 試作 352〕前はここに別の読み方があり、ゆるい坂・急な坂をつまった箱、天井の坂を空きにしていた（検証 317.3）
"""
import os, json
import numpy as np
import tiles
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sc = os.path.join(root, 'assets', 'original', 'romdata', 'scenes')
objs_all = json.load(open(os.path.join(sc, 'objects.json')))


rects_of = lambda A: tiles.rects(*A.shape, tiles.valken_map(A))


# 艦の外の「壊せる区画」（種類 00）：副番号ごとの耐久力と当たりの箱 [x, 幅, y, 高さ]（原作の表 $83:EDD6・$83:EDE8）。
# 壊れると地図のますが書きかわる：副番号ごとの表 BRK（romtools/valken_breaks.py。検証 371.1。プ＋実）。書きかえ後のますに当たりは無い（値 0）。
#  〔訂正 試作 393〕前は「箱を上下に 16 px 広げた中の当たりが消える」とみなしていて【仮】、1 段多く消え、副番号 C は床まで消えていた
BRK = json.load(open(os.path.join(sc, 'breaks.json'))); assert not any(BRK['attr'].values())
SEC = {0: (280, -28, 56, -12, 72), 2: (200, -56, 112, -72, 96), 4: (200, -60, 120, -56, 80), 6: (200, -60, 120, -8, 32), 8: (200, -60, 120, -8, 48),
       10: (200, -60, 120, -8, 32), 12: (120, -24, 64, -8, 16), 14: (1400, -56, 128, -24, 128), 16: (300, -8, 32, -8, 32)}
out = {}
for key, scene in (('out', 2), ('inn', 3)):
    A = np.load(os.path.join(sc, 'scene_%02d_attr.npy' % scene))
    H, W = A.shape
    secs = []
    if key == 'out':
        A = A.copy()
        for i, o in enumerate(objs_all[str(scene)]):
            if o[0] != 0x00:
                continue
            hp, bx, bw, by, bh = SEC[o[3]]
            cells = []
            for n, dx, dy in BRK['rows'][str(o[3])]:   # 書きかえる順
                r, c = (o[2] + dy) // 16, (o[1] + dx) // 16
                if 0 <= r < H and 0 <= c < W:
                        cells.append([c * 16, r * 16, [[c * 16 + q[0], r * 16 + q[1], c * 16 + q[2], r * 16 + q[3], q[4]] + [r * 16 + y for y in q[5:]] for q in rects_of(A[r:r + 1, c:c + 1])], BRK['pics'].index(n) if n else -1]); A[r, c] = 0
            secs.append(dict(i=i, x=o[1], y=o[2], sub=o[3], hp=hp, box=[o[1] + bx, o[2] + by, o[1] + bx + bw, o[2] + by + bh], cells=cells))
    out[key] = dict(W=W * 16, H=H * 16, rects=rects_of(A), objs=objs_all[str(scene)], secs=secs)
    print(key, 'rects', len(out[key]['rects']), 'objs', len(out[key]['objs']))
dump = lambda o: json.dumps(o, separators=(',', ':'))
txt = ("// ステージ3（アーク・ノバ）のデータ。tools/make_stage3.py が作る。手で直さない。\n"
       "// out：艦の外（原作の場面 2）、inn：艦内（場面 3）。rects：当たりの四角（形は tools/tiles.py）。\n"
       "// objs：原作の配置表 [種類, x, y, 副番号]（マップの px）。secs：壊せる区画（box は当たり、cells は壊れると書きかわるます [x, y, [そのますの消える当たりの四角], 書きかえ後の絵の番号（s3brk の何番目か。-1 は空き）]）\n"
       "const STAGE3 = %s;\n"
       "if (typeof module !== 'undefined') module.exports = { STAGE3 };\n") % dump(out)
# 原作から取り出したデータなので、assets/original/ の中に置く（src/ には写さない）
open(os.path.join(root, 'assets', 'original', 'stage3data.js'), 'w', encoding='utf-8').write(txt)
