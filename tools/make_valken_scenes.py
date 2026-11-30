#!/usr/bin/env python3
"""ヴァルケンの残りの場面（4〜17。8 は地図がないので、空だけの場面として足す）の当たりと地図の絵を、試作が読める形に書き出す。地形だけ（敵・仕掛け・進行はない）。
  python3 tools/make_valken_scenes.py -> assets/original/vscenes.js と assets/original/art.json（vs04 など）
元は assets/original/romdata/scenes/ の scene_XX_attr.npy（当たり）、scene_XX.png（地図の絵）、info.json（記録したときの画面と自機の位置）。
当たりの値の読み方は tools/make_stage3.py と同じ（その rects_of を使う）。原作から取り出したものなので assets/original の外へは出さない。"""
import os, json, re, io, base64
import numpy as np
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sc = os.path.join(root, 'assets', 'original', 'romdata', 'scenes')
src = open(os.path.join(root, 'tools', 'make_stage3.py'), encoding='utf-8').read()
exec(re.search(r'^def rects_of\(A\):.*?^    return sorted\(rects\) \+ slopes\n', src, re.S | re.M).group(0))
info = json.load(open(os.path.join(sc, 'info.json')))
# 場面 → ステージ（解析 15〜20）。重力：場面 4（艦の外壁）は無重力＋磁石の靴。5・6（大気圏突入）は原作では落ちていく場面で、ここでは選んだ重力のまま（仮）
NAMES = {4: '3 アーク・ノバ（外壁・エンジン）', 5: '4 大気圏突入（前）', 6: '4 大気圏突入（後）', 7: '5 黄昏の追撃', 9: '6 銃火山脈（1）', 10: '6 銃火山脈（2）', 11: '6 銃火山脈（3）',
         12: '7 兵士達の終幕（1）', 13: '7 兵士達の終幕（2）', 14: '7 兵士達の終幕（3）', 15: '7 兵士達の終幕（4）', 16: '7 兵士達の終幕（5）', 17: '7 兵士達の終幕（6）'}
