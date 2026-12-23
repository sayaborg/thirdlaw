#!/usr/bin/env python3
"""ステージ1 の当たり（assets/original/stage1data.js の rects）を、面の当たりの表から作り直す。python3 tools/make_stage1.py
hole：面の終わりに床に空く穴の書きかえ（FLD の patch の行。romtools/valken_hole.py）。brk：配置表の何番目か → 固定砲台が壊れると書きかわるます（tools/breaks.py。検証 407.2）。
元は assets/original/romdata/scenes/scene_00_attr.npy（ブロックごとの当たり）。ますの読み方は tools/tiles.py（3 作品で共通）。配置 objs と原点 px0・py0 は、今のファイルのまま残す。
絵の左端は原作の横 968。地図は横に 1 周するので、968 より右の最初のます（横 976 ＝ 絵の x 8）から 1 周ぶんを並べる。"""
import json, os, re
import numpy as np
import tiles, breaks
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = np.load(os.path.join(root, 'assets', 'original', 'romdata', 'scenes', 'scene_00_attr.npy'))
A0 = A; LEFT, T = 968, tiles.T; c0 = -(-LEFT // T); dx = c0 * T - LEFT; A = np.roll(A, -c0, axis=1); H, W = A.shape
rects = [[r[0] + dx, r[1], r[2] + dx, *r[3:]] for r in tiles.rects(H, W, tiles.valken_map(A))]
p = os.path.join(root, 'assets', 'original', 'stage1data.js'); t = open(p, encoding='utf-8').read()
t, n = re.subn(r'rects: \[\[.*?\]\]', lambda m: 'rects: ' + json.dumps(rects, separators=(',', ':')), t, flags=re.S); assert n == 1
# 穴：書きかわるます。中ほどの板（下へたれた床の残り。当たりの値 88・98 の行 2・3、列 3〜8）は、奥に見えるだけの絵とみて当たりを抜く【案】（原作は自機が当たりを見ずに通りぬける。残すと通れない）
B = np.load(os.path.join(root, 'assets/original/romdata/scenes/scene_00_hole.npy')).copy(); B[2:4, 3:9] = 0
x0, y0 = [v * T for v in json.load(open(os.path.join(root, 'assets/original/romdata/scenes/scene_00_hole.json')))['at']]; h, w = B.shape
hole = {'cut': [[x0, y0, x0 + w * T, y0 + h * T]], 'add': [[r[0] + x0, r[1] + y0, r[2] + x0, r[3] + y0, r[4], *[v + y0 for v in r[5:]]] for r in tiles.rects(h, w, tiles.valken_map(B))]}
objs = json.loads(re.search(r'objs: (\[\[.*?\]\])', t, re.S)[1]); brk = breaks.objs_rows(0, A0, objs, (0x0A,)); hole['cells'] = hole['cut']; hole['at'] = [x0, y0]; hole['pic'] = 'vx_s1hole'
t = re.sub(r'\n  (hole|brk|brkPic): .*', '', t); t, n = re.subn(r'\n};\nif', lambda m: '\n  hole: ' + json.dumps(hole, separators=(',', ':')) + ',   // 面の終わりの床の穴（原作の地図の px）\n  brkPic: "v00brk", brk: ' + json.dumps(brk, separators=(',', ':')) + ',   // 砲台が壊れると書きかわるます（tools/breaks.py）' + m[0], t); assert n == 1
open(p, 'w', encoding='utf-8').write(t); print('rects', len(rects))
