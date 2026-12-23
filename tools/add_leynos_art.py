#!/usr/bin/env python3
"""レイノス自機の絵（体の 1 枚）を、調整画面で決めた関節から 胴・大腿・すね・足 に切り分けて assets/original/art.json に足す。
原作の絵なので assets/original の外へは出さない。切り分けの決まりは調整画面と同じ（pics.py の cut_leg）。脚の絵の上端より上は脚に入れない。胴は下端の行まで。奥の脚は暗くする。
使い方: python3 tools/add_leynos_art.py"""
import json, math
from PIL import Image
from pics import uri, cut_leg
J = {"mech":"leynos","torso":{"com":[15,10],"bottom":19},"leg":{"hip":[17,18.5],"knee":[19,23.5],"ank":[16,29],"sole":32,"heel":10,"toe":25,"footTop":28,"top":12},"body":{"hip":[-1,-9]},"depth":2}
L = J['leg']
body = Image.open('assets/original/sprites/leynos/player_stand_body.png').convert('RGBA')
art = json.load(open('assets/original/art.json'))
torso = Image.new('RGBA', body.size, (0, 0, 0, 0)); torso.paste(body.crop((0, 0, body.width, J['torso']['bottom'] + 1)), (0, 0)); art['lytorso'] = uri(torso)
arm = Image.open('assets/original/sprites/leynos/player_stand_arm.png').convert('RGBA')   # 銃を持つ手前の腕（水平に構えた 1 枚。体の絵と同じ枠）。青い上腕と、肘から先＋銃に分ける
for n, up in (('A', True), ('B', False)):
    im = Image.new('RGBA', arm.size, (0, 0, 0, 0)); [im.putpixel((x, y), arm.getpixel((x, y))) for x in range(32) for y in range(32) if (x <= 18 and y <= 13 if up else y >= 13 or x > 18)]; art['lyarm' + n] = uri(im)
art['lywear'] = uri(Image.open('assets/original/sprites/leynos/player_shield.png').convert('RGBA'))   # SHIELD の板（romtools/leynos_shots.py）
for sfx, k in (('n', 1.0), ('f', 0.6)):   # 奥の脚は暗くする
    for n, im in zip(('thigh', 'shin', 'foot'), cut_leg(body, L)): art['ly' + n + sfx] = uri(Image.merge('RGBA', [c.point(lambda v: int(v * k)) for c in im.split()[:3]] + [im.split()[3]]))
json.dump(art, open('assets/original/art.json', 'w'))
h, kn, a = L['hip'], L['knee'], L['ank']
print('r1 %.4f r2 %.4f' % (math.atan2(kn[0]-h[0], kn[1]-h[1]), math.atan2(a[0]-kn[0], a[1]-kn[1])))
