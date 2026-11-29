#!/usr/bin/env python3
"""ヴァルケンの残りの場面（4〜17。8 は地図がないので、空だけの場面として足す）の当たりと地図の絵を、試作が読める形に書き出す。地形だけ（敵・仕掛け・進行はない）。
  python3 tools/make_valken_scenes.py -> assets/original/vscenes.js と assets/original/art.json（vs04 など）
元は assets/original/romdata/scenes/ の scene_XX_attr.npy（当たり）、scene_XX.png（地図の絵）、info.json（記録したときの画面と自機の位置）。
当たりの値の読み方は tools/make_stage3.py と同じ（その rects_of を使う）。原作から取り出したものなので assets/original の外へは出さない。"""
import os, json, re, io, base64
import numpy as np
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sc = os.path.join(root, 'assets', 'original', 'romdata', 'scenes')
src = open(os.path.join(root, 'tools', 'make_stage3.py'), encoding='utf-8').read()
exec(re.search(r'^def rects_of\(A\):.*?^    return sorted\(rects\) \+ slopes\n', src, re.S | re.M).group(0))
info = json.load(open(os.path.join(sc, 'info.json')))
# 場面 → ステージ（解析 15〜20）。重力：場面 4（艦の外壁）は無重力＋磁石の靴。5・6（大気圏突入）は原作では落ちていく場面で、ここでは選んだ重力のまま（仮）
NAMES = {4: '3 アーク・ノバ（外壁・エンジン）', 5: '4 大気圏突入（前）', 6: '4 大気圏突入（後）', 7: '5 黄昏の追撃', 9: '6 銃火山脈（1）', 10: '6 銃火山脈（2）', 11: '6 銃火山脈（3）',
         12: '7 兵士達の終幕（1）', 13: '7 兵士達の終幕（2）', 14: '7 兵士達の終幕（3）', 15: '7 兵士達の終幕（4）', 16: '7 兵士達の終幕（5）', 17: '7 兵士達の終幕（6）'}
ap = os.path.join(root, 'assets', 'original', 'art.json'); art = json.load(open(ap)); out = {}
for n, name in NAMES.items():
    A = np.load(os.path.join(sc, 'scene_%02x_attr.npy' % n)); H, W = A.shape; q = info[str(n)]
    cy = q['cam'][1] - 65536 if q['cam'][1] > 32767 else q['cam'][1]
    st = [q['cam'][0] + q['player'][0], cy + q['player'][1]]
    out[n] = {'name': name, 'W': W * 16, 'H': H * 16, 'start': st, 'zeroG': n == 4, 'rects': rects_of(A)}
    art['vs%02d' % n] = 'data:image/png;base64,' + base64.b64encode(open(os.path.join(sc, 'scene_%02x.png' % n), 'rb').read()).decode()
    print(n, name, 'px', W * 16, H * 16, 'rects', len(out[n]['rects']), 'start', st)
# 場面 8（ステージ5 の後半：打ち上がったシャトルを追う）は地図を持たない。空だけの場面として足す（大きさと開始の位置はこちらで決めた仮のもの。縦に長い空で、下の端の床から始まる）
out[8] = {'name': '5 黄昏の追撃（シャトルを追う）', 'W': 512, 'H': 8192, 'start': [256, 8100], 'zeroG': False, 'rects': [], 'sky': True}
out = dict(sorted(out.items()))
json.dump(art, open(ap, 'w'))
txt = ('// ヴァルケンの残りの場面（地形だけ）のデータ。tools/make_valken_scenes.py が作る。手で直さない。\n'
       '// rects：当たり [x0, y0, x1, y1, すり抜け, 左の上面, 右の上面]（地図の px、左上原点。坂だけ 7 個）。start：記録したときの自機の位置（地図の px）\n'
       'const VSCENES = ' + json.dumps(out, separators=(',', ':'), ensure_ascii=False) + ';\nif (typeof module !== \'undefined\') module.exports = { VSCENES };\n')
open(os.path.join(root, 'assets', 'original', 'vscenes.js'), 'w', encoding='utf-8').write(txt)
