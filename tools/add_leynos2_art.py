#!/usr/bin/env python3
"""レイノス2 の敵の絵（assets/original/sprites/leynos2/。romtools/leynos2_sprites.py が作る）を、assets/original/art.json に vx_l2_<任務>_<処理の番地> で入れる。
原作の絵。assets/original の外へは出さない。同じ（任務、処理）に色の組が複数あるときは、その処理の物体の近くで見た回数がいちばん多い絵を使う。試作の敵は、配置のデータの処理の番地でこの絵を引く。"""
import json, io, base64
from PIL import Image
d = 'assets/original/sprites/leynos2/'; ix = json.load(open(d + 'index.json')); art = json.load(open('assets/original/art.json')); pick = {}
for k in [k for k in art if k.startswith('vx_l2_')]: del art[k]
for name, v in ix.items():
    m, pal, h = name.split('_')
    if h == 'none' or v['size'][0] > 420: continue
    if int(pal[1:], 16) < 0x40: continue                      # 色の組 00〜3F は文字や計器
    key = (m[1:], h.lstrip('0')); a = (v['votes'].get(h, 0), v['size'][0] * v['size'][1])
    if key not in pick or a > pick[key][0]: pick[key] = (a, name)
for (m, h), (a, name) in sorted(pick.items()):
    art['vx_l2_%s_%s' % (m, h)] = 'data:image/png;base64,' + base64.b64encode(open(d + name + '.png', 'rb').read()).decode(); print('vx_l2_%s_%s' % (m, h), name, ix[name]['size'])
# 配置のデータが持つ番地は「その種類の始めの処理」で、絵を集めたときの番地は「動いている最中の処理」（始めの少し先）。
# 同じ任務の中で、始めの番地より先でいちばん近い（0x400 より近い）ものを、その種類の絵とする【推定。処理を読んで確かめたものではない】
import re
vs = open('assets/original/vscenes.js', encoding='utf-8').read()
for m in range(1, 8):
    i = vs.index('"%d":' % (20 + m)); seg = vs[i:vs.index('"%d":' % (21 + m)) if m < 7 else len(vs)]
    for init in sorted(set(re.findall(r'"(60A[0-9A-F]{4})"', seg))):
        c = [(int(h, 16) - int(init, 16), h) for (mm, h) in pick if mm == str(m) and 0 <= int(h, 16) - int(init, 16) < 0x400]
        if c and ('vx_l2_%d_%s' % (m, init)) not in art: h = min(c)[1]; art['vx_l2_%d_%s' % (m, init)] = art['vx_l2_%d_%s' % (m, h)]; print('  種類 %s ← %s' % (init, h))
        elif not c: print('  種類 %s：絵なし（任務 %d）' % (init, m))
json.dump(art, open('assets/original/art.json', 'w'))
