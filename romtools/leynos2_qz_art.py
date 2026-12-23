"""レイノス2 任務 7 の QZ：砲の無い体と、狙う向きに回る砲の絵を取り出す（検証 483.2 の続き。実）。
  python3 romtools/leynos2_qz_art.py -> assets/original/sprites/leynos2/obj/qz*.png と qz.json（絵の名前 → 物からの絵の左上 px）
状態 l2_begin_m7 から 400 f 目の描く命令。体は回っていない命令 18 枚。壊れると消える 4 枚（表 FIX。検証 491.1。実）は 1 枚ずつ、ほかは描いた順に重ねた 2 枚（部品 110 の砲がその間に入る：qzBody が奥、qzFront が手前）。
描く順：本体 2 つ目 → 部品 111・112 → qzBody → 部品 110 → qzFront → 部品 101〜109。物の点（芯のある所）は体の絵の左上から (174, 118) px。
砲の軸は、部品の物の点そのもの：2400 f のあいだの砲の絵と体の絵の位置から最小二乗で求めた軸は、部品 9 個とも表の位置から 1.6 px まで（残りの中央値 0.2 px まで）。絵の中の軸も同じ計算の値。
絵の名前の後ろの数は撃つ間のコマ、X は壊れたあと（壊れた f の角のまま残る。耐久を 0 にして 240 f 見た）。絵はどれも右向き。色だけが替わる灯りは <名前>_lamp.png と lamps.json（leynos2_lamps.py の masks）"""
import os, sys, json, gzip; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE]
import numpy as np
from PIL import Image
from saturn_emu import Sat
from leynos2_vdp1 import parse, cmds, tex
from leynos2_lamps import masks
OUT = os.path.join(HERE, '../assets/original/sprites/leynos2/obj/'); COL = 0x2500; AT = (174, 118)
# 名前: [大きさ, 軸（絵の左上から）, コマ 0 から順の絵の番地, 壊れた絵]
GUN = {'qzTwin': [(24, 16), (9, 8), [0x31B00, 0x31C80], 0x31E00], 'qzPair': [(32, 16), (10, 8), [0x34B80, 0x34D80, 0x34F80], 0x35180], 'qzGat': [(40, 16), (5, 10), [0x33C80, 0x33F00, 0x34180, 0x34400, 0x34680], 0x34900],
       'qzBig': [(48, 24), (13, 14), [0x32A80], 0x33800], 'qzLow': [(32, 16), (5, 8), [0x32280], 0x32880], 'qzPod': [(24, 16), (9, 8), [0x31F80], 0x32100]}   # qzPod：部品 106
FIX = {0x318A0: ('qzCore2', (0, 0)), 0x30980: ('qzMsl1', (-13, -89)), 0x30E80: ('qzMsl2', (-51, 78)), 0x313E0: ('qzMsl3', (-151, -49))}   # 絵の番地 → 名前と、その部品の物の点（src/l2scene.js の QZP）。回らず、壊れると消える
SRC = {s for g in GUN.values() for s in g[2] + [g[3]]}; pos = {}
e = Sat(); e.run(2); e.load(gzip.open(os.path.join(HERE, '../assets/original/romdata/states/leynos2/l2_begin_m7.st.gz')).read())
for f in range(401): e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC); e.step([])
v1, _, cr = parse(e.save()); A = [c for c in cmds(v1) if c['colr'] == COL and c['src'] not in SRC]; L = [c for c in A if c['src'] not in FIX]; x0, y0 = (min(p[k] for c in A for p in c['xy']) for k in (0, 1))
cutAt = next(i for i, c in enumerate(L) if c['src'] == 0x2F4C0)   # この前に部品 110 の砲が描かれる
def make(cr):   # 色の表 → { 名前: 絵 }
  out = {}; pic = lambda c, **o: Image.fromarray(tex(v1, cr, dict(c, flip=0, **o)))
  for name, part in (('qzBody', L[:cutAt]), ('qzFront', L[cutAt:])):
    im = Image.new('RGBA', (max(p[0] for c in L for p in c['xy']) - x0 + 1, max(p[1] for c in L for p in c['xy']) - y0 + 1))
    for c in part: q = c['xy']; assert q[0][1] == q[1][1] and q[0][0] < q[1][0]; im.alpha_composite(pic(c), (q[0][0] - x0, q[0][1] - y0))
    b = im.getbbox(); out[name] = im.crop(b); pos[name] = [b[0] - AT[0], b[1] - AT[1]]
  for c in A:
    if c['src'] in FIX: name, (px, py) = FIX[c['src']]; x, y = c['xy'][0]; out[name] = pic(c); pos[name] = [x - x0 - AT[0] - px, y - y0 - AT[1] - py]
  for name, ((w, h), (ax, ay), src, bad) in GUN.items():
    for tag, s in [(str(k or ''), s) for k, s in enumerate(src)] + [('X', bad)]: out[name + tag] = pic(L[0], src=s, w=w, h=h); pos[name + tag] = [-ax, -ay]
  return out
for name, im in make(cr).items(): im.save(OUT + name + '.png')
json.dump(pos, open(OUT + 'qz.json', 'w')); print(pos)
masks(make, cr, 'l2_begin_m7', OUT)