ap = os.path.join(root, 'assets', 'original', 'art.json'); art = json.load(open(ap)); out = {}
for n, name in NAMES.items():
    A = np.load(os.path.join(sc, 'scene_%02x_attr.npy' % n)); H, W = A.shape; q = info[str(n)]
    cy = q['cam'][1] - 65536 if q['cam'][1] > 32767 else q['cam'][1]
    st = [q['cam'][0] + q['player'][0], cy + q['player'][1]]
    extra = {}
    if n == 4:   # 場面 4：主エンジン 4 基（配置表の種類 00・副番号 14）。エンジンと、その上の噴射の柱（地図の上の端まで）は、壊すと消える当たり。地形からは抜いて、別に持つ（解析 15・16）
        objs = json.load(open(os.path.join(sc, 'objects.json')))['4']; eng = []
        for k, x, y, sub in sorted((o for o in objs if o[0] == 0 and o[3] == 14), key=lambda o: -o[1]):   # 右下から順（壊して進む順）
            cs = [c for c in range(W) if A[0][c] and abs(c - x // 16) < 8]; c0, c1 = min(cs), max(cs); r = 0
            while r < H and not (A[r][c0 - 1] and (c1 + 1 >= W or A[r][c1 + 1])): r += 1
            A[0:r, c0:c1 + 1] = 0; eng.append({'x': x, 'y': y, 'col': [c0 * 16, 0, (c1 + 1) * 16, r * 16], 'top': y - 24})
        extra = {'engines': eng, 'bridges': [[o[1], o[2]] for o in objs if o[0] == 86]}
    pic = open(os.path.join(sc, 'scene_%02x.png' % n), 'rb').read()
    if n == 7:   # 場面 7：始めの地面は「横 512 px の地図をくり返す」作り（解析 21 の実測）。原作の座標（配置表・カメラ）は、地図の x に 512、1024、1536、2048 を順に足したもの
        #  試作では、地図の左の 512 px を 3 回前に足して 1 本に伸ばす。伸ばした地図の x ＝ 原作の座標 − 512。配置表（敵・壊せる物・箱）もこの x にして持つ
        from PIL import Image
        A = np.concatenate([A[:, :32]] * 3 + [A], axis=1); W = A.shape[1]
        im = Image.open(io.BytesIO(pic)); im2 = Image.new(im.mode, (W * 16, im.height))
        for k in range(3): im2.paste(im.crop((0, 0, 512, im.height)), (512 * k, 0))
        im2.paste(im, (1536, 0)); buf = io.BytesIO(); im2.save(buf, 'PNG'); pic = buf.getvalue()
        st = [154, 492]   # 自動で飛んで降りたあとの位置（解析 17 の実測）
        extra = {'objs': [[o[0], o[1] - 512, o[2]] for o in json.load(open(os.path.join(sc, 'objects.json')))['7']]}
    if n in (9, 10, 11, 12, 13): extra = {'objs': [[o[0], o[1], o[2]] for o in json.load(open(os.path.join(sc, 'objects.json')))[str(n)]]}   # 配置表（場面 9：敵のアサルトスーツ 4 機。場面 11：壊せる砲台 9 個）
    out[n] = dict({'name': name, 'W': W * 16, 'H': H * 16, 'start': st, 'zeroG': n in (4, 5), 'rects': rects_of(A)}, **extra)
    art['vs%02d' % n] = 'data:image/png;base64,' + base64.b64encode(pic).decode()
    print(n, name, 'px', W * 16, H * 16, 'rects', len(out[n]['rects']), 'start', st)
# 場面 8（ステージ5 の後半：打ち上がったシャトルを追う）は地図を持たない。空だけの場面として足す（大きさと開始の位置はこちらで決めた仮のもの。縦に長い空で、下の端の床から始まる）
out[8] = {'name': '5 黄昏の追撃（シャトルを追う）', 'W': 512, 'H': 512, 'start': [256, 440], 'zeroG': True, 'rects': [], 'sky': True}   # 上がっていくシャトルと一緒に動く枠として、無重力の場面にした【案】（解析 22）
# レイノス2 の任務 1〜7（場面 21〜27）。解析 10〜12。
#  原作から：任務の題（実機の画面）、**敵の配置（位置・種類・出る条件。配置の表 place.json。romtools/leynos2_place.py）**、種類ごとの耐久力（実機の主記憶。物体の +1C）、
#   任務 1・2（左の 1280 px まで）・3・4 の地面の高さ（実機で自機を落として測った terrain.json。romtools/leynos2_terrain.py）、任務 5〜7 は重力 0（面の印）。
#  【仮】任務 2 の x 1280 より右の地形、任務 5・6 の艦の外板の形（測れていない）、任務 1 の x 5104 より右の地面。種類ごとの動き（歩くか飛ぶか）は推定。
#  【案】高い段（70 px より上）には、試作の機体で登れるように、すり抜けの足場を 60 px おきに足している。
l2d = os.path.join(root, 'assets', 'original', 'romdata', 'leynos2')
L2P = json.load(open(os.path.join(l2d, 'place.json'))); L2T = json.load(open(os.path.join(l2d, 'terrain.json'))); L2S = json.load(open(os.path.join(l2d, 'talk.json'), encoding='utf-8')); L2 = L2S['titles']   # 題と会話の文は原作の文なので、assets/original の中に置く
# 種類（任務のプログラムの中の番地）→［試作での扱い、耐久力、速さ px／f］。耐久力と速さは実機の値（物体の +1C、+10・+12。解析 12 の 8 章）。None は見ていない（仮に 200）
#  g 歩いて跳ぶ敵の機体、f 飛ぶ敵、t 動かない敵（砲台と思われる）、r 小さい物を次々に出す物（落石か。正体は未確認）、b 最後の敵の部品
L2K = {'g': {'60A1D50': ('g', 200, 2.5), '60A4A84': ('g', 2000, 3), '60A05D4': ('f', 1000, 2), '60A05D0': ('f', 2000, 2), '60A4190': ('t', 2000, 0), '60A862C': ('f', None, 1), '60A9584': ('r', 200, 0)},
       's': {'60A013C': ('f', 200, 2.5), '60A3108': ('f', 1000, 2), '60A1CA8': ('f', 4000, 2), '60A62B0': ('f', 300, 1.5), '60A66C4': ('f', None, 1), '60A37A4': ('f', None, 1),
             '60A8764': ('b', None, 0), '60A8448': ('b', None, 0), '60A85C4': ('b', None, 0), '60A869A': ('b', None, 0)}}
# 任務ごと：原作の座標（自機の位置と同じ系。配置の表の値から 1024 を引いたもの）から試作の地図への平行移動 X0・Y0、地図の大きさ、始めの位置（原作の座標）
L2M = [dict(X0=0, Y0=2560, W=6400, H=640, st=(320, 2975)), dict(X0=0, Y0=0, W=3456, H=3136, st=(80, 2975)), dict(X0=0, Y0=-120, W=512, H=400, st=(200, 95)),
       dict(X0=0, Y0=0, W=15800, H=480, st=(72, 399)), dict(X0=3400, Y0=900, W=6960, H=720, st=(3765, 1280)), dict(X0=400, Y0=400, W=15700, H=2900, st=(693, 1280)), dict(X0=-300, Y0=-240, W=2400, H=960, st=(181, 265))]
def l2ground(i):
    """地面の高さの点の列（原作の座標）。測れていない所は仮の点を足す"""
    if str(i + 1) not in L2T: return []
    p = [q for q in L2T[str(i + 1)]['pts']]
    if i == 0: p += [[5120, 3007], [6400, 3007]]                                   # 【仮】壁（5120）より右。そこに置かれた地上の敵の高さ（3008 前後）から
    if i == 1:   # 【仮】1280 より右。測れた所（80〜1280 で 590 上がる。150 ほどの崖がある）と同じ調子の段々を、敵が置かれた高さ（上は 208〜376）まで続けた
        x = 1300; y = 2384
        while y > 450: p += [[x + 150, y], [x + 166, y - 150]]; x += 166; y -= 150
        p += [[3456, y]]
    if i == 3: p = [[x, 399] for x, y in p]                                         # 全部 399（端の 150 は測りそこない）
    return p
def l2rects(i, c):
    X0, Y0, W, H = c['X0'], c['Y0'], c['W'], c['H']; r = []
    if i == 2:   # 屋内の試合場：床（231）、中段（159）、上段（95）。上から落として測った面を、床＋すり抜けの足場にした
        f = 231 - Y0; return [[0, f, W, H, 0], [0, 0, 16, f, 0], [496, 0, W, f, 0], [80, 159 - Y0, 160, 167 - Y0, 1], [352, 159 - Y0, 432, 167 - Y0, 1], [160, 95 - Y0, 352, 103 - Y0, 1]]
    if i == 4: return [[0, 1296 - Y0, W, 1340 - Y0, 0]]                           # 【仮】艦の外板：自機が立つ高さ（1296）に、厚さ 44 の板
    if i == 5: return [[0, 1296 - Y0, 1800, 1340 - Y0, 0]]                        # 【仮】始めの艦の外板だけ。その先は何もない宇宙
    if i == 6: return []
    p = [[x - X0, y - Y0] for x, y in l2ground(i)]; p = [[0, p[0][1]]] + [q for q in p if q[0] > 0]; p.append([W, p[-1][1]]); k = 0
    q = [p[0]]                                                                      # 点の間が 28 px より近い所は間引く（段の幅を 32 px ほどに保つ）
    for v in p[1:]:
        if v[0] - q[-1][0] >= 28 or v is p[-1]: q.append(v)
    p = q
    while k < len(p) - 1:
        (x0, y0), (x1, y1) = p[k], p[k + 1]
        if x1 <= x0: k += 1; continue
        if y0 == y1:
            j = k + 1
            while j < len(p) - 1 and p[j + 1][1] == y0: j += 1
            r.append([x0, y0, p[j][0], H, 0]); k = j; continue
        if abs(y1 - y0) <= 0.35 * (x1 - x0): r.append([x0, min(y0, y1), x1, H, 0, y0, y1])
        else:   # 急な所は段にする（幅のせまい急な坂は、試作の物理で機体がめりこんで吹き飛ぶことがあった）
            if y1 < y0: r.append([x0, y0, x1, H, 0]); xm = x1                         # 右が高い：この区間は左の高さのまま、右の端で上がる
            else: r.append([x0, y1, x1, H, 0]); xm = x0                              # 右が低い：左の端で下がる
            if abs(y1 - y0) > 70:                                                   # 【案】高い段に、すり抜けの足場
                lo, hi = max(y0, y1), min(y0, y1); yk = lo - 60
                while yk > hi + 20: r.append([xm - 56, yk, xm, yk + 8, 1] if y1 < y0 else [xm, yk, xm + 56, yk + 8, 1]); yk -= 60
        k += 1
    return r
def l2spawns(i, c):
    d = L2P[str(i + 1)]; fam = 's' if i >= 4 else 'g'; sp = []; gates = []; skip = False
    for g in d['groups']:
        skip = False
        for t, cnt, par, s0, s1, x, y in g['recs']:
            if skip: skip = False; continue
            if t == -9:   # 難しさ（$002FFC00。始めは 3）が範囲の中のときだけ、次の記録を使う
                skip = not (par >> 8 <= 3 <= par & 255); continue
            if t == -11:  # 印の番地の値で、次の記録を使うかを決める。任務 6 の $002FFC35 は、(1,1) の組だけを使う【仮】（道の分かれと思われる。始めの値は 0）
                skip = not (cnt == 1 and (s0 << 16 | s1) == 0x2FFC35); continue
            if t == -5 and par == 6 and i == 0: gates.append([g['key'] // 16 - 1182 - c['X0'], (s0 << 16 | s1) // 16 - c['X0']]); continue
            if t <= 0 or (s0, s1) != (81, 112): continue                           # 味方（物体 9〜11）、輸送機・補給部隊など（12〜18）、飾り（160〜）は出さない
            k = L2K[fam].get(d['handlers'][t])
            if not k: continue
            sp.append([x // 16 - 1024 - c['X0'], y // 16 - 1024 - c['Y0'], k[0], k[1] or 200, t, k[2]])
    return sp, gates
for i, title in enumerate(L2):
    c = L2M[i]; sp, gates = l2spawns(i, c)
    out[21 + i] = {'name': 'レイノス2 任務 %d' % (i + 1), 'title': title, 'W': c['W'], 'H': c['H'], 'start': [c['st'][0] - c['X0'], c['st'][1] - c['Y0'] - 20], 'zeroG': i >= 4, 'sky': True, 'rects': l2rects(i, c), 'l2': {'sp': sp, 'gates': gates, 'talk': [[x - c['X0'], s] for x, s in L2S['talk'].get(str(i + 1), [])]}}
    print('レイノス2 任務 %d：当たり %d、敵 %d' % (i + 1, len(out[21 + i]['rects']), len(sp)), {k: sum(1 for q in sp if q[2] == k) for k in 'gftrb'})
out = dict(sorted(out.items()))
json.dump(art, open(ap, 'w'))
txt = ('// ヴァルケンの残りの場面（地形だけ）のデータ。tools/make_valken_scenes.py が作る。手で直さない。\n'
       '// rects：当たり [x0, y0, x1, y1, すり抜け, 左の上面, 右の上面]（地図の px、左上原点。坂だけ 7 個）。start：記録したときの自機の位置（地図の px）\n'
       'const VSCENES = ' + json.dumps(out, separators=(',', ':'), ensure_ascii=False) + ';\nif (typeof module !== \'undefined\') module.exports = { VSCENES };\n')
open(os.path.join(root, 'assets', 'original', 'vscenes.js'), 'w', encoding='utf-8').write(txt)
