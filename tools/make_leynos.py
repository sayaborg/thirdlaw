#!/usr/bin/env python3
"""レイノスの全部の場面（地図 14 枚＋地図を持たない 3 面目）の当たり・置く物・地図の絵を、試作が読める形に書き出す。
  python3 tools/make_leynos.py -> assets/original/leynosdata.js と assets/original/art.json（lyfg_<場面>）
元は assets/original/romdata/leynos/stage*_map.json・placed.json（romtools/leynos_maps_all.py・leynos_placed.py）と assets/original/bg/leynos_s*_fg.png。
どれも原作から取り出したものなので assets/original の外へは出さない。地形の種類の読み方と、四角へのまとめ方は tools/tiles.py（3 作品で共通）。"""
import json, os, re, base64
import tiles
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T, OFF = 16, 16   # ます 16 px。当たりを 16 px 下げる理由は make_leynos1.py と同じ（原作は物体の中心で地形を見る）
# 場面：名前、面、無重力か、開始の位置（地図の px。None は見出しの値から）。開始の位置の出どころ：見出し（開始時の画面の位置）＋自機の画面上の位置（160, 足元 144）。
# 見出しに開始の位置が無い場面（4b・6b・7b・8b）と、左の端から入る場面（4c・6c・8c）は、実機で場面が切り替わった直後の画面と自機の位置（解析 09・10・14）から。
SCENES = [('1', '1 ガニメデ基地', 0, None), ('2', '2（丘を下って着陸地点へ）', 0, None), ('3', '3 宇宙', 1, [320, 488]), ('4a', '4-1 落ちる', 1, None), ('4b', '4-2 森と水辺', 0, [288, 113]), ('4c', '4-3 縦の通路', 0, [350, 144]),
          ('5', '5 水の上の基地', 0, None), ('6a', '6-1 崖を下る', 0, None), ('6b', '6-2 丘を登る', 0, [177, 1401]), ('6c', '6-3 建物の中', 0, [53, 400]),
          ('7a', '7-1 居住区', 1, None), ('7b', '7-2 宇宙', 1, [194, 381]), ('8a', '8-1 宇宙', 1, None), ('8b', '8-2 宇宙', 1, [194, 280]), ('8c', '8-3 建物の中', 1, [53, 81])]
# 無重力か：原作の面の重力 $B71E（romtools/scratch/verify/lygrav.py。プ＋実）。3・7・8 面目は 0（7a の居住区の中だけ $1200）。4a だけは【案】（一緒に落ちている枠なので無重力。解析 33）。〔訂正 設計の見直し 106〕前は 8c を重力ありにしていた
def rects_of(M):
    A, R, C = M['attr'], M['rows'], M['cols']; water = []
    for r in range(R):
        c = 0
        while c < C:
            c0 = c
            while c < C and A[r][c] == 0x80: c += 1   # 水（床の無い所。当たりにはしない。場所だけ記録する）
            if c > c0: water.append([c0 * T, r * T + OFF, c * T, (r + 1) * T + OFF])
            else: c += 1
    return tiles.rects(R, C, lambda c, r: tiles.leynos(A[r][c]), OFF), water
# 大きい物の絵（背景の A 面から取り出したもの）：名前 → (場面、ファイル、絵の中の物体の中心 横・縦、切る範囲)。
# 物体の中心は、実機の画面と絵を照らし合わせて求めた（romtools/leynos_anchor.py。色の一致 88〜95 %）。6a は絵に地面と表示の切れ端が混ざるので、艦の所だけ切る（一致は低く、目で確かめた）
PICS = {'lyescort': ('2', 'leynos_planeA_s2_escort.png', 79, 25, None), 'lyland': ('2', 'leynos_planeA_s2_landing.png', 88, 26, None),
        'lyship3': ('3', 'leynos_planeA_s3_start.png', 80, 24, None), 'lyship3_shut': ('3', 'leynos_planeA_s3_start_shut.png', 80, 24, None), 'lyship3_half': ('3', 'leynos_planeA_s3_start_half.png', 80, 24, None),   # 扉の段（romtools/leynos_doors.py）
        'lyland_shut': ('2', 'leynos_planeA_s2_landing_shut.png', 88, 26, None), 'lyland_half': ('2', 'leynos_planeA_s2_landing_half.png', 88, 26, None), 'lyboss3': ('3', 'leynos_planeA_s3_boss.png', 95, 48, None),
        'lyboss6a': ('6a', 'leynos_planeA_s6a_boss.png', 368, 169, (258, 78, 512, 190))}
