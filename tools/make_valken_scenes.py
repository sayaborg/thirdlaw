#!/usr/bin/env python3
"""ヴァルケンの残りの場面（4〜17。8 は地図がないので、空だけの場面として足す）の当たりと地図の絵を、試作が読める形に書き出す。地形だけ（敵・仕掛け・進行はない）。
  python3 tools/make_valken_scenes.py -> assets/original/vscenes.js と assets/original/art.json（vs04 など）
元は assets/original/romdata/scenes/ の scene_XX_attr.npy（当たり）、scene_XX.png（地図の絵）、info.json（記録したときの画面と自機の位置）。
ますの値の読み方と、四角へのまとめ方は tools/tiles.py（3 作品で共通）。原作から取り出したものなので assets/original の外へは出さない。"""
import os, json, re, io, base64
import numpy as np
from PIL import Image
import tiles, breaks
from pics import bits
from l2kinds import NAME   # レイノス2 の番地 → 種類の名前
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sc = os.path.join(root, 'assets', 'original', 'romdata', 'scenes')
rects_of = lambda A: tiles.rects(*A.shape, tiles.valken_map(A))
info = json.load(open(os.path.join(sc, 'info.json')))
# 場面 → ステージ（解析 15〜20）。重力：場面 4（艦の外壁）は無重力＋磁石の靴。5・6（大気圏突入）は原作では落ちていく場面で、ここでは選んだ重力のまま（仮）
NAMES = {4: '3 アーク・ノバ（外壁・エンジン）', 5: '4 大気圏突入（前）', 6: '4 大気圏突入（後）', 7: '5 黄昏の追撃', 9: '6 銃火山脈（1）', 10: '6 銃火山脈（2）', 11: '6 銃火山脈（3）',
         12: '7 兵士達の終幕（1）', 13: '7 兵士達の終幕（2）', 14: '7 兵士達の終幕（3）', 15: '7 兵士達の終幕（4）', 16: '7 兵士達の終幕（5）', 17: '7 兵士達の終幕（6）'}
# 奥の景色（BG2。絵は romtools/valken_far.py）：場面 → 居る所（ふつうは main）→ {pic 絵の名前, bands 帯の一覧, run 自動の送り [速さの増え, 限り]}。
#  帯 ＝ [画面の始めの行, 横の割合, 横に足す px, 縦の割合, 縦に足す px, 横をくり返す長さ]：その行から次の帯までを、画面の左上 × 割合 ＋ 足す px だけ送って描く（絵の px）。縦の割合が一覧の時は [画面の縦, 絵の縦] の折れ線。
#  原作の係（$86:E8B5〜$86:EC7A）が毎 f 書く、行ごとの送りの表（$7E:1ECA〜）と同じ形。割合はプログラムの値で、実機の表の値とも合う（romtools/valken_far.py が出す）。
#   9・11 は 1/64 と 1/4（$86:EAF4。9 は本当は画面の動いた量の合計 ÷ 64）、12・13 は 1/64 と 1/2（$86:EC2B）、14 は横 1/4・縦は途中だけ 1/2（$86:EC3D）、15 は止まっている（窓の外の燃える町。〔訂正 試作 520〕前は 14 と同じ絵を使っていた）、16 は 1/2・1/3（48 px ごとにくり返す）・1/4・1/6・1/8（$86:EA9F）、
#   7 は止まった空と 1/8（$86:E9F3。足す量は下の FAR7）、4 は止まっている（$84:EC40）、6 は止まった山（$86:E9E3。帯 167〜 の手前の岩は横がカメラと同じ $19CC＝地面で、機体より前に見えるので、下の VFRONT）。blast は噴煙が立ったあと。
#   5・8 は時計で動くので、送りは場面の係（vscene.js）が s.farAt に書く。10 は洞窟の奥（横 1/16・縦 1/4。検証 410.2。〔訂正 試作 448〕前は「ほぼ黒」として持っていなかった。腕の機械が出ている間、原作は奥の面を腕の絵に使うので洞窟は見えないが、試作は出したままにする【案】）。17 の BG2 はボスの体
HALL = [[0, -449], [448, -1], [704, 127], [960, 383]]
FAR7 = 1188   # 場面 7 の奥の景色に足す横の px（$7E:1EC2。プ＋実）：始まりの飛んでいる間、画面の係 $82:B61D が毎 f 1 ずつ足し、操作が戻る時に 1188 で止まる（場面のあいだ変わらない。状態 st_s7_x・st_sc07_boss など）。試作は飛ぶ間も止まったあとの値
VFAR = {4: {'main': {'pic': 'v04', 'bands': [[0, 0, 0, 0, 0]]}}, 5: {'main': {'pic': 'v05a', 'bands': []}, 'low': {'pic': 'v05b', 'bands': []}},
        6: {'main': {'pic': 'v06', 'bands': [[0, 0, 0, 0, 0]]}, 'blast': {'pic': 'v06b', 'bands': [[0, 0, 0, 0, 0]]}}, 7: {**{k: {'pic': p, 'bands': [[0, 0, 0, 0, 0], [100, 1 / 8, FAR7, 1 / 16, 0], [186, 1 / 8, FAR7, 0, 0]]} for k, p in (('main', 'v07'), ('dusk1', 'v07d1'), ('dusk2', 'v07d2'), ('dusk3', 'v07d3'), ('dusk4', 'v07d4'))}, 'silo': {}},
        8: {'main': {'pic': 'v08', 'bands': []}}, 9: {'main': {'pic': 'v09', 'bands': [[0, 1 / 64, 0, 0, 0], [100, 1 / 4, 0, 0, 0]]}}, 10: {'main': {'pic': 'v10', 'bands': [[0, 1 / 16, -1, 1 / 4, 0]]}}, 11: {'main': {'pic': 'v11', 'bands': [[0, 1 / 64, 0, 0, 0], [100, 1 / 4, 0, 0, 0]]}},
        12: {'main': {'pic': 'v13', 'back': 'v13sky', 'bands': [[0, 1 / 64, 0, 0, 0], [108, 1 / 2, 0, 0, 0]]}}, 13: {'main': {'pic': 'v13', 'back': 'v13sky', 'bands': [[0, 1 / 64, 0, 0, 0], [108, 1 / 2, 0, 0, 0]]}},
        14: {'main': {'pic': 'v14', 'bands': [[0, 1 / 4, 0, HALL, 0]]}}, 15: {'main': {'pic': 'v15', 'bands': [[0, 0, 0, 0, 0]]}},
        16: {'main': {'pic': 'v16', 'bands': [[0, 1 / 2, 0, 0, 0], [43, 1 / 3, 0, 0, 0, 48], [59, 1 / 4, 0, 0, 0], [69, 1 / 6, 0, 0, 0], [76, 1 / 8, 0, 0, 0]]}}}
