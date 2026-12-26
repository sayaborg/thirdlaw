#!/usr/bin/env python3
"""レイノス2 の自機の機体 8 種類の絵（romtools/leynos2_body_art.py・l2vshieldtiming.py --export-plate・l2sonic.py --export・l2screen.py --export が作った部品）を、画面で動かす部品に分けて assets/original/art.json に足す（試作 523）。
脚の絵は、大腿・すね・足に切り分ける（決まりはレイノス自機と同じ。pics.py の cut_leg）。腕は、肘より上（armA）と下（armB）に分ける。
上半身と腰は 1 枚に重ねる（原作も、腰の上に上半身を描く）。原作の絵なので assets/original の外へは出さない。
関節（絵の px。8 機とも置き場が同じなので 1 組。【案】立ち絵を見て決めた）：下の J。画面の側の置き場は src/page.html の MECH_ART の l2。
  名前：l2b<番号> ＋ torso・thighn・shinn・footn・thighf・shinf・footf・armA・armB・armf・wear（機体 3 の背中の砲・7 の拳だけ）、盾 l2plate・l2vplate、G-SONIC の拳と光 l2sonic0〜6、SCREEN の光 l2screen0〜6、武器 l2gun_<種類>
使い方: python3 tools/add_leynos2_body.py"""
import json, glob, os
from PIL import Image
from pics import uri, cut_leg
J = {'hip': [16, 12], 'knee': [20.5, 18], 'ank': [15, 25.6], 'footTop': 26, 'elbow': 12}
D = 'assets/original/sprites/leynos2/body/'; op = lambda n: Image.open(D + n + '.png').convert('RGBA')
if __name__ == '__main__':
    art = json.load(open('assets/original/art.json'))
    prefixes = ('l2b', 'l2gun_', 'l2sonic', 'l2screen', 'l2plate', 'l2vplate')
    art = {k: v for k, v in art.items() if not k.startswith(prefixes)}
    for n in range(8):
        pre, p = 'l2b%d' % n, 'b%d_' % n; T = Image.new('RGBA', (40, 40), (0, 0, 0, 0)); T.alpha_composite(op(p + 'waist'), (9, 15)); T.alpha_composite(op(p + 'chest'), (0, 0)); art[pre + 'torso'] = uri(T)
        for s in 'nf':
            for k, o in zip(('thigh', 'shin', 'foot'), cut_leg(op(p + 'leg' + s), J)): art[pre + k + s] = uri(o)
        a = op(p + 'arm')
        for k, box in (('armA', (0, 0, a.width, J['elbow'])), ('armB', (0, J['elbow'], a.width, a.height))): o = Image.new('RGBA', a.size, (0, 0, 0, 0)); o.paste(a.crop(box), box[:2]); art[pre + k] = uri(o)
        art[pre + 'armf'] = uri(op(p + 'armf'))
        if os.path.exists(D + p + 'wear.png'): art[pre + 'wear'] = uri(op(p + 'wear'))
    art['l2plate'] = uri(op('plate'))
    art['l2vplate'] = uri(op('vplate'))
    for name in ('sonic', 'screen'):
        for k in range(7): art[f'l2{name}{k}'] = uri(op(f'{name}{k}'))
    for g in sorted(glob.glob(D + 'gun_*.png')): art['l2' + os.path.basename(g)[:-4]] = uri(op(os.path.basename(g)[:-4]))
    json.dump(art, open('assets/original/art.json', 'w')); print('入れた絵', sum(k.startswith(prefixes) for k in art))
