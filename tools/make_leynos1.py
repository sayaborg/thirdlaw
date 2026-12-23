#!/usr/bin/env python3
"""レイノス 1 面目の当たりを assets/original/leynos1data.js に、敵の絵を assets/original/art.json に書き出す（地図の絵は、ほかの面と同じ tools/make_leynos.py が lyfg_1 に入れる）。
もとは assets/original/romdata/leynos/stage1_map.json（romtools/leynos_map.py が ROM から取り出した地形の種類）と assets/original/bg/leynos_s1_fg.png。
どれも原作から取り出したものなので assets/original の外へは出さない。
地形の種類の読み方と、四角（rects）の形は tools/tiles.py（3 作品で共通）。"""
import json, os, io, base64
import tiles
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
M = json.load(open(os.path.join(root, 'assets/original/romdata/leynos/stage1_map.json')))
A, R, C, T = M['attr'], M['rows'], M['cols'], 16
# 原作の機体は「物体の中心」で地形を見る（自機は足元がその 16 px 下に描かれる）。THIRD LAW は足の裏で地面を踏むので、当たりを 16 px 下げて、絵の地面と足元を合わせる
OFF = 16
out = tiles.rects(R, C, lambda c, r: tiles.leynos(A[r][c]), OFF)
# 敵の絵（romtools/leynos_cap.py と、艦の本体は背景の A 面から取り出したもの）。art：[絵の名前, 物体の中心にあたる絵の中の点 x, y]
from PIL import Image
import numpy as np
def pic(path, cx, cy, box=None, right=False):
    im = Image.open(os.path.join(root, 'assets/original/sprites/leynos', path)).convert('RGBA'); bx, by = (box[0], box[1]) if box else (0, 0)
    if right: im = im.transpose(Image.FLIP_LEFT_RIGHT); cx = im.width - 1 - cx   # 右向きに撮れた絵：art.json の絵は左向きにそろえる（画面は物の向き face だけで返す。試作 434）
    if box: im = im.crop(box)   # 取り込んだ画面には近くの別の物体も写っているので、その物体だけの範囲に切る
    a = np.array(im)[:, :, 3]; ys, xs = np.nonzero(a)
    x0, y0 = int(xs.min()), int(ys.min()); im = im.crop((x0, y0, int(xs.max()) + 1, int(ys.max()) + 1)); b = io.BytesIO(); im.save(b, 'PNG')
    return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode(), [cx - bx - x0, cy - by - y0]
# [絵のファイル, 物体の中心（None は絵の中央）, 切る範囲, 右向きに撮れた絵か]。艦：物体の中心は絵の左上から (79, 12)（実機の画面で、物体の位置と絵の位置を突き合わせた値）
PICS = {'lysuit': ('esuit_03.png', None, None), 'lyfly': ('flyer_00.png', None, None), 'lyship': ('ship_body.png', (79, 12), None),
        'lywalk': ('walker_00.png', None, (0, 18, 66, 50)), 'lycarry': ('carrier_02.png', None, (14, 18, 144, 54)),
        'lyally': ('ally_06.png', None, (0, 0, 44, 56)), 'lyallyd': ('allyDrop_00.png', None, None, True)}
ARTP, ANCH = {}, {}
for k, (f, c, box, *right) in PICS.items():
    im0 = Image.open(os.path.join(root, 'assets/original/sprites/leynos', f)); cx, cy = c if c else (im0.width // 2, im0.height // 2)
    ARTP[k], ANCH[k] = pic(f, cx, cy, box, bool(right))
D = {'W': C * T, 'H': R * T, 'start': [M['start'][0] + 160, M['start'][1] + 144], 'rects': out, 'art': ANCH}
txt = ('// レイノス 1 面目のデータ。tools/make_leynos1.py が作る。手で直さない。\n'
       '// rects：当たり [x0, y0, x1, y1, すり抜け, 左の上面, 右の上面]（地図の px、左上原点。坂だけ 7 個）。start：開始時の自機の位置（地図の px）\n'
       'const LEYNOS1 = ' + json.dumps(D, separators=(',', ':')) + ';\nif (typeof module !== \'undefined\') module.exports = { LEYNOS1 };\n')
open(os.path.join(root, 'assets/original/leynos1data.js'), 'w', encoding='utf-8').write(txt)
ap = os.path.join(root, 'assets/original/art.json'); art = json.load(open(ap))
art.update(ARTP)
json.dump(art, open(ap, 'w'))
print('rects', len(out), 'slopes', sum(1 for q in out if len(q) > 5), 'W', D['W'], 'H', D['H'], 'start', D['start'])
