#!/usr/bin/env python3
"""ステージ1 の当たり（assets/original/stage1data.js の rects）を、面の当たりの表から作り直す。python3 tools/make_stage1.py
元は assets/original/romdata/scenes/scene_00_attr.npy（ブロックごとの当たり）。ますの読み方は tools/tiles.py（3 作品で共通）。配置 objs と原点 px0・py0 は、今のファイルのまま残す。
絵の左端は原作の横 968。地図は横に 1 周するので、968 より右の最初のます（横 976 ＝ 絵の x 8）から 1 周ぶんを並べる。"""
import json, os, re
import numpy as np
import tiles
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = np.load(os.path.join(root, 'assets', 'original', 'romdata', 'scenes', 'scene_00_attr.npy'))
LEFT, T = 968, tiles.T; c0 = -(-LEFT // T); dx = c0 * T - LEFT; A = np.roll(A, -c0, axis=1); H, W = A.shape
rects = [[r[0] + dx, r[1], r[2] + dx, *r[3:]] for r in tiles.rects(H, W, lambda c, r: tiles.valken(int(A[r, c])))]
p = os.path.join(root, 'assets', 'original', 'stage1data.js'); t = open(p, encoding='utf-8').read()
t, n = re.subn(r'rects: \[\[.*?\]\]', lambda m: 'rects: ' + json.dumps(rects, separators=(',', ':')), t, flags=re.S); assert n == 1
open(p, 'w', encoding='utf-8').write(t); print('rects', len(rects))
