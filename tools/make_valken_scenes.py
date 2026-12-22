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
        extra = {'objs': [[o[0], o[1] - 512, o[2], o[3]] for o in json.load(open(os.path.join(sc, 'objects.json')))['7']]}
    if n in (9, 10, 11, 12, 13): extra = {'objs': [[o[0], o[1], o[2], o[3]] for o in json.load(open(os.path.join(sc, 'objects.json')))[str(n)]]}   # 配置表（場面 9：敵のアサルトスーツ 4 機。場面 11：壊せる砲台 9 個）
    if n == 16:   # 場面 16：走り続ける通路。**地図の左の 2048 px を、右へ 2048・下へ 256 ずつずらして 9 回くり返す**作り（配置表の位置がこの決まりで地図に合う。解析 33）。
        #  原作の座標（配置表）をそのまま使う。地図の絵は大きくなりすぎるので持たず、当たりを塗って見せる（fill）
        base = rects_of(A[:, :128]); R = []
        for k in range(9):
            for r in base: R.append([r[0] + 2048 * k, r[1] + 256 * k, r[2] + 2048 * k, r[3] + 256 * k] + ([r[4], r[5] + 256 * k, r[6] + 256 * k] if len(r) > 5 else list(r[4:])))
        out[n] = {'name': name, 'W': 2048 * 9, 'H': 736 + 256 * 8, 'start': [200, 380], 'zeroG': False, 'rects': R, 'sky': True, 'fill': True, 'objs': [[o[0], o[1], o[2], o[3]] for o in json.load(open(os.path.join(sc, 'objects.json')))['16']]}
        art.pop('vs16', None)   # 地図の絵は 1 回りぶんしかなく、くり返した地形と合わないので使わない
        print(n, name, 'px', out[n]['W'], out[n]['H'], 'rects', len(R), '（くり返し 9 回）'); continue
    out[n] = dict({'name': name, 'W': W * 16, 'H': H * 16, 'start': st, 'zeroG': n in (4, 5), 'rects': rects_of(A)}, **extra)
    art['vs%02d' % n] = 'data:image/png;base64,' + base64.b64encode(pic).decode()
    print(n, name, 'px', W * 16, H * 16, 'rects', len(out[n]['rects']), 'start', st)
# 場面 8（ステージ5 の後半：打ち上がったシャトルを追う）は地図を持たない。空だけの場面として足す（大きさと開始の位置はこちらで決めた仮のもの。縦に長い空で、下の端の床から始まる）
out[8] = {'name': '5 黄昏の追撃（シャトルを追う）', 'W': 512, 'H': 512, 'start': [256, 440], 'zeroG': True, 'rects': [], 'sky': True}   # 上がっていくシャトルと一緒に動く枠として、無重力の場面にした【案】（解析 22）
# レイノス2 の任務 1〜7（場面 21〜27）。解析 10〜12。
#  原作から：任務の題（実機の画面）、**敵の配置（位置・種類・出る条件。配置の表 place.json。romtools/leynos2_place.py）**、種類ごとの耐久力（実機の主記憶。物体の +1C）、
#   **地形の当たり（当たりの地図 col.json。romtools/leynos2_col.py。解析 13）**。実機で自機を落として測った高さ（terrain.json）と、任務 1・2・4 で 1 px 以内で合う。任務 5〜7 は重力 0（面の印）。
#  【仮】任務 5 の艦と、任務 6 の始めの艦（どちらも「物体」で、当たりの地図にない）。種類ごとの細かい動き。天井の坂（上下の裏返しの形）は、中身のつまったますとして扱った。
l2d = os.path.join(root, 'assets', 'original', 'romdata', 'leynos2')
L2P = json.load(open(os.path.join(l2d, 'place.json'))); L2S = json.load(open(os.path.join(l2d, 'talk.json'), encoding='utf-8')); L2 = L2S['titles']   # 題と会話の文は原作の文なので、assets/original の中に置く
# 種類（任務のプログラムの中の番地）→［試作での扱い、耐久力、速さ px／f］。耐久力と速さは実機の値（物体の +1C、+10・+12。解析 12 の 8 章）。None は見ていない（仮に 200）
#  g 歩いて跳ぶ敵の機体、f 飛ぶ敵、t 動かない敵（砲台と思われる）、r 小さい物を次々に出す物（落石か。正体は未確認）、b 最後の敵の部品
L2K = {'g': {'60A1D50': ('g', 200, 2.5), '60A4A84': ('g', 2000, 3), '60A05D4': ('f', 1000, 2), '60A05D0': ('f', 2000, 2), '60A4190': ('t', 2000, 0), '60A862C': ('f', None, 1), '60A5D58': ('f', 5000, 2), '60A9584': ('r', 200, 0)},
       's': {'60A013C': ('f', 200, 2.5), '60A3108': ('f', 1000, 2), '60A1CA8': ('f', 4000, 2), '60A62B0': ('f', 300, 1.5), '60A66C4': ('f', None, 1), '60A37A4': ('f', None, 1),
             '60A8764': ('b', None, 0), '60A8448': ('b', None, 0), '60A85C4': ('b', None, 0), '60A869A': ('b', None, 0)}}
