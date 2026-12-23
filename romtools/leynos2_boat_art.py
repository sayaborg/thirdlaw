"""レイノス2：傾いていない緑の艇（$060A05D0）の絵を、任務 4 の状態 l2_m4_escort から切り出す（試作 498。原寸は 499）。
前の絵 m4_shift_60A05D0 は傾いて飛んでいる時のもので、画面が体の傾きをかけると 2 重に傾いた。
  python3 -W ignore romtools/leynos2_boat_art.py → assets/original/sprites/leynos2/m4_shift_60A05D0_level.png と index.json"""
import sys, os, gzip, json, struct
R = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, R)
from leynos2_vdp1 import parse
from leynos2_sprites import quads, clusters, ramof
from leynos2_exact import exact
from leynos2_lamps import masks
D = os.path.join(R, '../assets/original/'); PAL, NAME = 75, 'm4_shift_60A05D0_level'
B = gzip.open(D + 'romdata/states/leynos2/l2_m4_escort.st.gz').read(); v1, _, cram = parse(B); Q = [q for q in quads(v1) if q[0]['w'] * q[0]['h'] >= 64]
span = lambda c: (max(q[2][2] for q in c) - min(q[2][0] for q in c), max(q[2][3] for q in c) - min(q[2][1] for q in c))
z = struct.unpack('>H', ramof(B)[0x118A14:0x118A16])[0] / 256; c = min((c for c in clusters([q for q in Q if q[0]['colr'] >> 7 == PAL], 6) if span(c)[0] > 100 * z), key=span)   # いちばん低い（傾いていない）1 機
im = exact(c, v1, cram, z); im.save(D + 'sprites/leynos2/' + NAME + '.png')
p = D + 'sprites/leynos2/index.json'; ix = json.load(open(p)); ix[NAME] = dict(size=im.size, parts=len(c), scale=1, seen=1, votes={}, state='l2_m4_escort（romtools/leynos2_boat_art.py）'); json.dump(ix, open(p, 'w'), indent=1, ensure_ascii=False); print(NAME, im.size, '倍率', z)
masks(lambda cr: {NAME: exact(c, v1, cr, z)}, cram, 'l2_run_m4_3000', D + 'sprites/leynos2/')   # 灯り（検証 492.4）
