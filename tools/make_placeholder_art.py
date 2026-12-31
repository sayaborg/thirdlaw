#!/usr/bin/env python3
"""仮の絵を作る（このリポジトリのために新しく描く、単純な図形だけの絵）。
  python3 tools/make_placeholder_art.py -> assets/placeholder/art.json
原作の絵は使わない。使うのは、絵の大きさと、部品が占める四角の範囲（数値）だけ。
地形の絵は assets/placeholder/stage1data.js（仮の地形）の当たりの四角から描く。原作の地形は使わない。
"""
import os, re, json, io, base64, random
from PIL import Image, ImageDraw
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# 名前: (幅, 高さ, 部品の範囲 x0,y0,x1,y1, 色)
BLUE, BLUE_F = (126, 170, 214), (84, 118, 156)        # 自機／自機の奥の脚
ORG, ORG_F = (214, 142, 92), (150, 98, 66)            # 敵メカ（盾なし）
RED, RED_F = (200, 96, 96), (140, 68, 68)             # 敵メカ（盾持ち）
SPEC = {
  'torso': (32, 32, (1, 2, 28, 27), BLUE), 'torsoShield': (32, 32, (6, 0, 31, 26), BLUE), 'arm': (32, 32, (0, 0, 31, 18), BLUE),
  'armA': (32, 32, (0, 0, 12, 14), BLUE), 'armB': (32, 32, (5, 8, 31, 18), (168, 176, 188)),
  'thighn': (32, 32, (3, 0, 16, 11), BLUE), 'shinn': (32, 32, (3, 8, 17, 21), BLUE), 'footn': (32, 32, (3, 19, 19, 24), BLUE),
  'thighf': (32, 32, (3, 0, 16, 11), BLUE_F), 'shinf': (32, 32, (3, 8, 17, 21), BLUE_F), 'footf': (32, 32, (3, 19, 19, 24), BLUE_F),
  'e10torso': (32, 32, (0, 0, 32, 32), ORG),
  'e10thighn': (32, 32, (0, 0, 20, 19), ORG), 'e10shinn': (32, 32, (2, 15, 19, 21), ORG), 'e10footn': (32, 32, (1, 21, 28, 25), ORG),
  'e10thighf': (32, 32, (0, 0, 20, 19), ORG_F), 'e10shinf': (32, 32, (2, 15, 19, 21), ORG_F), 'e10footf': (32, 32, (1, 21, 28, 25), ORG_F),
  'e1atorso': (32, 32, (0, 0, 32, 32), RED),
  'e1athighn': (32, 32, (0, 0, 22, 22), RED), 'e1ashinn': (32, 32, (2, 19, 10, 22), RED), 'e1afootn': (32, 32, (1, 22, 32, 32), RED),
  'e1athighf': (32, 32, (0, 0, 22, 22), RED_F), 'e1ashinf': (32, 32, (2, 19, 10, 22), RED_F), 'e1afootf': (32, 32, (1, 22, 32, 32), RED_F),
  'lytorso': (32, 32, (9, 1, 26, 20), (150, 160, 190)),
  'lyarmA': (32, 32, (15, 8, 19, 14), BLUE), 'lyarmB': (32, 32, (15, 13, 31, 18), (168, 176, 188)),
  'lywear': (8, 20, (1, 0, 7, 20), (170, 175, 190)),
  'lythighn': (32, 32, (13, 14, 22, 25), (150, 160, 190)), 'lyshinn': (32, 32, (13, 22, 21, 29), (150, 160, 190)), 'lyfootn': (32, 32, (10, 28, 25, 32), (150, 160, 190)),
  'lythighf': (32, 32, (13, 14, 22, 25), (90, 96, 114)), 'lyshinf': (32, 32, (13, 22, 21, 29), (90, 96, 114)), 'lyfootf': (32, 32, (10, 28, 25, 32), (90, 96, 114)),
  'lysuit': (29, 31, (4, 0, 25, 31), (110, 170, 90)), 'lyfly': (50, 20, (0, 4, 50, 16), (150, 110, 200)), 'lyship': (158, 47, (0, 4, 158, 44), (120, 150, 110)),
  'lyu_droneG0': (32, 32, (12, 8, 20, 24), (110, 170, 110)), 'lyu_drone0': (32, 32, (12, 8, 20, 24), (170, 110, 110)), 'lyu_drone1': (32, 32, (10, 10, 22, 22), (170, 110, 110)), 'lyu_drone2': (32, 32, (8, 12, 24, 20), (170, 110, 110)),
  'lyu_ring0': (16, 32, (6, 2, 10, 30), (210, 160, 80)), 'lyu_ring1': (24, 32, (10, 4, 14, 28), (210, 160, 80)), 'lyu_ring2': (32, 32, (12, 12, 20, 20), (210, 160, 80)), 'lyu_ring3': (32, 24, (4, 10, 28, 14), (210, 160, 80)), 'lyu_ring4': (32, 16, (2, 6, 30, 10), (210, 160, 80)), 'lyu_ringE': (24, 24, (6, 6, 18, 18), (210, 160, 80)),
  'lyu_guide': (24, 30, (2, 2, 22, 28), (110, 130, 170)), 'lyu_guard': (27, 15, (2, 2, 25, 13), (110, 130, 170)), 'lyu_kami': (31, 33, (4, 4, 27, 29), (170, 110, 110)),
  'lyu_rival': (30, 32, (3, 3, 27, 29), (150, 90, 90)), 'lyu_cruiser': (112, 32, (4, 6, 108, 26), (110, 130, 100)), 'lyu_fence': (80, 16, (2, 6, 78, 10), (200, 60, 60)),
  'lyu_drum': (32, 128, (10, 0, 22, 128), (130, 110, 80)), 'lyu_panel0': (8, 24, (3, 2, 5, 22), (170, 140, 90)), 'lyu_panel1': (8, 24, (2, 2, 6, 22), (170, 140, 90)), 'lyu_panel2': (8, 24, (1, 2, 7, 22), (170, 140, 90)),
  'lyu_panel3': (16, 24, (3, 2, 13, 22), (170, 140, 90)), 'lyu_panel4': (16, 24, (1, 2, 15, 22), (170, 140, 90)), 'lyu_home': (8, 8, (1, 1, 7, 7), (90, 140, 230)), 'lyu_mechtorso': (48, 32, (4, 4, 44, 28), (100, 160, 80)), 'lyu_mecharmn': (32, 24, (4, 6, 28, 18), (130, 180, 100)), 'lyu_mecharmf': (32, 24, (4, 6, 28, 18), (60, 100, 50)),
  'lyu_mechlegn': (32, 48, (10, 4, 22, 48), (120, 170, 90)), 'lyu_mechlegf': (32, 48, (10, 4, 22, 48), (60, 100, 50)), 'lyu_mechjet': (48, 24, (4, 6, 44, 18), (240, 170, 60)),
  'lyu_popBase': (16, 32, (4, 0, 12, 32), (100, 150, 90)), 'lyu_popGun': (64, 16, (0, 4, 60, 12), (100, 150, 90)),
  'lyu_hop': (32, 24, (2, 2, 30, 22), (120, 160, 110)), 'lyu_float': (32, 19, (2, 2, 30, 17), (120, 160, 110)), 'lyu_lower': (48, 32, (2, 2, 46, 30), (120, 160, 110)), 'lyu_flyally': (24, 15, (2, 2, 22, 13), (90, 130, 210)), 'lyu_lob': (24, 24, (2, 2, 22, 22), (120, 160, 110)), 'lyu_lob2': (32, 24, (2, 2, 30, 22), (120, 160, 110)), 'lyu_ace': (32, 37, (2, 2, 30, 35), (120, 160, 110)), 'lyu_suit2': (24, 32, (2, 2, 22, 30), (120, 160, 110)), 'lyu_aim': (24, 31, (2, 2, 22, 29), (120, 160, 110)), 'lyu_fall16': (16, 16, (2, 2, 14, 14), (120, 160, 110)), 'lyu_zgsuit': (29, 31, (2, 2, 27, 29), (120, 160, 110)), 'lyu_two': (32, 32, (2, 2, 30, 30), (120, 160, 110)), 'lyu_drift': (16, 12, (2, 2, 14, 10), (120, 160, 110)), 'lyu_zgace': (36, 32, (2, 2, 34, 30), (120, 160, 110)), 'lyu_fall': (32, 31, (2, 2, 30, 29), (120, 160, 110)), 'lyu_rock': (23, 23, (2, 2, 21, 21), (120, 160, 110)), 'lyu_walk2': (44, 26, (2, 2, 42, 24), (120, 160, 110)), 'lyu_wait': (27, 31, (2, 2, 25, 29), (170, 140, 90)), 'lyu_turA': (16, 15, (2, 2, 14, 13), (120, 160, 110)), 'lyu_turB': (15, 16, (2, 2, 13, 14), (120, 160, 110)), 'lyu_turC': (37, 24, (2, 2, 35, 22), (120, 160, 110)), 'lyu_turD': (16, 13, (2, 2, 14, 11), (120, 160, 110)), 'lyu_turR': (22, 18, (2, 2, 20, 16), (120, 160, 110)), 'lyu_target': (34, 27, (2, 2, 32, 25), (120, 160, 110)), 'lyu_mine': (16, 16, (2, 2, 14, 14), (120, 160, 110)),
  'lyship3': (168, 48, (0, 6, 168, 48), (130, 135, 160)), 'lyboss3': (191, 95, (0, 10, 191, 85), (150, 110, 90)), 'lyboss6a': (254, 112, (0, 40, 254, 112), (90, 140, 90)),
  'lyescort': (160, 40, (0, 8, 160, 32), (110, 120, 170)), 'lyland': (168, 48, (0, 6, 168, 48), (130, 135, 160)),
  'lywalk': (62, 32, (10, 4, 50, 32), (90, 150, 120)), 'lycarry': (128, 34, (0, 6, 128, 28), (120, 150, 90)), 'lyally': (26, 24, (4, 0, 22, 24), (90, 130, 210)), 'lyallyd': (26, 32, (4, 0, 22, 32), (180, 150, 90)),
  'e1ashield': (16, 32, (0, 0, 16, 32), (230, 206, 110)),
  'itembox': (16, 16, (0, 0, 16, 16), (110, 190, 120)), 'itemP': (16, 16, (2, 2, 14, 14), (240, 240, 150)),
  'v9pack': (32, 16, (0, 2, 32, 14), (170, 170, 140)),
  'saucer': (31, 32, (0, 8, 31, 24), (176, 130, 210)),
  's2rock': (27, 25, (2, 2, 25, 23), (150, 150, 130)), 's2e1e': (32, 31, (4, 4, 28, 27), ORG), 's2e22': (59, 49, (6, 6, 52, 43), RED),
  's2bossrock': (32, 32, (2, 2, 30, 30), (150, 150, 130)), 's2bossrock2': (32, 32, (2, 2, 30, 30), (130, 150, 130)), 's2rockgun': (16, 16, (0, 4, 14, 12), RED), 's2bg': (16, 16, (0, 0, 1, 1), (0, 0, 0)),
  's2mine': (32, 16, (8, 2, 24, 14), RED), 's2e28': (59, 49, (6, 6, 52, 43), ORG),
}
# レイノス2 の自機 8 機（番号ごとに色だけ変える）
for i, c in enumerate([(150, 170, 150), (120, 130, 130), (140, 150, 170), (90, 110, 130), (100, 150, 90), (90, 140, 160), (170, 160, 70), (180, 120, 110)]):
  for k, v in {'torso': (40, 40, (4, 4, 34, 32)), 'thighn': (32, 32, (11, 8, 22, 18)), 'shinn': (32, 32, (9, 15, 22, 25)), 'footn': (32, 32, (8, 25, 24, 28)), 'armA': (24, 24, (2, 2, 12, 12)), 'armB': (24, 24, (3, 12, 20, 19)), 'armf': (24, 16, (4, 4, 22, 12))}.items():
    SPEC['l2b%d%s' % (i, k)] = v + (c,)
    if k[-1] == 'n': SPEC['l2b%d%sf' % (i, k[:-1])] = v + (tuple(q * 2 // 3 for q in c),)
# ガンハザードの自機 5 機（番号ごとに色だけ変える。いちばん小さい 1 番だけ脚の絵が低い）
for i, c in enumerate([(170, 160, 130), (120, 150, 160), (150, 150, 140), (160, 130, 110), (140, 140, 160)]):
  h = 16 if i == 0 else 32; at = lambda a, b: (1, h * a // 32, 15, h * b // 32)
  for k, v in {'torso': (32, 32, (4, 6, 28, 30)), 'thighn': (16, h, at(2, 13)), 'shinn': (16, h, at(12, 22)), 'footn': (16, h, at(22, 26)), 'armA': (32, 16, (4, 2, 12, 11)), 'armB': (32, 16, (6, 9, 26, 14))}.items():
    SPEC['gh%d%s' % (i + 1, k)] = v + (c,)
    if k[-1] == 'n': SPEC['gh%d%sf' % (i + 1, k[:-1])] = v + (tuple(q * 2 // 3 for q in c),)
SPEC['l2plate'] = (24, 40, (4, 2, 20, 38), (150, 160, 170))
SPEC['l2sonic0'] = (24, 16, (1, 1, 23, 15), BLUE)
for i, (w, h) in enumerate([(16, 16), (24, 17), (24, 19), (32, 20), (32, 22), (40, 24)], 1):
    SPEC[f'l2sonic{i}'] = (w, h, (2, 1, w - 1, h - 1), (80, 235, 169))

def dark(c, k=0.55): return tuple(int(v * k) for v in c)
def box(w, h, b, c):
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rectangle([b[0], b[1], b[2] - 1, b[3] - 1], fill=c + (255,), outline=dark(c) + (255,)); return im
def enc(im):
    buf = io.BytesIO(); im.save(buf, 'PNG', optimize=True); return 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode()

# 場面 7・10・12・13・14 の歩く機体（表 MECH_ART の v18・v50・v54・v102・v104・v110。試作 603・648）：[体の絵の大きさ, 脚の絵の大きさ, 足の高さ, 前の部品の大きさ（無ければ 0）]
for k, (tw, th, lg, ft, fr) in {'12': (16, 16, 16, 3, 16), '36': (16, 16, 16, 3, 16), '66': (16, 16, 16, 4, 16), '32': (35, 32, 16, 3, 0), '68': (32, 32, 32, 4, 32), '6e': (64, 32, 32, 10, 0)}.items():
    P = 'vx_m' + k; SPEC[P + 'torso'] = (tw, th, (0, 0, tw, th), ORG)
    if fr: SPEC[P + 'front'] = (fr, fr, (fr // 4, fr // 4, fr, fr // 2), ORG)
    for s, col in (('n', ORG), ('f', ORG_F)): SPEC[P + 'thigh' + s] = (lg, lg, (lg // 4, 0, lg * 3 // 4, lg // 2), col); SPEC[P + 'shin' + s] = (lg, lg, (lg // 4, lg // 2, lg * 3 // 4, lg - ft), col); SPEC[P + 'foot' + s] = (lg, lg, (lg // 8, lg - ft, lg, lg), col)
art = {k: enc(box(*v)) for k, v in SPEC.items()}

# 切り分けて使う絵（コマを横に並べた帯）。値は [1 コマの幅, 高さ, 基準点 x, y, コマ数]。
# 数値（大きさ・基準点）だけを決め、形は単純な図形で新しく描く。
META = {
  'shotEn': [6, 6, 3, 3, 1], 'shotShell': [16, 16, 8, 8, 1],
  's1boss': [96, 116, 48, 64, 2], 'vx_shot_v1gun': [32, 32, 16, 16, 1], 'vx_shot_v1wire': [16, 16, 8, 8, 1],
  's2gunShot': [48, 16, 24, 8, 1],
  's2e28m': [32, 14, 16, 7, 1], 's2pod': [32, 14, 16, 7, 1],
  's3e3e': [59, 49, 27, 24, 1], 's3rail': [32, 32, 8, 8, 2], 'v00brk': [16, 16, 0, 0, 10], 'v02brk': [16, 16, 0, 0, 80], 'v04brk': [16, 16, 0, 0, 48], 'v07brk': [16, 16, 0, 0, 7], 'v11brk': [16, 16, 0, 0, 2], 's3door': [32, 106, 16, 48, 1], 's3mis': [8, 8, 4, 4, 1],
  's3wall': [16, 16, 8, 8, 2], 's3wallTip': [16, 16, 8, 8, 2], 's3plat': [48, 16, 24, 8, 1],
  's3mine': [16, 16, 8, 8, 4], 's3walk': [52, 28, 26, 12, 20], 's3hatch': [64, 16, 32, 0, 1],
  's3carrier': [126, 96, 68, 64, 1], 's3laser': [16, 224, 8, 112, 1], 's3laserW': [6, 224, 3, 112, 1],
  's3rocket': [351, 56, 175, 28, 1],
}
YEL, GRY, CYA = (240, 220, 120), (160, 166, 176), (120, 220, 220)
COL = {'fx': YEL, 'shot': YEL, 's1boss': RED, 'vx_shot_v1gun': ORG, 'vx_shot_v1wire': GRY, 's3wall': GRY, 's3wallTip': GRY, 's3plat': GRY, 's3door': GRY, 's3hatch': GRY, 's3rail': GRY, 'v00brk': GRY, 'v02brk': GRY, 'v04brk': GRY, 'v07brk': GRY, 'v11brk': GRY, 's3laser': CYA, 's3laserW': (255, 255, 255), 's3rocket': GRY, 's3carrier': (190, 170, 130)}
import math
def strip(k, cw, ch, ax, ay, n):
    c = next((v for p, v in COL.items() if k.startswith(p)), ORG)
    im = Image.new('RGBA', (cw * n, ch), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    for i in range(n):
        x0 = i * cw
        if k.startswith('fx'):                                    # 光・煙・爆発：コマが進むと広がる丸
            r = max(1, int(min(cw, ch) / 2 * (0.3 + 0.7 * (i + 1) / n)) - 1); d.ellipse([x0 + ax - r, ay - r, x0 + ax + r, ay + r], outline=c + (255,), width=1)
        else:                                                     # そのほか：枠の内側の四角。コマごとに少し形を変えて、動いているのが分かるように
            m = 1 + (i % 2); d.rectangle([x0 + m, m, x0 + cw - 1 - m, ch - 1 - m], fill=c + (255,), outline=dark(c) + (255,))
    return im
for k, v in META.items(): art[k] = enc(strip(k, *v))
# 向きのある絵（_dir。下から反時計回りの 16 コマ）：まん中に小さな四角、前の側へ線。値は [1 コマの幅, 色]
for k, (n, c) in {'barrel': (32, ORG), 's2turret': (16, ORG), 's2bolt': (16, YEL), 's3trail': (16, YEL), 's3bolt': (80, (120, 220, 120)), 'v17bolt': (16, (120, 220, 120))}.items():
    im = Image.new('RGBA', (n * 16, n), (0, 0, 0, 0)); d = ImageDraw.Draw(im); h = n // 2
    for i in range(16):
        x, a, L = i * n + h, math.pi * (0.5 - i / 8), min(h, 16) - 1; d.rectangle([x - 2, h - 2, x + 2, h + 2], fill=dark(c) + (255,)); d.line([x, h, x + L * math.cos(a), h + L * math.sin(a)], fill=c + (255,), width=2)
    art['vx_shot_%s_dir' % k] = enc(im)
mdst = os.path.join(root, 'assets', 'placeholder', 'artmeta.js')
open(mdst, 'w').write('const ARTMETA = ' + json.dumps(META) + ';\n')

# 地形：仮の地形の当たりの四角をそのまま描く
src = open(os.path.join(root, 'assets', 'placeholder', 'stage1data.js'), encoding='utf-8').read()
rects = json.loads(re.search(r'rects:\s*(\[\[.*?\]\])', src, re.S).group(1))
W, H = 5632, 976
bg = Image.new('RGBA', (W, H), (18, 22, 30, 255)); d = ImageDraw.Draw(bg)
for x in range(0, W, 64): d.line([x, 0, x, H], fill=(24, 29, 39, 255))
for y in range(0, H, 64): d.line([0, y, W, y], fill=(24, 29, 39, 255))
for r in rects:
    x0, y0, x1, y1 = r[:4]; thin = len(r) > 4 and r[4]
    if thin: d.rectangle([x0, y0, x1 - 1, y0 + 3], fill=(150, 170, 190, 255))
    else:
        d.rectangle([x0, y0, x1 - 1, y1 - 1], fill=(58, 68, 86, 255)); d.line([x0, y0, x1 - 1, y0], fill=(120, 136, 160, 255))
art['bg1'] = enc(bg)
rnd = random.Random(3); far = Image.new('RGBA', (344, 461), (10, 12, 18, 255)); d = ImageDraw.Draw(far)
for _ in range(60): d.point((rnd.randrange(344), rnd.randrange(461)), fill=(60, 66, 80, 255))
art['far_v00'] = enc(far)

dst = os.path.join(root, 'assets', 'placeholder', 'art.json')
os.makedirs(os.path.dirname(dst), exist_ok=True)
json.dump(art, open(dst, 'w'))
print('wrote', dst, os.path.getsize(dst), 'bytes', len(art), 'images')