# 任務ごと：原作の座標（自機の位置と同じ系。配置の表の値から 1024 を引いたもの）から試作の地図への平行移動 X0・Y0、地図の大きさ、始めの位置（原作の座標）
#  〔試作 253〕任務 5 は左の限界が 1024 まで動く（段階の処理。検証 60.2）ので、地図を左へ広げた（前は X0＝3392、W＝6976）。地形は同じ表 l2grid をたどる
L2M = [dict(X0=0, Y0=2432, W=7680, H=640, st=(320, 2975)), dict(X0=0, Y0=0, W=6656, H=3072, st=(80, 2975)), dict(X0=0, Y0=0, W=512, H=400, st=(200, 95)),
       dict(X0=0, Y0=0, W=15808, H=480, st=(72, 399)), dict(X0=512, Y0=896, W=10368 - 512, H=720, st=(3765, 1280)), dict(X0=400, Y0=400, W=15872 - 400, H=2912, st=(693, 1280)), dict(X0=-300, Y0=-240, W=2400, H=960, st=(181, 265))]
L2C = json.load(open(os.path.join(l2d, 'col.json')))
L2SUB = json.load(open(os.path.join(l2d, 'subtypes.json')))   # 副種類（添え値）で引く種類の表：[逃げた時の DP, 耐久力, 装甲]（romtools/leynos2_subtab.py。検証 49 章）
L2Z = json.load(open(os.path.join(l2d, 'place_zones.json')))   # 任務の途中で読みこむ区域の置き場の表（任務 2 の基地の中。romtools/leynos2_m2_zone.py。検証 53・56 章）
L2DT = json.load(open(os.path.join(l2d, 'damage_tables.json')))   # 傷の式の表（romtools/leynos2_damage.py。解析 43）
L2Y = json.load(open(os.path.join(l2d, 'types.json')))   # 種類ごとの始めの耐久力（プログラムの値。romtools/leynos2_types.py）。実機で見た値（L2K）がないときに使う
def l2grid(i, col=None):   # col：区域の地形（place_zones.json の区域の欄 col。col.json と同じ形）。無ければ任務の始めの地形
    import zlib
    c = col or L2C[str(i + 1)]; b = zlib.decompress(base64.b64decode(c['z'])); return c['w'], c['h'], b
L2SHAPE = json.load(open(os.path.join(l2d, 'tile_shapes.json')))   # 地形のますの形の表（romtools/leynos2_shapes.py。解析 13・検証 316.2）
L2THRU = 5   # 下から抜けられるますの材質（検証 316.3。プ＋実）。抜けられるかは材質だけで決まり、形は関わらない。下を押しても降りられない（実）
def l2edge(v):
    """列ごとの縦の値（px、長さ n）を、まっすぐな区間 [列の始め, 列の終わり, 左の辺の値, 右の辺の値] に分ける。段の長さがそろって 1〜2 px ずつ上がる列は 1 本の坂"""
    runs = []
    for x, y in enumerate(v):
        if runs and runs[-1][1] == y: runs[-1][2] += 1
        else: runs.append([x, y, 1])
    out = []; k = 0
    while k < len(runs):
        x, y, n = runs[k]; d = y - runs[k + 1][1] if k + 1 < len(runs) else 0; j = k
        if 1 <= d <= 2:
            while j + 1 < len(runs) and runs[j][2] == n and runs[j + 1][2] >= n and runs[j][1] - runs[j + 1][1] == d: j += 1
        if j == k: out.append([x, x + n, y, y]); k += 1; continue
        xe, ye, ne = runs[j]; out.append([x, xe + n, y + d, ye])
        if ne > n: runs[j] = [xe + n, ye, ne - n]; k = j
        else: k = j + 1
    return out