# 4a の地図に描いてあるシャトル（左上 96・64）は、扉が閉じている。原作は始めから扉が開き、砲（$4AAC。3 面目の艦の砲と同じ絵）が付いている。どちらも動かないので、地図の絵に入れる。
#  2 枚目は物より手前に出る所の型紙：レイノスの地形にはどのますにも手前の印があり、物の側でそれが無いのはシャトルから出て来る機体（$21E2）だけ（検証 411.3）
def shuttle4a(fg):
    from PIL import Image; import io as _io
    url = lambda im: (lambda b: (im.save(b, 'PNG'), 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode())[1])(_io.BytesIO())
    AT = (96, 64); im = Image.open(fg).convert('RGBA'); ship = Image.open(os.path.join(root, 'assets/original/bg/leynos_planeA_s3_start.png')).convert('RGBA'); gun = Image.open(os.path.join(root, 'assets/original/sprites/shots/lgunland.png')).convert('RGBA'); h = gun.height
    ship = ship.crop((0, 0, 160, 48))   # 足場の板は、地図のますの終わり（横 256）まで
    ship.alpha_composite(gun.crop((2 * h, 0, 3 * h, h)), (80 + 32 - h // 2, 24 + 8 - h // 2 + 1)); im.paste(ship, AT)
    pri = Image.new('RGBA', im.size); pri.paste(ship, AT); return url(im), url(pri)
placed = json.load(open(os.path.join(root, 'assets/original/romdata/leynos/placed.json')))
# 奥の背景（romtools/leynos_far.py の絵。上下左右に繰り返す）の送り：場面 → 居る所（ふつうは main。7a_in は 7a の居住区の中）→ [絵の名前, 横の割合, 横に足す px, 縦の割合, 縦に足す px, 自動の送り [速さの増え px/f², 限り px/f]]。
#  絵の中の位置 ＝（画面の左上 ＋ 足す px）× 割合 ＋ 自動の送り。原作の面ごとの処理 $10A84〜$10B88 の値（プ）と、状態ファイルの送りの値（実）。自動の送りは 7b だけ（$8086 が立っている間。7b は始めから立つ $F216）
#  3 面目の星は、横も縦も画面と同じだけ動く（検証 410.3。実。〔訂正 試作 448〕前は縦に動かなかった）。1・2 面目は奥の面が無く、地図の空いたますに星がまかれている（地図と一緒に動く。leynos_far.py の stars が ROM の列の表から地図と同じ大きさの絵を作る。〔訂正 試作 630〕前は 3 面目の星の絵で代えていた）。6c は送りの処理が無く、止まっている。8a は 7a と同じ処理
Y4, Y6, Y7 = 0x1165 / 65536, 0x665 / 65536, 0x9597 / 65536
FAR = {'1': {'1': ['1', 1, 0, 1, 0]}, '2': {'2': ['2', 1, 0, 1, 0]}, '3': {'3': ['3', 1, 0, 1, 0]}, '4a': {'4a': ['4a', .25, 0, Y4, 0]}, '4b': {'4b': ['4b', .25, 0, Y4, 0x1100]}, '4c': {'4c': ['4c', .25, 0, .25, 0]}, '5': {'5': ['5', .5, 0, 0, 0]},
       '6a': {'6a': ['6a', .25, 0, Y6, 0]}, '6b': {'6b': ['6b', .25, 0xc30, Y6, 0]}, '6c': {'6c': ['6c', 0, 0, 0, 0]}, '7a': {'7a': ['7a', .25, 0, Y7, 0], '7a_in': ['7a_in', .25, 0, Y7, 0]}, '7b': {'7b': ['7b', .25, 0x165f, Y7, 0, [0x43 / 65536, 3]]},
       '8a': {'8a': ['8a', .25, 0, Y7, 0]}, '8b': {'8b': ['8b', .25, 0x125f, Y7, 0]}, '8c': {'8c': ['8c', .125, 0, 0, 0], 'dark': ['8c_dark', .125, 0, 0, 0]}}
OPEN = json.load(open(os.path.join(root, 'assets/original/romdata/leynos/map_open.json')))
ap = os.path.join(root, 'assets', 'original', 'art.json'); art = json.load(open(ap)); out = {}
for name, title, zg, start in SCENES:
    if name == '3': d = {'W': 2592, 'H': 1280, 'rects': [], 'water': []}   # 3 面目は地図を持たない。画面の送りの限り（右 2271・下 1088。実、st_stage3_play で上・下・右を押し続けた。プは読んでいない）から決めた大きさ：横 2271＋321、縦は奥の面の絵が続く所まで（星 1024 ＋ 大気 256）〔訂正 試作 580：前の縦 1024 では、画面が縦 816 で止まり、大気の線（1056）より下へ下りられなかった〕
    else:
        M = json.load(open(os.path.join(root, 'assets/original/romdata/leynos/stage%s_map.json' % name)))
        rc, water = rects_of(M); d = {'W': M['cols'] * T, 'H': M['rows'] * T, 'rects': rc, 'water': water}
        for key, cells in OPEN.items():   # 地図の書きかえ（原作 $9A6。romtools/leynos_map_open.py）：4b・6b の入口が開く、7a の壁の栓が壊れる。書きかわるますの四角と、そのますの新しい当たり
            if key != 'pic' and cells and (key == name or key.startswith(name + '_')):
                sub = {'attr': [[0] * M['cols'] for _ in range(M['rows'])], 'rows': M['rows'], 'cols': M['cols']}
                for r, c, v in cells: sub['attr'][r][c] = v
                q = [[c * T, r * T + OFF, (c + 1) * T, (r + 1) * T + OFF] for r, c, v in cells]; d.setdefault('pats', {})[key] = {'cut': q, 'add': rects_of(sub)[0], 'cells': q}   # 形は src/field.js の patch
        for key, at in OPEN.get('pic', {}).items():   # 書きかわった所の絵（4b・6b の入口、6a の終わりの壁、7a の壁の栓。書きかわるますだけ。romtools/leynos_map_open.py）
            if key == name or key.startswith(name + '_'):
                op = os.path.join(root, 'assets/original/bg/leynos_s%s_open.png' % key)
                if os.path.exists(op): art['lypat_' + key] = 'data:image/png;base64,' + base64.b64encode(open(op, 'rb').read()).decode(); d.setdefault('pats', {}).setdefault(key, {}).update(at, pic='lypat_' + key)
        apos = os.path.join(root, 'assets/original/bg/lymap/pos.json')   # 絵だけが変わる地図の書きかえ（表 $88E の 4・11 番。romtools/leynos_map_anim.py。解析 34）：絵の名前と、位置・書きかわる四角（{at, cells}）
        if os.path.exists(apos):
            for key, at in json.load(open(apos)).items():
                if key.startswith(name + '_'): art['lypat_' + key] = 'data:image/png;base64,' + base64.b64encode(open(os.path.join(root, 'assets/original/bg/lymap', key + '.png'), 'rb').read()).decode(); d.setdefault('pats', {})[key] = dict(at, pic='lypat_' + key)
        if start is None: start = [M['start'][0] + 160, M['start'][1] + 104]   # 始まりの自機は画面の縦 104（7a・8a は無重力でそのまま、ほかは下の地面に立つ。romtools/scratch/verify/lyzgstart.py。実）
    d.update(name=title, zeroG=zg, start=start, placed=placed.get(name, []))
    fg = os.path.join(root, 'assets/original/bg/leynos_s%s_fg.png' % name); d['art'] = os.path.exists(fg)
    if d['art']: art['lyfg_' + name] = 'data:image/png;base64,' + base64.b64encode(open(fg, 'rb').read()).decode()
    if name == '4a': art['lyfg_4a'], art['pri_lyfg_4a'] = shuttle4a(fg)
    d['far'] = {'main' if k == name else k: dict({'pic': v[0], 'bands': [[0, v[1], v[1] * v[2], v[3], v[3] * v[4]]]}, **({'run': v[5]} if len(v) > 5 else {})) for k, v in FAR[name].items()}; d['sky'] = 'space'   # sky は絵が無い時の空
    for k in {q['pic'] for q in d['far'].values()}: art['far_' + k] = 'data:image/png;base64,' + base64.b64encode(open(os.path.join(root, 'assets/original/bg/leynos_s%s_far.png' % k), 'rb').read()).decode()
    d['pics'] = {}
    for key, (sc, f, ax, ay, box) in PICS.items():   # 大きい物の絵。pics は絵の中の「物体の中心」の位置
        if sc == name:
            from PIL import Image; import io as _io
            im = Image.open(os.path.join(root, 'assets/original/bg', f)).convert('RGBA')
            if box: im = im.crop(box); ax -= box[0]; ay -= box[1]
            buf = _io.BytesIO(); im.save(buf, 'PNG'); art[key] = 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode(); d['pics'][key] = [ax, ay]
    out[name] = d; print(name, title, 'px', d['W'], d['H'], 'rects', len(d['rects']), '水', len(d['water']), '置く物', len(d['placed']), '絵', d['art'], 'start', start)
# 敵・味方・置く物の絵（取りこんだ見本から切る。tools/leynos_unit_pics.py）。位置は絵の中の「物体の中心」
import sys, io; sys.path.insert(0, os.path.join(root, 'tools')); import leynos_unit_pics as UP
for key, u in UP.UNITS.items():
    r = UP.cut(*u)
    if not r: print('絵が切れなかった', key); continue
    buf = io.BytesIO(); r[0].save(buf, 'PNG'); art[key] = 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode(); out['2']['pics'][key] = r[1]
# 何枚もの部品で描かれる物（romtools/leynos_tile_cut.py がタイルの番号で切る）
PD = os.path.join(root, 'assets/original/sprites/leynos/parts')
for key, at in json.load(open(os.path.join(PD, 'pos.json'))).items(): art[key] = 'data:image/png;base64,' + base64.b64encode(open(os.path.join(PD, key + '.png'), 'rb').read()).decode(); out['2']['pics'][key] = at
# 向きの数だけ形がある物（上〜右の 1/4 周ぶん。romtools/scratch/verify/lyring_pics.py が撮る。描くのは page.html の turnPic）
for f in sorted(os.listdir(os.path.join(root, 'assets/original/sprites/leynos/turn'))): art[f[:-4]] = 'data:image/png;base64,' + base64.b64encode(open(os.path.join(root, 'assets/original/sprites/leynos/turn', f), 'rb').read()).decode()
print('切った絵', len([k for k in out['2']['pics'] if k.startswith('lyu_')]))
json.dump(art, open(ap, 'w'))
txt = ('// レイノスの全部の場面のデータ。tools/make_leynos.py が作る。手で直さない。\n'
       '// rects：当たり [x0, y0, x1, y1, すり抜け, 左の上面, 右の上面]（地図の px、左上原点。坂だけ 7 個）。water：水の範囲。placed：位置で置く物 [横, 縦, 出す処理の番地]。start：開始時の自機の位置\n'
       'const LEYNOS = ' + json.dumps(out, separators=(',', ':'), ensure_ascii=False) + ';\nif (typeof module !== \'undefined\') module.exports = { LEYNOS };\n')
open(os.path.join(root, 'assets', 'original', 'leynosdata.js'), 'w', encoding='utf-8').write(txt)
