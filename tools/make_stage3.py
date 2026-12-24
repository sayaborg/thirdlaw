#!/usr/bin/env python3
"""ステージ3（アーク・ノバ）の当たりと配置を assets/original/stage3data.js に書き出す。
  python3 tools/make_stage3.py
元は assets/original/romdata/scenes/ の scene_02_attr.npy（艦の外）・scene_03_attr.npy（艦内）と objects.json（配置表）。
ますの値の読み方と、四角へのまとめ方は tools/tiles.py（3 作品で共通）。
〔訂正 試作 352〕前はここに別の読み方があり、ゆるい坂・急な坂をつまった箱、天井の坂を空きにしていた（検証 317.3）
"""
import os, json
import numpy as np
import tiles, breaks
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sc = os.path.join(root, 'assets', 'original', 'romdata', 'scenes')
objs_all = json.load(open(os.path.join(sc, 'objects.json')))


rects_of = lambda A: tiles.rects(*A.shape, tiles.valken_map(A))


# 艦の外の「壊せる区画」（種類 00）：副番号ごとの耐久力・得点・当たりの箱 [x, 幅, y, 高さ]（原作の表 $83:EDD6・$83:EE30・$83:EDE8。得点は検証 587.3）。
# 壊れると地図のますが書きかわる（tools/breaks.py。検証 371.1。プ＋実）。書きかえ後のますに当たりは無い（値 0）。
#  〔訂正 試作 443〕前は、書きかわるますを始めから地形より抜き、別の箱で持っていた。今はほかの面と同じく、壊れた時に地形を書きかえる
#  〔訂正 試作 393〕前は「箱を上下に 16 px 広げた中の当たりが消える」とみなしていて【仮】、1 段多く消え、副番号 C は床まで消えていた
#  箱は 1 つの物に 1〜3 行ある（次の行の始めの語が奇数なら終わり。検証 572.2。プ＋実）
SEC = {2: (200, 200, [[-56, 112, -72, 96], [-40, 80, -88, 16], [-40, 80, 24, 16]]), 4: (200, 120, [[-60, 120, -56, 80], [-40, 80, 22, 20]]), 6: (200, 80, [[-60, 120, -8, 32], [-40, 80, 22, 20]]),
       8: (200, 80, [[-60, 120, -8, 48], [-42, 84, -26, 20]]), 10: (200, 60, [[-60, 120, -8, 32], [-42, 84, -26, 20]]), 12: (120, 100, [[-24, 64, -8, 16]])}
out = {}
for key, scene in (('out', 2), ('inn', 3)):
    A = np.load(os.path.join(sc, 'scene_%02d_attr.npy' % scene))
    H, W = A.shape
    secs = []
    if key == 'out':
        for i, o in enumerate(objs_all[str(scene)]):
            if o[0] != 0x00:
                continue
            hp, pts, box = SEC[o[3]]
            secs.append(dict(i=i, x=o[1], y=o[2], sub=o[3], hp=hp, pts=pts, box=box, cells=breaks.rows(scene, A, *o), edge=breaks.rows(scene, A, *o, key='edge')))
    out[key] = dict(W=W * 16, H=H * 16, rects=rects_of(A), objs=objs_all[str(scene)], secs=secs, **({'brkPic': 'v02brk', 'brk': breaks.objs_rows(scene, A, objs_all[str(scene)], (0x0A,))} if key == 'out' else {}))
    print(key, 'rects', len(out[key]['rects']), 'objs', len(out[key]['objs']))
dump = lambda o: json.dumps(o, separators=(',', ':'))
txt = ("// ステージ3（アーク・ノバ）のデータ。tools/make_stage3.py が作る。手で直さない。\n"
       "// out：艦の外（原作の場面 2）、inn：艦内（場面 3）。rects：当たりの四角（形は tools/tiles.py）。\n"
       "// objs：原作の配置表 [種類, x, y, 副番号]（マップの px）。secs：壊せる区画（box は置いた点 x・y からの当たりの箱の行、cells は壊れると書きかわるます、edge は同時に書きかわる、つながっていた壁の縁。形は tools/breaks.py）。brk：配置表の何番目か → 壊れると書きかわるます。brkPic：書きかえ後の絵\n"
       "const STAGE3 = %s;\n"
       "if (typeof module !== 'undefined') module.exports = { STAGE3 };\n") % dump(out)
# 原作から取り出したデータなので、assets/original/ の中に置く（src/ には写さない）
open(os.path.join(root, 'assets', 'original', 'stage3data.js'), 'w', encoding='utf-8').write(txt)