def l2shape(code):
    """当たりの 1 ますの形。返す値：区間 (x0, x1, 左の上, 右の上, 左の下, 右の下) の並び（ますの左上から px。y は下が正）。下 5 ビットが形、0x20 は左右、0x40 は上下の裏返し、0x80 は空き
    〔訂正 試作 351〕前（l2cell）は形 3 だけを抜けられる足場にし、上下の裏返し（天井の坂）と半分の柱を、全部つまったますにしていた"""
    if code & 0x80: return ()
    c = L2SHAPE[code & 0x1F]; xs = [x for x in range(16) if c[x]]
    if not xs: return ()
    x0 = xs[0]; assert len(xs) == xs[-1] - x0 + 1 and all(c[x][1] == 16 for x in xs)   # 表の形は、どれも下の辺まで続く
    out = [(x0 + a, x0 + b, l, r, 16, 16) for a, b, l, r in l2edge([c[x][0] for x in xs])]
    if code & 0x20: out = [(16 - b, 16 - a, r, l, q, p) for a, b, l, r, p, q in out][::-1]
    if code & 0x40: out = [(a, b, 16 - p, 16 - q, 16 - l, 16 - r) for a, b, l, r, p, q in out]
    return tuple(out)
def l2rects(i, c, col=None):   # 当たりの四角 [x0, y0, x1, y1, 種類, 左の上, 右の上, 左の下, 右の下]。種類 0 つまった所、2 下から抜けられて、降りられない床。後ろの 4 つは傾いた物だけ
    X0, Y0, W, H = c['X0'], c['Y0'], c['W'], c['H']; r = []
    if i == 6: return []
    gw, gh, g = l2grid(i, col); nc = W // 16 + 1; nr = H // 16 + 1          # 地図の座標＝（自機の座標＋1024）を地図の大きさで割った余り
    def at(cx, cy): q = (((cy + 64) % gh) * gw + ((cx + 64) % gw)) * 2; return l2shape(g[q]), 2 if g[q + 1] == L2THRU else 0
    runs = {}
    for ry in range(nr):
        cy = (Y0 + ry * 16) // 16; y = cy * 16 - Y0; flat = []
        for k in range(nc):
            cx = (X0 + k * 16) // 16; x = cx * 16 - X0; sh, f = at(cx, cy)
            for a, b, tl, tr, bl, br in sh:
                if tl != tr or bl != br:
                    assert not f
                    r.append([x + a, y + min(tl, tr), x + b, y + max(bl, br), 0, y + tl, y + tr] + ([y + bl, y + br] if bl != br else [])); continue
                v = (y + tl, y + bl, f)
                if flat and flat[-1][1] == x + a and flat[-1][2] == v: flat[-1][1] = x + b
                else: flat.append([x + a, x + b, v])
        nxt = {}
        for x, x1, (y0, y1, f) in flat:                                              # 上の行と同じ幅でくっつく物は、たてにつなぐ（抜けられる床が重なった所は、いちばん上の面だけが床になる）
            q = runs.pop((x, x1, y0, f), None)
            if q: q[3] = y1
            else: q = [x, y0, x1, y1, f]; r.append(q)
            nxt[(x, x1, y1, f)] = q
        runs = nxt
    if i in (0, 1):   # 【案】原作はブースターで登る高い崖（70 px より上）に、試作の機体でも登れるよう、すり抜けの足場を 60 px おきに足す。ブースターを入れたら外す
        tops = []
        for k in range(nc):
            cx = (X0 + k * 16) // 16; y = None
            for ry in range(nr):
                v, f = at(cx, (Y0 + ry * 16) // 16)
                if v and not f: y = ((Y0 + ry * 16) // 16) * 16 - Y0 + min(min(q[2], q[3]) for q in v); break
            tops.append(H if y is None else y)
        for k in range(1, nc):
            a0, a1 = tops[k - 1], tops[k]; x = ((X0 + k * 16) // 16) * 16 - X0
            if abs(a1 - a0) > 70:
                lo, hi = max(a0, a1), min(a0, a1); yk = lo - 60
                while yk > hi + 20: r.append([x - 56, yk, x, yk + 8, 1] if a1 < a0 else [x, yk, x + 56, yk + 8, 1]); yk -= 60
    if i == 4: r.append([0, 1296 - Y0, W, 1340 - Y0, 0])                           # 【仮】任務 5：自機が立つ艦は「物体」で、当たりの地図にない。立つ高さ（1296）に厚さ 44 の板を置いた
    if i == 5: r.append([0, 1296 - Y0, 2000, 1340 - Y0, 0])                        # 【仮】任務 6 の始めの艦も同じ
    return r
# 置き場の組の鍵の軸（0 横、1 縦）：任務 2 だけ縦（解析 12 の 3 章。鍵が落石などの記録の縦 ＋336 とそろう。検証 34 章の「どの状態でも横」は基地の中の状態で見た値【推定】）
L2KAX = [0, 1, 0, 0, 0, 0, 0]
# 味方の部隊（物体 12〜18）のうち試作に入れた種類（検証 40〜42 章：R28 任務 1・R29 任務 2・R31 任務 6）と、人型の味方の機体（物体 9〜11：R27 任務 1・R26 任務 2・R30 任務 4。検証 138〜140。段階 4-1）。動きは src/l2scene.js の L2MINE
L2MINE = {'60AA878', '60AD394', '60AE7B8', '60A73E4', '60A9F00', '60A60C4', '60AC5B0'}   # 60AC5B0：任務 6 の人型の味方 R32（物体 12〜18。検証 43・44・50・140 章）
L2MINES = {(12, 18), (9, 11)}   # 味方の物の枠（物体 12〜18 と 9〜11）
# 〔試作 255〕配置の表は組の処理の前の拍から取り直した（検証 71 章）ので、始めに出た物の記録も元の種類のまま。前の「−4（出しずみ）の種類を任務ごとに足す表 L2SEEN」はやめた
# 〔試作 256〕命令 −11（印の番地の値で次の記録を使うか決める）は、記録の欄 need＝[番地, マスク, 比べる値] にして試作の側で見る（src/l2scene.js の L2MEM）。−11 は −4 にならず、組を通るたびに見直す（検証 73 章）。
#  前の L2FLAG0（$002FFC02 の値を 0 と決めて、ここで飛ばす）はやめた。$002FFC02 は面をまたぐ印（w.carry.flag）なので、任務 1 の結果で変わる
# 命令 −10 が書く番地のうち試作に入れるもの：会話の番号 $06018A58、面をまたぐ印 $002FFC02（任務 1 の鍵 512 で 0 にする）。ほかは任務 6 の鍵 6354 の物 238〜243 の ＋4（飾りを消す。試作に飾りは無い。検証 73 章）
L2MEMW = {0x06018A58, 0x2FFC02}
# 敵を出す物（任務 2 の種類 15・17・18。解析 50 の 2 章、検証 56.6。任務 5 の種類 13。検証 66.3）→ 出す子の処理。出し方は src/l2scene.js の L2GEN
L2GENK = {'g': {'60A8F20': '60A05D4', '60A90B0': '60A1D50', '60A920C': '60A862C', '60A0060': '60A05D4'}, 's': {'60A0060': '60A013C'}}   # 番地は任務の組（L2K と同じ g・s）ごと。g の $060A0060（任務 1 の種類 15）は灰の艇 $060A05D4 を出す（検証 279。試作 328）。s の $060A0060（任務 5 の種類 13）は種類 8 $060A013C を出す（検証 65・66.3）
def l2spawns(i, c, d=None):
    main = d is None; d = d or L2P[str(i + 1)]; fam = 's' if i >= 4 else 'g'; sp = []; skip = False; need = 0
    for gi, g in enumerate(d['groups']):
        skip = False
        for t, cnt, par, s0, s1, x, y in g['recs']:
            if skip: skip = False; continue
            if t == -9:   # 難しさ（$002FFC00。始めは 3）が範囲の中のときだけ、次の記録を使う
                skip = not (par >> 8 <= 3 <= par & 255); continue
            if t == -11:  # 印の番地の値で、次の記録を使うかを決める：(値 & マスク) == 比べる値 のとき使う。任務 6 の $002FFC35 の下 3 ビットは「要塞へ入る道」：始めは 7（3 つとも）、
                #  要塞の入り口でカメラの高さから 1（上の道）・2（中の道）・4（下の道）のどれかになる（本体 $06037510。解析 16）。道ごとの敵は別々の通路にいるので、試作は 3 つとも置く
                need = ['%X' % (s0 << 16 | s1), par >> 8, cnt]; continue   # 次の記録の欄 need（試作の L2MEM が値を返す番地：$002FFC35・$002FFC02・$C00000B9）
            if -8 <= t <= -5:  # 限界を寄せる物を置く命令（−5 左・−6 右・−7 上・−8 下。目標は ＋4 の 4 バイト、1/16 px。検証 58 章）。行の 4 つ目＝目標（地図の px）、5 つ目＝限界の番号 0〜3。動きは src/l2scene.js の L2MOVE
                k = -5 - t; sp.append([x // 16 - 1024 - c['X0'], y // 16 - 1024 - c['Y0'], 'L', (s0 << 16 | s1) // 16 - 1024 - c['X0' if k < 2 else 'Y0'], k, 0, 0, '', par, need, gi]); need = 0; continue
            if t == -3:   # 止めの印 $0602F9CE を立てる命令（$06030D84。検証 199）：区域を読み直すまで置き場の表をたどらない。中心に ＋4・＋6（符号つきの語、1/16 px）を足すが、次の f にカメラが書き直す（同じ f に中心を読む物にだけ見える）
                sg = lambda v: v - 65536 if v >= 32768 else v
                sp.append([x // 16 - 1024 - c['X0'], y // 16 - 1024 - c['Y0'], 'S', sg(s0) / 16, sg(s1) / 16, 0, 0, '', par, need, gi]); need = 0; continue
            if t == -10:  # ＋4 の 4 バイトの番地に ＋1 のバイト（cnt）を書く命令（検証 57.2・73 章）。上の L2MEMW の番地だけを行 'M'（4 つ目＝書く値、8 つ目＝番地）にする。〔試作 256〕前は会話の番号だけを行 'T' にしていた
                if (s0 << 16 | s1) in L2MEMW: sp.append([x // 16 - 1024 - c['X0'], y // 16 - 1024 - c['Y0'], 'M', cnt, t, 0, 0, '%X' % (s0 << 16 | s1), par, need, gi])
                need = 0; continue
            h = d['handlers'][t] if t > 0 else None
            if (s0, s1) in L2MINES and h in L2MINE:                                          # 味方（物体 12〜18 の部隊・9〜11 の人型の機体。検証 40〜42・138 章）：出す。耐久力と装甲の番号は種類の値（types.json の hp・v22）
                ty = L2Y[str(i + 1)].get(h, {}); sp.append([x // 16 - 1024 - c['X0'], y // 16 - 1024 - c['Y0'], 'a', ty['hp'], t, 0, 0, h, par, need, gi, ty['v22']]); need = 0; continue
            if t <= 0 or (s0, s1) != (81, 112): need = 0; continue                           # 味方の機体（物体 9〜11）、上の L2MINE に無い輸送機・補給部隊など（12〜18）、飾り（160〜）は出さない
            if d['handlers'][t] in L2GENK[fam]:                                                  # 敵を出す物：行の 4 つ目と 6 つ目は子の耐久力と値、12 個目は子 [形, 処理]
                kid = L2GENK[fam][d['handlers'][t]]; kk = L2K[fam][kid]; khp = L2Y[str(i + 1)].get(kid, {}).get('hp') or kk[1]
                sp.append([x // 16 - 1024 - c['X0'], y // 16 - 1024 - c['Y0'], 'p', khp, t, kk[2], 0, d['handlers'][t], par, need, gi, [kk[0], kid], cnt + 1]); need = 0; continue
            k = L2K[fam].get(d['handlers'][t])
            if not k: need = 0; continue
            if i == 1 and d['handlers'][t] == '60A4190': k = ('t', 5000, 0, 1)                # 任務 2 の $060A4190 は門の役：耐久力 5000（プログラムの値 0x1388）。壊すと、右の限界が 4320、上の限界が 0 に開く（プ。解析 14 の 5 章）
            ty = L2Y[str(i + 1)].get(d['handlers'][t], {}); sub = L2SUB.get(d['handlers'][t]); hp = sub['rows'][min(par & 255, len(sub['rows']) - 1)][1] if sub else (k[1] if d['handlers'][t] == '60A62B0' else ty.get('hp')) or k[1] or 200   # 任務ごとのプログラムの値を先に使う（L2K は別の任務で見た値。レイノス2 解析 20）。$060A62B0 だけは、プログラムの値 30000 が飛ぶ小さい敵に合わないので実機の 300 のまま【仮】。副種類の表のある種類（$060A66C4）はその行の耐久力（〔試作 245〕前は既定の 200）
            sp.append([x // 16 - 1024 - c['X0'], y // 16 - 1024 - c['Y0'], k[0], hp, t, k[2], 1 if len(k) > 3 else 0, d['handlers'][t], par, need, gi, 0, cnt + 1]); need = 0   # 〔試作 342〕終わりの 2 つ：12 個目は空き（出す物の子の欄と同じ所）、13 個目は入る枠の数（記録の ＋1 のバイト＋1。続けて空いた枠が要る数。検証 295）。その前の 5 つ：門の役（任務 2）、原作の処理の番地（絵と動きを選ぶ鍵）、記録の添え値（種類の中の型を選ぶ。任務 6 の $060A66C4 で使う。解析 40）、need（命令 −11 の条件 [番地, マスク, 比べる値]、0 はいつも。任務 6 の要塞の道の印 $002FFC35：1 上・2 中・4 下。解析 50 の 6-1。〔試作 256〕前は道の印だけを持つ欄だった）。倒したときの点は種類ごとの表 kill（下）から、試作の側で引く（レイノス2 解析 54）。gi＝組の番号（l2.keys の並び。検証 34 章）
    return sp
# 置き場の組をたどり始める所 k0 は任務の欄 k0（place.json。表の頭の ＋4。検証 69・71 章。〔試作 255〕前は L2K0 として手で写していた）
# 限界の表 $060202E0 の始めの値 [左, 右, 上, 下]（原作の座標の px。任務の始めに区域のデータ $002A0028〜を $06030168 が写す。検証 59.1。実：l2_begin_m1〜m7 の 2 拍目）。
#  〔訂正 試作 249〕前は任務 1 の右 5120・任務 2 の右 3072 を「門」（gates）、任務 2 の上 1408 を gy として別々に持っていた。限界が変わるのは限界を寄せる物を置いた時だけ（検証 59.2）で、置くのは src/l2scene.js
L2LIM0 = [[0, 5120, 2560, 3072], [0, 3072, 1408, 3072], [0, 512, 0, 512], [0, 15616, 0, 512], [3584, 10240, 1024, 1536], [512, 5632, 1024, 1536], [0, 522752, 0, 1536]]
# 任務 5：終点の敵（解析 15）。右の端で敵がいなくなると、会話のあと種類 11（$060A1CA8、耐久力 10000）が出て、倒すと終わる。出る場所は別の区間（横 2240〜2560）だが、試作では右の端に出す【仮】
for i, title in enumerate(L2):
    c = L2M[i]; sp = l2spawns(i, c)
    out[21 + i] = {'name': 'レイノス2 任務 %d' % (i + 1), 'title': title, 'W': c['W'], 'H': c['H'], 'start': [c['st'][0] - c['X0'], c['st'][1] - c['Y0'] - 20], 'zeroG': i >= 4, 'sky': True, 'rects': l2rects(i, c), 'l2': {'o': [c['X0'] + 1024, c['Y0'] + 1024], 'kax': L2KAX[i], 'k0': L2P[str(i + 1)]['k0'] - c['Y0' if L2KAX[i] else 'X0'], 'keys': [g['key'] // 16 - 1024 - c['Y0' if L2KAX[i] else 'X0'] for g in L2P[str(i + 1)]['groups']], 'sp': sp, 'zones': [{'kax': z['kax'], 'k0': z['k0'] - c['Y0' if z['kax'] else 'X0'], 'rects': l2rects(i, c, z['col']), 'keys': [g['key'] // 16 - 1024 - c['Y0' if z['kax'] else 'X0'] for g in z['groups']], 'sp': l2spawns(i, c, z)} for z in L2Z.get(str(i + 1), [])], 'lim': [v - c['X0' if k < 2 else 'Y0'] for k, v in enumerate(L2LIM0[i])], 'talk': [[x - c['X0'], s] for x, s in L2S['talk'].get(str(i + 1), [])],
        'kill': {h: v['kill'] for h, v in L2Y[str(i + 1)].items() if v.get('kill')},
        'hp': {h: v['hp'] for h, v in L2Y[str(i + 1)].items() if v.get('hp') is not None},   # 耐久力（物体 ＋1C。types.json。置き場に無く後から作る物が使う：艇が下げる R1。検証 216）   # 倒したときの [型, 点, 倒した量] の行（romtools/leynos2_types.py。型 null はほかの型すべて）
        'ar': dict({h: v['v22'] for h, v in L2Y[str(i + 1)].items() if v.get('v22') is not None}, **{h: [r[2] for r in q['rows']] for h, q in L2SUB.items() if h in L2Y[str(i + 1)]})}}   # 装甲の番号（物体 ＋1E。types.json の v22、副種類のある物は添え値で選ぶ列。検証 162 章。〔試作 297〕）
    print('レイノス2 任務 %d：当たり %d、敵 %d' % (i + 1, len(out[21 + i]['rects']), len(sp)), {k: sum(1 for q in sp if q[2] == k) for k in 'gftrba'})
out = dict(sorted(out.items()))
# 場面ごとの会話の表（romtools/valken_dlg_lists.py。解析 47）
dlp = os.path.join(root, 'assets', 'original', 'romdata', 'valken', 'dlg_lists.json')
if os.path.exists(dlp):
    for L in json.load(open(dlp)):
        if L['scene'] in out: out[L['scene']].setdefault('dlg', []).append([L['var'], L['pairs']])
json.dump(art, open(ap, 'w'))
txt = ('// ヴァルケンの残りの場面（地形だけ）のデータ。tools/make_valken_scenes.py が作る。手で直さない。\n'
       '// rects：当たり [x0, y0, x1, y1, すり抜け, 左の上面, 右の上面]（地図の px、左上原点。坂だけ 7 個）。start：記録したときの自機の位置（地図の px）\n'
       'const VSCENES = ' + json.dumps(out, separators=(',', ':'), ensure_ascii=False) + ';\n'
       '// レイノス2 の装甲の表（damage_tables.json。検証 162 章。〔試作 297〕）：en＝敵の表 $06039470（装甲の番号ごと、弾の種類 0・1・2 の [係数, 引く値]）、me＝自機の表 $0602527C\n'
       'const L2ARMOR = ' + json.dumps({'en': L2DT['enemy_armor'], 'me': L2DT['player_armor']}, separators=(',', ':')) + ';\n'
       'if (typeof module !== \'undefined\') module.exports = { VSCENES, L2ARMOR };\n')
open(os.path.join(root, 'assets', 'original', 'vscenes.js'), 'w', encoding='utf-8').write(txt)