# 母艦の足場 [左, 幅, 上, 厚さ]（場面 5・6。母艦の位置 $7A・$7C からの px）：表 $83:CEA1＝[168, 240, 16, 16] を $82:E1FF が見る。下からは抜けて、上から落ちた時だけ乗る。支えるのは自機だけ（種類 3。検証 473.1）。
#  E1FF は自機の中心から 19 px 下（自機の ＋10）で測るが、地面に立つ自機の足もとは中心の 27 px 下（実：中心 181・地面 208）。同じ足もとで測ると、足場の上は 16 ＋ 8 ＝ 24（絵の甲板の上の面とも合う）
DECK = [168, 240, 24, 16]
# 物より手前の景色（形は VFAR と同じ）：場面 6 の岩。母艦が降りてくる間は、係が今の帯を s.frontAt に書く（地図は母艦に付いているので、地面の方が動いて見える）
# ステージ1〜3 の奥の景色：帯は面の表（src/game.js の STAGES の欄 far）。絵のファイルの名前だけ
VSTAGE = {'v00': 'valken_far_00', 'v01': 'valken_far_01', 'v02': 's3_out_bg2', 'v03': 's3_in_bg2'}
# 地図の絵の上に重ねる、くり返すコマ（romtools/valken_water.py の絵 run_vs<場面>_<コマ>。試作 526）：n コマを every f ごとに順に替える。場面 10 の滝と水たまり（原作は色の組 2 の 5 色を 3 f ごとに回す。実）
RUN = {10: {'n': 4, 'every': 3}}
VFRONT = {6: {'main': {'pic': 'v06r', 'bands': [[0, 1, 0, 0, 0]]}}}
def clear(png):
    """地図の絵の「何も無い所」の色（romtools/extract_all.py が塗った 40,24,56。原作のどの色の表にも無い）を透明にする"""
    a = np.array(Image.open(io.BytesIO(png)).convert('RGBA')); a[(a[..., :3] == (40, 24, 56)).all(-1)] = 0; b = io.BytesIO(); Image.fromarray(a).save(b, 'PNG', optimize=True); return b.getvalue()
ap = os.path.join(root, 'assets', 'original', 'art.json'); art = json.load(open(ap)); out = {}
for k in [k for k in art if k.startswith('far_v')]: del art[k]
for k in sorted({*VSTAGE, *(q['pic'] for V in (VFAR, VFRONT) for t in V.values() for q in t.values() if q), *(q['back'] for t in VFAR.values() for q in t.values() if q and 'back' in q)}): art['far_' + k] = 'data:image/png;base64,' + base64.b64encode(open(os.path.join(root, 'assets/original/bg/%s.png' % VSTAGE.get(k, 'valken_far_' + k[1:])), 'rb').read()).decode()
for n, q in RUN.items():
    for k in range(q['n']): art['run_vs%02d_%d' % (n, k)] = 'data:image/png;base64,' + base64.b64encode(open(os.path.join(root, 'assets/original/bg/valken_run_%02d_%d.png' % (n, k)), 'rb').read()).decode()
# 物より手前に出る所の型紙（romtools/valken_front.py。検証 411.2）：pri_<地図の絵の名前>。地図の絵を作りかえる場面 7 は、同じ作りかえをする（下の wide7）
for k in [k for k in art if k in ('pri_bg1', 'pri_s2bg', 'pri_s3outBg1', 'pri_s3inBg1') or k.startswith(('pri_vs0', 'pri_vs1'))]: del art[k]   # この道具が作る物だけを消す（〔訂正 試作 644〕前は tools/make_leynos.py の pri_lyfg_4a も消していた）
front = lambda n: Image.open(os.path.join(root, 'assets/original/bg/valken_front_%02d.png' % n)).convert('RGBA')
def pri(k, im): b = io.BytesIO(); bits(im, b); art['pri_' + k] = 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
for n, k in enumerate(('bg1', 's2bg', 's3outBg1', 's3inBg1')): pri(k, front(n))
def wide7(im):
    q = Image.new(im.mode, (im.width + 2048, im.height))
    for k in range(4): q.paste(im.crop((0, 0, 512, im.height)), (512 * k, 0))
    q.paste(im, (2048, 0)); return q
