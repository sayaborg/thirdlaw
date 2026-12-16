#!/usr/bin/env python3
"""レイノスの全部の場面（地図 14 枚＋地図を持たない 3 面目）の当たり・置く物・地図の絵を、試作が読める形に書き出す。
  python3 tools/make_leynos.py -> assets/original/leynosdata.js と assets/original/art.json（lyfg_<場面>）
元は assets/original/romdata/leynos/stage*_map.json・placed.json（romtools/leynos_maps_all.py・leynos_placed.py）と assets/original/bg/leynos_s*_fg.png。
どれも原作から取り出したものなので assets/original の外へは出さない。地形の種類の読み方は tools/make_leynos1.py と同じ（その surf を使う）。"""
import json, os, re, base64
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(root, 'tools', 'make_leynos1.py'), encoding='utf-8').read()
exec(re.search(r'^def surf\(code\):.*?^    return seg\n', src, re.S | re.M).group(0))
T, OFF = 16, 16   # ます 16 px。当たりを 16 px 下げる理由は make_leynos1.py と同じ（原作は物体の中心で地形を見る）
# 場面：名前、面、無重力か、開始の位置（地図の px。None は見出しの値から）。開始の位置の出どころ：見出し（開始時の画面の位置）＋自機の画面上の位置（160, 足元 144）。
# 見出しに開始の位置が無い場面（4b・6b・7b・8b）と、左の端から入る場面（4c・6c・8c）は、実機で場面が切り替わった直後の画面と自機の位置（解析 09・10・14）から。
SCENES = [('1', '1 ガニメデ基地', 0, None), ('2', '2（丘を下って着陸地点へ）', 0, None), ('3', '3 宇宙', 1, [320, 488]), ('4a', '4-1 落ちる', 1, None), ('4b', '4-2 森と水辺', 0, [288, 113]), ('4c', '4-3 縦の通路', 0, [350, 144]),
          ('5', '5 水の上の基地', 0, None), ('6a', '6-1 崖を下る', 0, None), ('6b', '6-2 丘を登る', 0, [177, 1401]), ('6c', '6-3 建物の中', 0, [53, 400]),
          ('7a', '7-1 居住区', 1, None), ('7b', '7-2 宇宙', 1, [194, 381]), ('8a', '8-1 宇宙', 1, None), ('8b', '8-2 宇宙', 1, [194, 280]), ('8c', '8-3 建物の中', 0, [53, 81])]
def rects_of(M):
    A, R, C = M['attr'], M['rows'], M['cols']; rects = []; water = []
    for r in range(R):
        c = 0
        while c < C:
            if A[r][c] == 0x80:   # 水（床の無い所。当たりにはしない。場所だけ記録する）
                c0 = c
                while c < C and A[r][c] == 0x80: c += 1
                water.append([c0 * T, r * T + OFF, c * T, (r + 1) * T + OFF]); continue
            s = surf(A[r][c])
            if s is None:
                c0 = c
                while c < C and surf(A[r][c]) is None and A[r][c] != 0x80: c += 1
                rects.append([c0 * T, r * T, c * T, (r + 1) * T, 0]); continue
            for a, b, d0, d1 in s:
                x0, x1, y = c * T + a, c * T + b, r * T
                if d0 == d1 == 0: rects.append([x0, y, x1, y + T, 0])
                else: rects.append([x0, y + min(d0, d1), x1, y + T, 0, y + d0, y + d1])
            c += 1
    rects.sort(key=lambda q: (len(q), q[0], q[2], q[1])); out = []
    for q in rects:
        p = out[-1] if out else None
        if p and len(q) == 5 and len(p) == 5 and p[0] == q[0] and p[2] == q[2] and p[3] == q[1]: p[3] = q[3]
        else: out.append(q)
    for q in out:
        q[1] += OFF; q[3] = min(R * T + OFF, q[3] + OFF)
        if len(q) > 5: q[5] += OFF; q[6] += OFF
    return out, water
# 大きい物の絵（背景の A 面から取り出したもの）：名前 → (場面、ファイル、絵の中の物体の中心 横・縦、切る範囲)。
# 物体の中心は、実機の画面と絵を照らし合わせて求めた（romtools/leynos_anchor.py。色の一致 88〜95 %）。6a は絵に地面と表示の切れ端が混ざるので、艦の所だけ切る（一致は低く、目で確かめた）
PICS = {'lyescort': ('2', 'leynos_planeA_s2_escort.png', 79, 25, None), 'lyland': ('2', 'leynos_planeA_s2_landing.png', 88, 26, None),
        'lyship3': ('3', 'leynos_planeA_s3_start.png', 80, 24, None), 'lyboss3': ('3', 'leynos_planeA_s3_boss.png', 95, 48, None),
        'lyboss6a': ('6a', 'leynos_planeA_s6a_boss.png', 368, 169, (258, 78, 512, 190))}
