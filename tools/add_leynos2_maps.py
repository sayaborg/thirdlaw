#!/usr/bin/env python3
"""レイノス2 の地形の絵（assets/original/bg/leynos2/map_m<N>.png。romtools/leynos2_maps.py が作る）から、試作の場面の範囲を切り出して
assets/original/art.json に vs21〜vs27 として入れる。原作の絵。assets/original の外へは出さない。
範囲は tools/make_valken_scenes.py の L2M。引く位置は当たりと同じ式（tools/tiles.py の leynos2_at。基点は絵のもの）。〔訂正 試作 353〕前は基点を引かず、任務 1・5・6 の絵がずれていた（検証 318）。
任務 7 は地形の絵が無い（本体は物体）ので入れない。任務 6 は大きい（4500 万画素）ので、1024 px 四方に分けて入れる。
物より手前に出る点の型紙 map_m<N>[_z<k>]_front.png（検証 411.4）も、同じ切り出しで pri_<絵の名前> として入れる。
区域（任務の途中で読みこむ置き場の表と地形。検証 69・75 章）の絵 map_m<N>_z<k>.png も同じ決まりで切り出し、名前の後ろに z<k> を付ける（vs22z1 など。ページは今の区域の番号 s.zk で選ぶ）。
〔試作 258〕前は任務 5 も「地形の絵がほぼ無い」として入れていなかったが、任務 5 には当たりの地形（区域で入れかわる。検証 69.4）があり、その絵も入れる。"""
import json, io, base64, re, os
import tiles
from pics import bits
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
src = open('tools/make_valken_scenes.py', encoding='utf-8').read(); i = src.index('L2M = ['); j = src.index('\n', src.index('\n', i) + 1); ns = {}; exec(src[i:j], ns); L2M = ns['L2M']
art = json.load(open('assets/original/art.json')); BASE = json.load(open('assets/original/romdata/leynos2/map_base.json'))
for k in [k for k in art if re.fullmatch(r'(pri_)?vs2\d(z\d+)?(t[\d_]*)?', k)]: del art[k]
def save(im, b, front): bits(im, b) if front else im.save(b, 'PNG', optimize=True)
for m, z, F in [(m, z, F) for m in (1, 2, 3, 4, 5, 6) for z in range(9) for F in ('', '_front') if os.path.exists('assets/original/bg/leynos2/map_m%d%s%s.png' % (m, '_z%d' % z if z else '', F))]:
    c = L2M[m - 1]; im = Image.open('assets/original/bg/leynos2/map_m%d%s%s.png' % (m, '_z%d' % z if z else '', F)).convert('RGBA'); name = '%svs%02d%s' % ('pri_' if F else '', 20 + m, 'z%d' % z if z else ''); W, H = c['W'], c['H']; out = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ox, oy = tiles.leynos2_at(c['X0'], c['Y0'], BASE[str(m)][z]['pic'], im.width, im.height)
    for ty in range(-1, H // im.height + 2):
        for tx in range(-1, W // im.width + 2): out.paste(im, (tx * im.width - ox, ty * im.height - oy))
    if W * H > 20_000_000:      # 大きい地図は 1024 px 四方に分けて入れる（ページは見えている所だけ描く）
        n = 0; b = io.BytesIO(); Image.new('RGBA', (1, 1)).save(b, 'PNG'); art[name + 't'] = 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode(); tot = 0
        for ty in range((H + 1023) // 1024):
            for tx in range((W + 1023) // 1024):
                ti = out.crop((tx * 1024, ty * 1024, min(W, tx * 1024 + 1024), min(H, ty * 1024 + 1024)))
                if not ti.getbbox(): continue
                b = io.BytesIO(); save(ti, b, F); art[name + 't%d_%d' % (tx, ty)] = 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode(); n += 1; tot += len(b.getvalue())
        print(name, out.size, '分けた絵', n, '枚', tot // 1024, 'KB'); continue
    b = io.BytesIO(); save(out, b, F); art[name] = 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode(); print(name, out.size, len(b.getvalue()) // 1024, 'KB')
# 遠くの景色（romtools/leynos2_far.py）
for k in [k for k in art if k.startswith('far_l2_')]: del art[k]
for k in sorted({q['pic'] for q in json.load(open('assets/original/romdata/leynos2/far.json')).values()}): art['far_l2_' + k] = 'data:image/png;base64,' + base64.b64encode(open('assets/original/bg/leynos2/far_%s.png' % k, 'rb').read()).decode()
json.dump(art, open('assets/original/art.json', 'w'))
