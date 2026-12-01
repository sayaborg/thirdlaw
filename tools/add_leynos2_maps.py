#!/usr/bin/env python3
"""レイノス2 の地形の絵（assets/original/bg/leynos2/map_m<N>.png。romtools/leynos2_maps.py が作る）から、試作の場面の範囲を切り出して
assets/original/art.json に vs21〜vs27 として入れる。原作の絵。assets/original の外へは出さない。
範囲は tools/make_valken_scenes.py の L2M と同じ決まり：地図の座標＝（原作の座標＋1024）を地図の大きさで割った余り（端でくり返す）。
任務 5・7 は地形の絵がほぼ無い（艦や本体は物体）ので入れない。任務 6 は大きすぎる（4500 万画素）ので入れない。"""
import json, io, base64, re, os
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
src = open('tools/make_valken_scenes.py', encoding='utf-8').read(); i = src.index('L2M = ['); j = src.index('\n', src.index('\n', i) + 1); ns = {}; exec(src[i:j], ns); L2M = ns['L2M']
art = json.load(open('assets/original/art.json'))
for m in (1, 2, 3, 4):
    c = L2M[m - 1]; im = Image.open('assets/original/bg/leynos2/map_m%d.png' % m).convert('RGBA'); W, H = c['W'], c['H']; out = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ox, oy = (c['X0'] + 1024) % im.width, (c['Y0'] + 1024) % im.height
    for ty in range(-1, H // im.height + 2):
        for tx in range(-1, W // im.width + 2): out.paste(im, (tx * im.width - ox, ty * im.height - oy))
    b = io.BytesIO(); out.save(b, 'PNG', optimize=True); art['vs%02d' % (20 + m)] = 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode(); print('任務', m, out.size, len(b.getvalue()) // 1024, 'KB')
json.dump(art, open('assets/original/art.json', 'w'))
