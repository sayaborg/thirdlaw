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
# レイノス2 の任務 1〜7（場面 21〜27）。題と、それぞれの面の見た目（森、山の斜面、屋内の試合場、荒野の道、大きな乗り物の上、宇宙の艦の外板、宇宙空間）は実機の画面から（解析 10・11）。
# 地形の形と配置は原作を読めていないので仮（【仮】）。任務 6・7 は原作でも重力 0（面の印）
L2 = ['森林地帯に潜んでいる敵残存兵力を一掃せよ', '山岳地帯を抜け、前線基地内の敵をせん滅せよ', 'トーナメントで腕試しだ！', '補給部隊をシャトル基地まで護衛せよ', '攻略ポイントまで進行せよ', 'ハーディア宇宙要塞に潜行せよ', '超ド級機動兵器QZを追え!!!']
def l2rects(i, W2):
    if i == 1:   # 山の斜面：上りと下りの坂をつないだ形（坂は [x0, y0, x1, y1, 0, 左の上面, 右の上面]）
        r = [[0, 400, 600, 480, 0]]; x = 600; y = 400
        for dy in (-40, -40, 0, 40, -40, 0, 40, 40):
            y2 = y + dy; top = min(y, y2); r.append([x, top, x + 300, 480, 0, y, y2] if dy else [x, y, x + 300, 480, 0]); x += 300; y = y2
        r.append([x, y, W2, 480, 0]); return r
    if i == 2: return [[0, 400, W2, 480, 0], [200, 300, 420, 312, 1], [600, 300, 820, 312, 1], [380, 210, 640, 222, 1]]   # 屋内の試合場：床と、すり抜けの足場 3 枚
    if i == 4: return [[0, 400, W2, 480, 0]]    # 大きな乗り物の上：甲板だけ
    if i == 5: return [[0, 400, W2, 480, 0]]    # 宇宙の艦の外板：床だけ（磁石の靴で歩く）
    if i == 6: return []                          # 宇宙空間：地面なし
    return [[0, 400, W2, 480, 0]]
for i, title in enumerate(L2):
    W2 = [3200, 4800, 1024, 4800, 1024, 4000, 2400][i]
    out[21 + i] = {'name': 'レイノス2 任務 %d' % (i + 1), 'title': title, 'W': W2, 'H': 480, 'start': [120, 380] if i != 6 else [300, 240], 'zeroG': i in (5, 6), 'sky': True, 'rects': l2rects(i, W2)}
out = dict(sorted(out.items()))
json.dump(art, open(ap, 'w'))
txt = ('// ヴァルケンの残りの場面（地形だけ）のデータ。tools/make_valken_scenes.py が作る。手で直さない。\n'
       '// rects：当たり [x0, y0, x1, y1, すり抜け, 左の上面, 右の上面]（地図の px、左上原点。坂だけ 7 個）。start：記録したときの自機の位置（地図の px）\n'
       'const VSCENES = ' + json.dumps(out, separators=(',', ':'), ensure_ascii=False) + ';\nif (typeof module !== \'undefined\') module.exports = { VSCENES };\n')
open(os.path.join(root, 'assets', 'original', 'vscenes.js'), 'w', encoding='utf-8').write(txt)
