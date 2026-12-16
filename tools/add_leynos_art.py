#!/usr/bin/env python3
"""レイノス自機の絵（体の 1 枚）を、調整画面で決めた関節から 胴・大腿・すね・足 に切り分けて assets/original/art.json に足す。
原作の絵なので assets/original の外へは出さない。切り分けの決まりは調整画面と同じ：
足の上端より下は足、その上は近いほうの骨（股関節–膝 か 膝–足首）。脚の絵の上端より上は脚に入れない。胴は下端の行まで。奥の脚は暗くする。
使い方: python3 tools/add_leynos_art.py"""
import json, io, base64, math
from PIL import Image
J = {"mech":"leynos","torso":{"com":[15,10],"bottom":19},"leg":{"hip":[17,18.5],"knee":[19,23.5],"ank":[16,29],"sole":32,"heel":10,"toe":25,"footTop":28,"top":12},"body":{"hip":[-1,-9]},"depth":2}
L = J['leg']
def segd(p, a, b):
    vx, vy = b[0]-a[0], b[1]-a[1]; t = max(0, min(1, ((p[0]-a[0])*vx+(p[1]-a[1])*vy)/((vx*vx+vy*vy) or 1)))
    return math.hypot(p[0]-a[0]-t*vx, p[1]-a[1]-t*vy)
def uri(im):
    b = io.BytesIO(); im.save(b, 'PNG'); return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
body = Image.open('assets/original/sprites/leynos/player_stand_body.png').convert('RGBA')
art = json.load(open('assets/original/art.json'))
torso = Image.new('RGBA', body.size, (0, 0, 0, 0)); torso.paste(body.crop((0, 0, body.width, J['torso']['bottom'] + 1)), (0, 0)); art['lytorso'] = uri(torso)
for sfx, k in (('n', 1.0), ('f', 0.6)):
    out = [Image.new('RGBA', body.size, (0, 0, 0, 0)) for _ in range(3)]
    for y in range(L['top'], body.height):
        for x in range(body.width):
            p = body.getpixel((x, y))
            if not p[3]: continue
            q = (x + .5, y + .5); i = 2 if y >= L['footTop'] else (0 if segd(q, L['hip'], L['knee']) <= segd(q, L['knee'], L['ank']) else 1)
            out[i].putpixel((x, y), (int(p[0]*k), int(p[1]*k), int(p[2]*k), p[3]))
    for n, im in zip(('thigh', 'shin', 'foot'), out): art['ly' + n + sfx] = uri(im)
json.dump(art, open('assets/original/art.json', 'w'))
h, kn, a = L['hip'], L['knee'], L['ank']
print('r1 %.4f r2 %.4f' % (math.atan2(kn[0]-h[0], kn[1]-h[1]), math.atan2(a[0]-kn[0], a[1]-kn[1])))
