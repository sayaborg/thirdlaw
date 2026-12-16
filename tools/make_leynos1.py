#!/usr/bin/env python3
"""レイノス 1 面目の当たりを assets/original/leynos1data.js に、地図の絵を assets/original/art.json（ly1fg）に書き出す。
もとは assets/original/romdata/leynos/stage1_map.json（romtools/leynos_map.py が ROM から取り出した地形の種類）と assets/original/bg/leynos_s1_fg.png。
どれも原作から取り出したものなので assets/original の外へは出さない。
地形の種類（原作の処理 $185E、解析 02 の 4 章）：下位 7 ビットが 0＝空き。ビット 1〜2＝坂の形（0 平ら、2 ゆるい坂、4 は 45 度、6 急な坂）、
ビット 0＝坂の後半、ビット 3＝左右の反転、ビット 4＝天井側。種類 5 は実機で空きになっていたので空きとして扱う（解析 03 の 7 章）。
rects：[x0, y0, x1, y1, すり抜け, 左の上面, 右の上面]（地図の px、左上原点、y は下向き。坂だけ 7 個）。ステージ3 のデータと同じ形。"""
import json, os, io, base64
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
M = json.load(open(os.path.join(root, 'assets/original/romdata/leynos/stage1_map.json')))
A, R, C, T = M['attr'], M['rows'], M['cols'], 16
def surf(code):
    """ますの中の上面：[(x0, x1, 左の深さ, 右の深さ)]。深さはますの上端から下へ。None はます全体が土、[] は空き"""
    c = code & 0x7f
    if c == 0 or c == 5: return []
    k, half, flip = c & 6, c & 1, c & 8
    if k == 0: return None
    if flip and k != 4: half ^= 1   # 反転した坂は、反対側の半分を左右に返した形（原作の式：深さ＝15 −（反転なしの深さ））
    if k == 2: seg = [(0, 16, 8 * half, 8 * half + 8)]
    elif k == 4: seg = [(0, 16, 0, 16)]
    else: seg = [(8, 16, 0, 16), (0, 8, 0, 0)] if half else [(0, 8, 0, 16)]   # 急な坂：前半は左の半ます、後半は右の半ます（残りの半ますは土）
    if flip: seg = [(16 - b, 16 - a, d1, d0) for a, b, d0, d1 in seg]
    return seg
rects = []
for r in range(R):
    c = 0
    while c < C:
        s = surf(A[r][c])
        if s is None:
            c0 = c
            while c < C and surf(A[r][c]) is None: c += 1
            rects.append([c0 * T, r * T, c * T, (r + 1) * T, 0]); continue
        for a, b, d0, d1 in s:
            x0, x1, y = c * T + a, c * T + b, r * T
            if d0 == d1 == 0: rects.append([x0, y, x1, y + T, 0])
            else: rects.append([x0, y + min(d0, d1), x1, y + T, 0, y + d0, y + d1])
        c += 1
# 縦に重なる同じ幅の箱をまとめる
rects.sort(key=lambda q: (len(q), q[0], q[2], q[1])); out = []
for q in rects:
    p = out[-1] if out else None
    if p and len(q) == 5 and len(p) == 5 and p[0] == q[0] and p[2] == q[2] and p[3] == q[1]: p[3] = q[3]
    else: out.append(q)
# 原作の機体は「物体の中心」で地形を見る（自機は足元がその 16 px 下に描かれる）。THIRD LAW は足の裏で地面を踏むので、当たりを 16 px 下げて、絵の地面と足元を合わせる
OFF = 16
for q in out:
    q[1] += OFF; q[3] = min(R * T + OFF, q[3] + OFF)
    if len(q) > 5: q[5] += OFF; q[6] += OFF
# 敵の絵（romtools/leynos_cap.py と、艦の本体は背景の A 面から取り出したもの）。art：[絵の名前, 物体の中心にあたる絵の中の点 x, y]
from PIL import Image
import numpy as np
def pic(path, cx, cy, box=None):
    im = Image.open(os.path.join(root, 'assets/original/sprites/leynos', path)).convert('RGBA'); bx, by = (box[0], box[1]) if box else (0, 0)
    if box: im = im.crop(box)   # 取り込んだ画面には近くの別の物体も写っているので、その物体だけの範囲に切る
    a = np.array(im)[:, :, 3]; ys, xs = np.nonzero(a)
    x0, y0 = int(xs.min()), int(ys.min()); im = im.crop((x0, y0, int(xs.max()) + 1, int(ys.max()) + 1)); b = io.BytesIO(); im.save(b, 'PNG')
    return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode(), [cx - bx - x0, cy - by - y0]
# [絵のファイル, 物体の中心（None は絵の中央）, 切る範囲]。艦：物体の中心は絵の左上から (79, 12)（実機の画面で、物体の位置と絵の位置を突き合わせた値）
PICS = {'lysuit': ('esuit_03.png', None, None), 'lyfly': ('flyer_00.png', None, None), 'lyship': ('ship_body.png', (79, 12), None),
        'lywalk': ('walker_00.png', None, (0, 18, 66, 50)), 'lycarry': ('carrier_02.png', None, (14, 18, 144, 54)),
        'lyally': ('ally_06.png', None, (0, 0, 44, 56)), 'lyallyd': ('allyDrop_00.png', None, None)}
ARTP, ANCH = {}, {}
for k, (f, c, box) in PICS.items():
    im0 = Image.open(os.path.join(root, 'assets/original/sprites/leynos', f)); cx, cy = c if c else (im0.width // 2, im0.height // 2)
    ARTP[k], ANCH[k] = pic(f, cx, cy, box)
D = {'W': C * T, 'H': R * T, 'start': [M['start'][0] + 160, M['start'][1] + 144], 'rects': out, 'art': ANCH}
txt = ('// レイノス 1 面目のデータ。tools/make_leynos1.py が作る。手で直さない。\n'
       '// rects：当たり [x0, y0, x1, y1, すり抜け, 左の上面, 右の上面]（地図の px、左上原点。坂だけ 7 個）。start：開始時の自機の位置（地図の px）\n'
       'const LEYNOS1 = ' + json.dumps(D, separators=(',', ':')) + ';\nif (typeof module !== \'undefined\') module.exports = { LEYNOS1 };\n')
open(os.path.join(root, 'assets/original/leynos1data.js'), 'w', encoding='utf-8').write(txt)
ap = os.path.join(root, 'assets/original/art.json'); art = json.load(open(ap))
art.update(ARTP)
art['ly1fg'] = 'data:image/png;base64,' + base64.b64encode(open(os.path.join(root, 'assets/original/bg/leynos_s1_fg.png'), 'rb').read()).decode()
json.dump(art, open(ap, 'w'))
print('rects', len(out), 'slopes', sum(1 for q in out if len(q) > 5), 'W', D['W'], 'H', D['H'], 'start', D['start'])