placed = json.load(open(os.path.join(root, 'assets/original/romdata/leynos/placed.json')))
OPEN = json.load(open(os.path.join(root, 'assets/original/romdata/leynos/map_open.json')))
ap = os.path.join(root, 'assets', 'original', 'art.json'); art = json.load(open(ap)); out = {}
for name, title, zg, start in SCENES:
    if name == '3': d = {'W': 2592, 'H': 1024, 'rects': [], 'water': []}   # 3 面目は地図を持たない。画面の送りの範囲（横 160〜2270、縦 384）から決めた大きさ
    else:
        M = json.load(open(os.path.join(root, 'assets/original/romdata/leynos/stage%s_map.json' % name)))
        rc, water = rects_of(M); d = {'W': M['cols'] * T, 'H': M['rows'] * T, 'rects': rc, 'water': water}
        for key, cells in OPEN.items():   # 地図の書きかえ（原作 $9A6。romtools/leynos_map_open.py）：4b・6b の入口が開く、7a の壁の栓が壊れる。書きかわるますの四角と、そのますの新しい当たり
            if key != 'pic' and (key == name or key.startswith(name + '_')):
                sub = {'attr': [[0] * M['cols'] for _ in range(M['rows'])], 'rows': M['rows'], 'cols': M['cols']}
                for r, c, v in cells: sub['attr'][r][c] = v
                d.setdefault('rewrite', {})[key] = {'cut': [[c * T, r * T + OFF, (c + 1) * T, (r + 1) * T + OFF] for r, c, v in cells], 'add': rects_of(sub)[0]}
        if name in OPEN:
            op = os.path.join(root, 'assets/original/bg/leynos_s%s_open.png' % name)   # 開いた入口の絵（書きかわるますだけ。romtools/leynos_map_open.py）
            if os.path.exists(op): art['lyopen_' + name] = 'data:image/png;base64,' + base64.b64encode(open(op, 'rb').read()).decode(); d['openAt'] = OPEN['pic'][name]
        for key, at in OPEN.get('pic', {}).items():   # 面の途中で 1 列ずつ書きかわる所の絵（7a の壁の栓。解析 22）
            if key.startswith(name + '_'):
                op = os.path.join(root, 'assets/original/bg/leynos_s%s_open.png' % key)
                if os.path.exists(op): art['lyopen_' + key] = 'data:image/png;base64,' + base64.b64encode(open(op, 'rb').read()).decode(); d.setdefault('plugs', {})[key] = at
        apos = os.path.join(root, 'assets/original/bg/lymap/pos.json')   # 絵だけが変わる地図の書きかえ（表 $88E の 4・12・13・11 番。romtools/leynos_map_anim.py。解析 34）：絵の名前と左上の位置
        if os.path.exists(apos):
            for key, at in json.load(open(apos)).items():
                if key.startswith(name + '_'): art['lyanim_' + key] = 'data:image/png;base64,' + base64.b64encode(open(os.path.join(root, 'assets/original/bg/lymap', key + '.png'), 'rb').read()).decode(); d.setdefault('anims', {})[key] = at
        if start is None: start = [M['start'][0] + 160, M['start'][1] + 144]
    d.update(name=title, zeroG=zg, start=start, placed=placed.get(name, []))
    fg = os.path.join(root, 'assets/original/bg/leynos_s%s_fg.png' % name); d['art'] = os.path.exists(fg)
    if d['art']: art['lyfg_' + name] = 'data:image/png;base64,' + base64.b64encode(open(fg, 'rb').read()).decode()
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
print('切った絵', len([k for k in out['2']['pics'] if k.startswith('lyu_')]))
json.dump(art, open(ap, 'w'))
txt = ('// レイノスの全部の場面のデータ。tools/make_leynos.py が作る。手で直さない。\n'
       '// rects：当たり [x0, y0, x1, y1, すり抜け, 左の上面, 右の上面]（地図の px、左上原点。坂だけ 7 個）。water：水の範囲。placed：位置で置く物 [横, 縦, 出す処理の番地]。start：開始時の自機の位置\n'
       'const LEYNOS = ' + json.dumps(out, separators=(',', ':'), ensure_ascii=False) + ';\nif (typeof module !== \'undefined\') module.exports = { LEYNOS };\n')
open(os.path.join(root, 'assets', 'original', 'leynosdata.js'), 'w', encoding='utf-8').write(txt)