for n, name in NAMES.items():
    if os.path.exists(os.path.join(root, 'assets/original/bg/valken_front_%02d.png' % n)): pri('vs%02d' % n, (wide7 if n == 7 else lambda q: q)(front(n)))
    A = np.load(os.path.join(sc, 'scene_%02x_attr.npy' % n)); H, W = A.shape; q = info[str(n)]
    cy = q['cam'][1] - 65536 if q['cam'][1] > 32767 else q['cam'][1]
    st = [q['cam'][0] + q['player'][0], cy + q['player'][1]]
    extra = {}
    if n == 4:   # 場面 4：主エンジン 4 基（配置表の種類 00・副番号 14）。エンジンと、その上の噴射の柱（地図の上の端まで）は、壊すと書きかわる地形（検証 407.4。プ＋実）：
        #  エンジンは表の順に 1 f に 1 ます（下に高さ 48 px の台が残る）、柱は下から上へ、6 f ごとに 1 段（$82:F663）。〔訂正 試作 443〕前は柱とエンジンを 1 つの四角にして、壊れた f に全部消し、床を平らにしていた
        objs = json.load(open(os.path.join(sc, 'objects.json')))['4']; eng = []
        for k, x, y, sub in sorted((o for o in objs if o[0] == 0 and o[3] == 14), key=lambda o: -o[1]):   # 右下から順（壊して進む順）
            cs = [c for c in range(W) if A[0][c] and abs(c - x // 16) < 8]; c0, c1 = min(cs), max(cs); r = 0
            while r < H and not (A[r][c0 - 1] and (c1 + 1 >= W or A[r][c1 + 1])): r += 1
            up = [[c * 16, q * 16, -1, []] for q in range((y - 16) // 16 - 1, -1, -1) for c in range(c0, c1 + 1)]
            eng.append({'x': x, 'y': y, 'col': [c0 * 16, 0, (c1 + 1) * 16, r * 16], 'top': y - 24, 'brk': [{'rows': breaks.rows(4, A, k, x, y, sub)}, {'rows': up, 'every': 6, 'n': c1 + 1 - c0}]})
        extra = {'engines': eng, 'brkPic': 'v04brk', 'bridges': [[o[1], o[2]] for o in objs if o[0] == 86]}
    pic = clear(open(os.path.join(sc, 'scene_%02x.png' % n), 'rb').read())
    if n == 6:   # 場面 6：地図は地面だけで、絵の面には母艦が出る（手前の岩は奥の面。上の VFRONT）。絵は romtools/valken_far.py の ship が、着地して止まった形で組む。母艦の位置（原作の $7A・$7C）は地図の (220, 381)。始めの位置は、母艦が止まった時の自機（母艦の右 205・上 3 px）
        pic = open(os.path.join(root, 'assets/original/bg/valken_s06.png'), 'rb').read(); x, y = 2268 - 2048, 256 + 125; extra = {'ship': {'at': [x, y]}}; st = [x + 205, y - 3]
    if n == 7:   # 場面 7：始めの地面は「横 512 px の地図をくり返す」作り（解析 21 の実測）。原作の座標（配置表・カメラ）は、地図の x に 512、1024、1536、2048 を順に足したもの
        #  試作では、地図の左の 512 px を 4 回前に足して 1 本に伸ばす。伸ばした地図の x ＝ 原作の座標（配置表・会話の表・カメラの値をそのまま使える。〔訂正 試作 488〕前は 3 回だけ足して、使う所ごとに 512 を引いていた。検証 449.3）
        A = np.concatenate([A[:, :32]] * 4 + [A], axis=1); W = A.shape[1]
        buf = io.BytesIO(); wide7(Image.open(io.BytesIO(pic))).save(buf, 'PNG'); pic = buf.getvalue()
        st = [660, 492]   # 自動で飛んで降りたあとの位置（検証 335.1・試作 372 の実測。src/game.js の ENTER と同じ所）
        objs = json.load(open(os.path.join(sc, 'objects.json')))['7']; extra = {'objs': objs, 'brkPic': 'v07brk', 'brk': breaks.objs_rows(7, A, objs, (0x00, 0x2E))}   # brk：何番目の物か → 壊れると書きかわるます（樽と斜めの砲。tools/breaks.py）
    if n in (9, 10, 11, 12, 13): extra = {'objs': [[o[0], o[1], o[2], o[3]] for o in json.load(open(os.path.join(sc, 'objects.json')))[str(n)]]}   # 配置表（場面 9：敵のアサルトスーツ 4 機。場面 11：壊せる砲台 9 個）
    if n == 11: extra.update(brkPic='v11brk', brk=breaks.objs_rows(11, A, json.load(open(os.path.join(sc, 'objects.json')))['11'], (0x00,)))
    if n == 16:   # 場面 16：走り続ける通路。画面の地図の横 $01BC が表 $83:8721 の行 [横, 処理, 足す横, 足す縦] の横に届くたびに、地図の別の所へ移る（処理 $84:90AE は $01BC ＝ 足す横・縦も足す、$84:90B8 は横だけ）。
        #  配置表と試作の座標は、移った分を足し戻した通しの座標（$19CC・$19CE）。検証 383.2・試作 409（プ＋実：状態 st_sc16_play の $01BC・$01BE と $19CC・$19CE の差が、どの区間もこの並びと同じ）
        #  〔訂正 試作 409〕前は「左の 2048 px を右へ 2048・下へ 256 ずつずらして 9 回くり返す」と読んでいた（解析 33）。途中の床の切れた広い所（地図の横 2400〜4000）と、最後の区間（4104〜）が抜けていた
        J = [(2056, 8, 256), (2056, 8, 256), (2056, 8, 256), (4104, 8, 256), (2056, 8, 256), (2056, 8, 256), (2056, 4104, 0)]
        segs, a, o, d = [], 0, 0, 0
        for at, to, dy in J: segs.append([a, at, o, H * 16, d]); o += at - a; a = to; d += dy
        segs.append([a, W * 16, o, H * 16, d])
        extra = {'segs': segs, 'objs': [[q[0], q[1], q[2], q[3]] for q in json.load(open(os.path.join(sc, 'objects.json')))['16']]}
        art['vs16'] = 'data:image/png;base64,' + base64.b64encode(pic).decode()
        out[n] = dict({'name': name, 'W': o + W * 16 - a, 'H': H * 16 + d, 'start': [200, 380], 'zeroG': False, 'rects': rects_of(A)}, **extra)
        print(n, name, 'px', out[n]['W'], out[n]['H'], segs); continue
    if n == 5: extra = {'ship': {'deck': DECK}}
    out[n] = dict({'name': name, 'W': W * 16, 'H': H * 16, 'start': st, 'zeroG': n in (4, 5), 'rects': rects_of(A)}, **extra)
    if n == 6: out[n]['rects'].append([x + DECK[0], y + DECK[2], x + DECK[0] + DECK[1], y + DECK[2] + DECK[3], 3])
    art['vs%02d' % n] = 'data:image/png;base64,' + base64.b64encode(pic).decode()
    print(n, name, 'px', W * 16, H * 16, 'rects', len(out[n]['rects']), 'start', st)
# 場面 8（ステージ5 の後半：打ち上がったシャトルを追う）は地図を持たない。空だけの場面として足す（大きさと開始の位置はこちらで決めた仮のもの。縦に長い空で、下の端の床から始まる）
out[8] = {'name': '5 黄昏の追撃（シャトルを追う）', 'W': 512, 'H': 736, 'start': [112, 529], 'zeroG': False, 'rects': [], 'sky': 'dusk'}   # 一定の速さで昇るシャトルと一緒に動く枠なので、重さはある（設計の見直し 121）
# レイノス2 の任務 1〜7（場面 21〜27）。解析 10〜12。
#  原作から：任務の題（実機の画面）、**敵の配置（位置・種類・出る条件。配置の表 place.json。romtools/leynos2_place.py）**、種類ごとの耐久力（実機の主記憶。物体の +1C）、
#   **地形の当たり（当たりの地図 col.json。romtools/leynos2_col.py。解析 13）**。実機で自機を落として測った高さ（terrain.json）と、任務 1・2・4 で 1 px 以内で合う。任務 5〜7 は重力 0（面の印）。
#  〔訂正 試作 353〕任務 5・6 の始めの艦は、当たりのある地形だった（検証 318.2）。前は地図の基点を引いていなかったので地図に出ず、【仮】の板を置いていた
l2d = os.path.join(root, 'assets', 'original', 'romdata', 'leynos2')
L2P = json.load(open(os.path.join(l2d, 'place.json'))); L2S = json.load(open(os.path.join(l2d, 'talk.json'), encoding='utf-8')); L2 = L2S['titles']   # 題は原作の文なので、assets/original の中に置く
# 種類（任務のプログラムの中の番地）→［試作での扱い、耐久力、速さ px／f］。耐久力と速さは実機の値（物体の +1C、+10・+12。解析 12 の 8 章）。None は見ていない（仮に 200）
#  g 歩いて跳ぶ敵の機体、f 飛ぶ敵、t 動かない敵（砲台と思われる）、r 小さい物を次々に出す物（落石か。正体は未確認）、b 最後の敵の部品
#  〔試作 364〕鍵は種類の名前（tools/l2kinds.py）。前は番地と任務の組 g・s で引いていて、任務 4 の飛ぶ敵を戦車と取りちがえた（検証 332.2・333）。gate（任務 2 の門）も 1 つの種類
L2K = {'r1': ('g', 200, 2.5), 'r2': ('g', 2000, 3), 'r3': ('f', 1000, 2), 'r4': ('f', None, 2), 'r5': ('t', 2000, 0), 'gate': ('t', 5000, 0), 'r6': ('f', None, 1), 'r9': ('f', 5000, 2), 'r7': ('r', 200, 0),
       'r14': ('f', 200, 2.5), 'r15': ('f', 1000, 2), 'r16': ('f', 4000, 2), 'r18': ('f', 300, 1.5), 'r19': ('f', None, 1), 'r21': ('f', None, 1),
       'r22': ('b', None, 0), 'r22a': ('b', None, 0), 'r22b': ('b', None, 0), 'r22c': ('b', None, 0)}
# 任務ごと：原作の座標（自機の位置と同じ系。配置の表の値から 1024 を引いたもの）から試作の地図への平行移動 X0・Y0、地図の大きさ、始めの位置（原作の座標）
#  〔試作 253〕任務 5 は左の限界が 1024 まで動く（段階の処理。検証 60.2）ので、地図を左へ広げた（前は X0＝3392、W＝6976）。地形は同じ表 l2grid をたどる
#  任務 7 は地形の無い空：広さは動ける範囲そのもの（右の限界 522752、下は時計 60 で開く 31712。検証 59.1・346.3）。QZ は右へ進み続けるので、追って右へ回れる〔訂正 試作 578：前は 2400×960【仮】で、QZ だけが右の端の外へ出て、右から撃てなかった〕
L2M = [dict(X0=0, Y0=2432, W=7680, H=640, st=(320, 2975)), dict(X0=0, Y0=0, W=6656, H=3072, st=(80, 2975)), dict(X0=0, Y0=0, W=512, H=400, st=(200, 95)),
       dict(X0=0, Y0=0, W=15808, H=480, st=(72, 399)), dict(X0=512, Y0=896, W=10368 - 512, H=720, st=(3765, 1296)), dict(X0=400, Y0=400, W=15872 - 400, H=2912, st=(693, 1296)), dict(X0=-300, Y0=-240, W=522752 + 300, H=31712 + 240, st=(181, 265))]
L2C = json.load(open(os.path.join(l2d, 'col.json')))
L2SUB = json.load(open(os.path.join(l2d, 'subtypes.json')))   # 副種類（添え値）で引く種類の表：[逃げた時の DP, 耐久力, 装甲]（romtools/leynos2_subtab.py。検証 49 章）
L2Z = json.load(open(os.path.join(l2d, 'place_zones.json')))   # 任務の途中で読みこむ区域の置き場の表（任務 2 の基地の中。romtools/leynos2_m2_zone.py。検証 53・56 章）
L2DT = json.load(open(os.path.join(l2d, 'damage_tables.json')))   # 傷の式の表（romtools/leynos2_damage.py。解析 43）
L2Y = json.load(open(os.path.join(l2d, 'types.json')))   # 種類ごとの始めの耐久力（プログラムの値。romtools/leynos2_types.py）。実機で見た値（L2K）がないときに使う
def l2grid(i, col=None):   # col：区域の地形（place_zones.json の区域の欄 col。col.json と同じ形）。無ければ任務の始めの地形
    import zlib
    c = col or L2C[str(i + 1)]; b = zlib.decompress(base64.b64decode(c['z'])); return c['w'], c['h'], b
L2SHAPE = json.load(open(os.path.join(l2d, 'tile_shapes.json')))   # 地形のますの形の表（romtools/leynos2_shapes.py。解析 13・検証 316.2）
L2BASE = json.load(open(os.path.join(l2d, 'map_base.json')))   # 地図の基点（任務 → 区域の並び）
def l2rects(i, c, zone=0):   # 当たりの四角 [x0, y0, x1, y1, 種類, 左の上, 右の上, 左の下, 右の下]。種類 0 つまった所、2 下から抜けられて、降りられない床。後ろの 4 つは傾いた物だけ
    X0, Y0, W, H = c['X0'], c['Y0'], c['W'], c['H']; r = []
    if i == 6: return []
    gw, gh, g = l2grid(i, L2Z[str(i + 1)][zone - 1]['col'] if zone else None); base = L2BASE[str(i + 1)][zone]['col']; nc = W // 16 + 1; nr = H // 16 + 1; assert X0 % 16 == Y0 % 16 == 0
    def at(k, ry): x, y = tiles.leynos2_at(X0 + k * 16, Y0 + ry * 16, base, gw * 16, gh * 16); q = (y // 16 * gw + x // 16) * 2; return tiles.leynos2(L2SHAPE, g[q], g[q + 1])
    r = tiles.rects(nr, nc, at)
    if i in (0, 1):   # 【案】原作はブースターで登る高い崖（70 px より上）に、試作の機体でも登れるよう、すり抜けの足場を 60 px おきに足す。ブースターを入れたら外す
        tops = []
        for k in range(nc):
            y = None
            for ry in range(nr):
                v, f = at(k, ry)
                if v and not f: y = ry * 16 + min(min(q[2], q[3]) for q in v); break
            tops.append(H if y is None else y)
        for k in range(1, nc):
            a0, a1 = tops[k - 1], tops[k]; x = k * 16
            if abs(a1 - a0) > 70:
                lo, hi = max(a0, a1), min(a0, a1); yk = lo - 60
                while yk > hi + 20: r.append([x - 56, yk, x, yk + 8, 1] if a1 < a0 else [x, yk, x + 56, yk + 8, 1]); yk -= 60
    return r
# 置き場の組の鍵の軸（0 横、1 縦）：任務 2 だけ縦（解析 12 の 3 章。鍵が落石などの記録の縦 ＋336 とそろう。検証 34 章の「どの状態でも横」は基地の中の状態で見た値【推定】）
L2KAX = [0, 1, 0, 0, 0, 0, 0]
# 味方の部隊（物体 12〜18）のうち試作に入れた種類（検証 40〜42 章：R28 任務 1・R29 任務 2・R31 任務 6）と、人型の味方の機体（物体 9〜11：R27 任務 1・R26 任務 2・R30 任務 4。検証 138〜140。段階 4-1）。動きは src/l2scene.js の L2MINE
L2MINE = {'r25', 'r28', 'r31', 'r26', 'r32', 'r33'}   # r32：任務 6 の人型の味方（物体 12〜18。検証 43・44・50・140 章）
L2SCRIPT = {3, 7}   # 敵を場面の係が出す任務（3 は試合の相手 d.duel、7 は QZ の部品 QZP）：置き場の表の敵の行は使わない
L2MINES = {(12, 18), (9, 11), (160, 251)}   # 味方の物の枠（物体 12〜18・9〜11 と、始めの艦の砲台 r33 の 160〜251。160〜 のほかの物は飾りで、上の L2MINE に無い。〔試作 366〕検証 334.1）
# 〔試作 255〕配置の表は組の処理の前の拍から取り直した（検証 71 章）ので、始めに出た物の記録も元の種類のまま。前の「−4（出しずみ）の種類を任務ごとに足す表 L2SEEN」はやめた
# 〔試作 256〕命令 −11（印の番地の値で次の記録を使うか決める）は、記録の欄 need＝[番地, マスク, 比べる値] にして試作の側で見る（src/l2scene.js の L2MEM）。−11 は −4 にならず、組を通るたびに見直す（検証 73 章）。
#  前の L2FLAG0（$002FFC02 の値を 0 と決めて、ここで飛ばす）はやめた。$002FFC02 は面をまたぐ印（w.carry.flag）なので、任務 1 の結果で変わる
# 命令 −10 が書く番地のうち試作に入れるもの：会話の番号 $06018A58、面をまたぐ印 $002FFC02（任務 1 の鍵 512 で 0 にする）。ほかは任務 6 の鍵 6354 の物 238〜243 の ＋4（飾りを消す。試作に飾りは無い。検証 73 章）
L2MEMW = {0x06018A58, 0x2FFC02}
# 敵を出す物（任務 2 の種類 15・17・18。解析 50 の 2 章、検証 56.6。任務 5 の種類 13。検証 66.3）→ 出す子の処理。出し方は src/l2scene.js の L2GEN
L2GENK = {'gen3': 'r3', 'gen1': 'r1', 'gen6': 'r6', 'gen3b': 'r3', 'gen14': 'r14'}   # gen3b（任務 1 の種類 15）は灰の艇を出す（検証 279。試作 328）。gen14（任務 5 の種類 13）は種類 8 を出す（検証 65・66.3）
def l2types(i):   # 任務の種類の値と副種類の行（鍵は種類の名前）。番地が表 KINDS に無い物は捨てる
    q = {NAME[i + 1, a]: v for a, v in L2Y[str(i + 1)].items() if (i + 1, a) in NAME}
    return q, {NAME[i + 1, a]: v['rows'] for a, v in L2SUB.items() if (i + 1, a) in NAME}
def l2spawns(i, c, d=None):
    main = d is None; d = d or L2P[str(i + 1)]; Y, SUB = l2types(i); sp = []
    for gi, g in enumerate(d['groups']):
        # 「行をいつ使うか」の決まり 3 つは、行の 10 番目の欄 use（無ければ 0）に写すだけにする。道具では選ばない（検証 608.2・609.1。〔訂正 試作 644〕前は −1 を捨て、−9 は難しさ 3 と決めて選んでいた）。見るのは src/l2scene.js の l2use
        #  gl：命令 −9。[下, 上]＝次の記録を使う難しさ $002FFC00。rep：命令 −1。1 つ前の記録を「まだ使っていない」に戻す＝何度でも使う
        #  need：命令 −11。[番地, マスク, 比べる値]＝(値 & マスク) == 比べる値 のとき次の記録を使う。任務 6 の $002FFC35 の下 3 ビットは「要塞へ入る道」：始めは 7（3 つとも）、
        #   要塞の入り口でカメラの高さから 1（上の道）・2（中の道）・4（下の道）のどれかになる（本体 $06037510。解析 16）。道ごとの敵は別々の通路にいるので、試作は 3 つとも置く。src/l2scene.js の L2MEM が値を返す番地は $002FFC35・$002FFC02・$C00000B9
        when, at = {}, len(sp)   # at：1 つ前の記録の行が入った所
        for t, cnt, par, s0, s1, x, y in g['recs']:
            if t == -9: when['gl'] = [par >> 8, par & 255]; continue
            if t == -11: when['need'] = ['%X' % (s0 << 16 | s1), par >> 8, cnt]; continue
            if t == -1:
                for r in sp[at:]: r[9] = {**(r[9] or {}), 'rep': 1}
                continue
            use, when, at = when or 0, {}, len(sp)
            if -8 <= t <= -5:  # 限界を寄せる物を置く命令（−5 左・−6 右・−7 上・−8 下。目標は ＋4 の 4 バイト、1/16 px。検証 58 章）。行の 4 つ目＝目標（地図の px）、5 つ目＝限界の番号 0〜3。動きは src/l2scene.js の L2MOVE
                k = -5 - t; sp.append([x // 16 - 1024 - c['X0'], y // 16 - 1024 - c['Y0'], 'L', (s0 << 16 | s1) // 16 - 1024 - c['X0' if k < 2 else 'Y0'], k, 0, 0, '', par, use, gi]); continue
            if t == -3:   # 止めの印 $0602F9CE を立てる命令（$06030D84。検証 199）：区域を読み直すまで置き場の表をたどらない。中心に ＋4・＋6（符号つきの語、1/16 px）を足すが、次の f にカメラが書き直す（同じ f に中心を読む物にだけ見える）
                sg = lambda v: v - 65536 if v >= 32768 else v
                sp.append([x // 16 - 1024 - c['X0'], y // 16 - 1024 - c['Y0'], 'S', sg(s0) / 16, sg(s1) / 16, 0, 0, '', par, use, gi]); continue
            if t == -10:  # ＋4 の 4 バイトの番地に ＋1 のバイト（cnt）を書く命令（検証 57.2・73 章）。上の L2MEMW の番地だけを行 'M'（4 つ目＝書く値、8 つ目＝番地）にする。〔試作 256〕前は会話の番号だけを行 'T' にしていた
                if (s0 << 16 | s1) in L2MEMW: sp.append([x // 16 - 1024 - c['X0'], y // 16 - 1024 - c['Y0'], 'M', cnt, t, 0, 0, '%X' % (s0 << 16 | s1), par, use, gi])
                continue
            h = NAME.get((i + 1, d['handlers'][t])) if t > 0 else None   # 種類の名前（表に無い番地は None）
            if (s0, s1) in L2MINES and h in L2MINE:                                          # 味方（物体 12〜18 の部隊・9〜11 の人型の機体。検証 40〜42・138 章）：出す。耐久力と装甲の番号は種類の値（types.json の hp・v22）
                ty = Y[h]; sp.append([x // 16 - 1024 - c['X0'], y // 16 - 1024 - c['Y0'], 'a', ty['hp'], t, 0, 0, h, par, use, gi, ty['v22']]); continue
            if t <= 0 or (s0, s1) != (81, 112): continue                           # 味方の機体（物体 9〜11）、上の L2MINE に無い輸送機・補給部隊など（12〜18）、飾り（160〜）は出さない
            if h in L2GENK:                                                  # 敵を出す物：行の 4 つ目と 6 つ目は子の耐久力と値、12 個目は子 [形, 処理]
                kid = L2GENK[h]; kk = L2K[kid]; khp = Y.get(kid, {}).get('hp') or kk[1]
                sp.append([x // 16 - 1024 - c['X0'], y // 16 - 1024 - c['Y0'], 'p', khp, t, kk[2], 0, h, par, use, gi, [kk[0], kid], cnt + 1]); continue
            k = L2K.get(h)
            if not k or i + 1 in L2SCRIPT: continue
            ty = Y.get(h, {}); sub = SUB.get(h); hp = sub[min(par & 255, len(sub) - 1)][1] if sub else ty.get('hp') or k[1] or 200   # 任務ごとのプログラムの値を先に使う（L2K は別の任務で見た値。レイノス2 解析 20）。副種類の表のある種類（r19）はその行の耐久力（〔試作 245〕前は既定の 200）。〔訂正 試作 364〕前は「$060A62B0 だけは、プログラムの値 30000 が合わないので 300 のまま【仮】」としたが、30000 は任務 5 の別の物（味方 r25）の値で、任務 6 の r18 のプログラムの値は 300（検証 333.3）
            sp.append([x // 16 - 1024 - c['X0'], y // 16 - 1024 - c['Y0'], k[0], hp, t, k[2], 0, h, par, use, gi, 0, cnt + 1])   # 〔試作 342〕終わりの 2 つ：12 個目は空き（出す物の子の欄と同じ所）、13 個目は入る枠の数（記録の ＋1 のバイト＋1。続けて空いた枠が要る数。検証 295）。その前の 5 つ：空き（〔試作 364〕前は門の役の印。今は種類 gate）、種類の名前（絵と動きを選ぶ鍵。tools/l2kinds.py）、記録の添え値（種類の中の型を選ぶ。任務 6 の r19 で使う。解析 40）、use（いつ使うか。上の注。0 は 1 度だけ・いつでも）。倒したときの点は種類ごとの表 kill（下）から、試作の側で引く（レイノス2 解析 54）。gi＝組の番号（l2.keys の並び。検証 34 章）
    return sp
# 置き場の組をたどり始める所 k0 は任務の欄 k0（place.json。表の頭の ＋4。検証 69・71 章。〔試作 255〕前は L2K0 として手で写していた）
# 限界の表 $060202E0 の始めの値 [左, 右, 上, 下]（原作の座標の px。任務の始めに区域のデータ $002A0028〜を $06030168 が写す。検証 59.1。実：l2_begin_m1〜m7 の 2 拍目）。
#  〔訂正 試作 249〕前は任務 1 の右 5120・任務 2 の右 3072 を「門」（gates）、任務 2 の上 1408 を gy として別々に持っていた。限界が変わるのは限界を寄せる物を置いた時だけ（検証 59.2）で、置くのは src/l2scene.js
L2LIM0 = [[0, 5120, 2560, 3072], [0, 3072, 1408, 3072], [0, 512, 0, 512], [0, 15616, 0, 512], [3584, 10240, 1024, 1536], [512, 5632, 1024, 1536], [0, 522752, 0, 1536]]
# 任務 5：終点の敵（解析 15）。右の端で敵がいなくなると、会話のあと種類 11（$060A1CA8、耐久力 10000）が出て、倒すと終わる。出る場所は別の区間（横 2240〜2560）だが、試作では右の端に出す【仮】
# 遠くの景色（romtools/leynos2_far.py。絵は tools/add_leynos2_maps.py が far_l2_m<N> として入れる）：far＝地形の奥、front＝物より手前（任務 3 の柱）。
#  中身は上の VFAR と同じ形。eye は、軸が自機を画面に置く点であることの印（検証 548.2）。足す px は地図の左上の原作の座標 × 割合
L2FARS = json.load(open(os.path.join(root, 'assets/original/romdata/leynos2/far.json')))
def L2FAR(i, c):
    q = L2FARS[str(i + 1)]; row = {'main': {'pic': 'l2_' + q['pic'], 'bands': [[0, q['rate'][0], q['rate'][0] * (c['X0'] + 1024), q['rate'][1], q['rate'][1] * (c['Y0'] + 1024)]], 'eye': 1}}
    return {'front': row} if q['front'] else {'far': row, 'sky': 'space' if i >= 4 else 'dusk'}   # sky は絵が無い時（仮の絵）の空
# 地図の点滅する灯り（romtools/leynos2_lamps.py）：{ 地図の絵の名前（区域は後ろに z<k>）: [{ cyc, at }] }。切り出しは地図の絵（tools/add_leynos2_maps.py）と同じ式
L2LAMP, L2PICLAMP = (json.load(open(os.path.join(l2d, n + '.json'))) for n in ('lamps', 'piclamps'))   # 地図の灯りと、物の絵の灯り（tools/add_leynos2_art.py）
def l2lamps(i, c):
    out = dict(L2PICLAMP.get(str(i + 1), {}))
    for z in range(9):
        name = 'map_m%d%s' % (i + 1, '_z%d' % z if z else '')
        if name not in L2LAMP: continue
        im = np.array(Image.open(os.path.join(root, 'assets/original/bg/leynos2/%s_lamp.png' % name))); H, W = im.shape; ox, oy = tiles.leynos2_at(c['X0'], c['Y0'], L2BASE[str(i + 1)][z]['pic'], W, H)
        im = im[(np.arange(c['H']) + oy) % H][:, (np.arange(c['W']) + ox) % W]
        q = [{'cyc': [['#%02x%02x%02x' % tuple(rgb), f] for rgb, f in cyc], 'at': tiles.spots(im == n + 1)} for n, cyc in enumerate(L2LAMP[name])]; out['vs%d%s' % (21 + i, 'z%d' % z if z else '')] = [r for r in q if r['at']]
    return {'lamps': out} if out else {}
for i, title in enumerate(L2):
    c = L2M[i]; sp = l2spawns(i, c); Y, SUB = l2types(i)
    out[21 + i] = {'name': 'レイノス2 任務 %d' % (i + 1), 'title': title, 'W': c['W'], 'H': c['H'], 'start': [c['st'][0] - c['X0'], c['st'][1] - c['Y0']], 'zeroG': i >= 4, **L2FAR(i, c), **l2lamps(i, c), 'rects': l2rects(i, c), 'l2': {'o': [c['X0'] + 1024, c['Y0'] + 1024], 'kax': L2KAX[i], 'k0': L2P[str(i + 1)]['k0'] - c['Y0' if L2KAX[i] else 'X0'], 'keys': [g['key'] // 16 - 1024 - c['Y0' if L2KAX[i] else 'X0'] for g in L2P[str(i + 1)]['groups']], 'sp': sp, 'zones': [{'kax': z['kax'], 'k0': z['k0'] - c['Y0' if z['kax'] else 'X0'], 'rects': l2rects(i, c, k + 1), 'keys': [g['key'] // 16 - 1024 - c['Y0' if z['kax'] else 'X0'] for g in z['groups']], 'sp': l2spawns(i, c, z)} for k, z in enumerate(L2Z.get(str(i + 1), []))], 'lim': [v - c['X0' if k < 2 else 'Y0'] for k, v in enumerate(L2LIM0[i])],
        'kill': {h: v['kill'] for h, v in Y.items() if v.get('kill')},
        'hp': {h: v['hp'] for h, v in Y.items() if v.get('hp') is not None},   # 耐久力（物体 ＋1C。types.json。置き場に無く後から作る物が使う：艇が下げる R1。検証 216）   # 倒したときの [型, 点, 倒した量] の行（romtools/leynos2_types.py。型 null はほかの型すべて）
        'ar': dict({h: v['v22'] for h, v in Y.items() if v.get('v22') is not None}, **{h: [r[2] for r in q] for h, q in SUB.items()})}}   # 装甲の番号（物体 ＋1E。types.json の v22、副種類のある物は添え値で選ぶ列。検証 162 章。〔試作 297〕）
    print('レイノス2 任務 %d：当たり %d、敵 %d' % (i + 1, len(out[21 + i]['rects']), len(sp)), {k: sum(1 for q in sp if q[2] == k) for k in 'gftrba'})
out = dict(sorted(out.items()))
# 場面ごとの会話の表（romtools/valken_dlg_lists.py。解析 47）
dlp = os.path.join(root, 'assets', 'original', 'romdata', 'valken', 'dlg_lists.json')
if os.path.exists(dlp):
    for L in json.load(open(dlp)):
        if L['scene'] in out: out[L['scene']].setdefault('dlg', []).append([L['var'], L['pairs']])
for n, f in VFAR.items(): out[n]['far'] = f
for n, q in RUN.items(): out[n]['run'] = q
for n, f in VFRONT.items(): out[n]['front'] = f
json.dump(art, open(ap, 'w'))
txt = ('// ヴァルケンの残りの場面（地形だけ）のデータ。tools/make_valken_scenes.py が作る。手で直さない。\n'
       '// rects：当たり [x0, y0, x1, y1, すり抜け, 左の上面, 右の上面]（地図の px、左上原点。坂だけ 7 個）。start：記録したときの自機の位置（地図の px）\n'
       'const VSCENES = ' + json.dumps(out, separators=(',', ':'), ensure_ascii=False) + ';\n'
       '// レイノス2 の装甲の表（damage_tables.json。検証 162 章。〔試作 297〕）：en＝敵の表 $06039470（装甲の番号ごと、弾の種類 0・1・2 の [係数, 引く値]）、me＝自機の表 $0602527C\n'
       'const L2ARMOR = ' + json.dumps({'en': L2DT['enemy_armor'], 'me': L2DT['player_armor']}, separators=(',', ':')) + ';\n'
       'if (typeof module !== \'undefined\') module.exports = { VSCENES, L2ARMOR };\n')
open(os.path.join(root, 'assets', 'original', 'vscenes.js'), 'w', encoding='utf-8').write(txt)
