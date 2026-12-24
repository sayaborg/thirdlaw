#!/usr/bin/env python3
"""レイノス2 の敵の絵（assets/original/sprites/leynos2/。romtools/leynos2_sprites.py が作る）を、assets/original/art.json に vx_l2_<任務>_<種類の名前> で入れる（名前は tools/l2kinds.py）。
原作の絵。assets/original の外へは出さない。試作の敵は、種類の名前でこの絵を引く。

結びつけ方【推定。処理を読んで確かめたものではない】：
 絵は「色の組」ごとに 1 枚。色の組ごとに、近くにいた物体の「動いている最中の処理の番地」の票がある（index.json の votes）。
 種類の始めの番地から 0x400 より近い先にある番地の票を数え、その票がいちばん多い色の組を、その種類の絵とする。
 票が 5 より少ないもの、その色の組の票の 2 割に満たないものは使わない（絵なし＝四角のまま）。
 1 つの色の組は 1 つの種類だけに使う。
 自機と計器の色の組（00〜3F、40、45、83、88。どの任務にも出る）は外す。"""
import json, base64, io, os, re
from PIL import Image
from l2kinds import KINDS, NAME
from art_place import centered
import tiles, numpy as np
d = 'assets/original/sprites/leynos2/'; ix = json.load(open(d + 'index.json')); art = json.load(open('assets/original/art.json'))
for k in [k for k in art if k.startswith('vx_l2_')]: del art[k]
SKIP = {k for k in KINDS if k[:3] == 'gen'} | {'gate'}   # 目に見えない出す物と、部品（下の obj）を重ねて描く任務 2 の門
COMMON = {0x40, 0x45, 0x83, 0x88}
# 別の名前の票で引きたい種類があれば、ここに書く（今は無い）
ALIAS = {}
# 票では決まらなかったので、実機で 1 回戦ずつ撃って進めた状態（l2_duelN_m3_r1〜5.st）から、その回の相手の色の組だけを描いた絵を使う（任務 3 の試合の相手）
MANUAL = {(3, '60A013C'): 'm3_duel_r1', (3, '60A457C'): 'm3_duel_r2', (3, '60A1CA8'): 'm3_duel_r3', (3, '60A5BBC'): 'm3_duel_r4', (3, '60A7810'): 'm3_duel_r5',
          # 最後の敵：romtools/leynos2_boss_art.py が、物体の表に直接出して撮った絵（解析 18 の 15 章）。任務 2・5 は romtools/leynos2_boss_pic.py が、本来の場所の状態から撮った絵（試作 433）
          (1, '60A4924'): 'm1_boss_60A4924', (2, '60A5D58'): 'm2_boss_60A5D58', (5, '60A1CA8'): 'm5_boss_60A1CA8',
          (1, '60A05D4'): 'm1_shift_60A05D4', (4, '60A05D4'): 'm1_shift_60A05D4', (1, '60A05D0'): 'm4_shift_60A05D0_level', (4, '60A05D0'): 'm4_shift_60A05D0_level',   # 飛ぶ艇 r3・r4：傾いていない絵（傾きは画面が体の傾き tilt でかける。〔訂正 試作 498〕前の任務 4 の 2 枚は傾いて飛んでいる時の絵で、2 重に傾いた。romtools/leynos2_boat_art.py）
          (1, '60A4190'): 'm1_boss_60A4190', (6, '60A66C4'): 'm6_shift_60A66C4', (6, '60A37A4'): 'm6_shift_60A37A4', (6, '60A8764'): 'm6_boss_60A8764', (6, '60A8448'): 'm6_boss_arm_a', (6, '60A85C4'): 'm6_boss_arm_b', (6, '60A869A'): 'm6_boss_arm_c', (2, '60A1D50'): 'm2_boss_60A1D50', (2, '60A862C'): 'm2_boss_60A862C', (4, '60A4A84'): 'm4_boss_60A4A84',
          # 味方の艦の砲台（試作 413）：回していない 1 枚（romtools/leynos2_gun_art.py）
          (5, '60A822C'): 'm5_boss_60A822C', (6, '60AEBF8'): 'm5_boss_60A822C',
          # 味方（試作 389）：任務 2 の人型の絵は 2 機が重なって写っているので、同じ機体の任務 1 の絵。任務 6 の足で歩く形 r32 は、飛ぶ形 r25 と同じ色の組（票 31）で同じ機体
          (2, '60A9F00'): 'm1_p48_060A746C', (6, '60AC5B0'): 'm6_p48_060A9684'}
# 右向きに撮れた絵（目で見て決めた。試作 389）：art.json の絵は左向きにそろえるので、横を返して入れる
RIGHT = {'m2_boss_60A5D58', 'm5_boss_60A1CA8', 'm1_p49_060AA8F8', 'm2_p49_060AD414', 'm6_p48_060A9684', 'm6_p49_060AE860', 'm5_boss_60A822C', 'obj/msl', 'obj/msl1', 'obj/msl2',
         'm2_boss_60A1D50', 'm2_boss_60A862C', 'm5_p46_060A0234', 'm4_shift_60A05D0_level', 'm6_p4B_060A1D58'}   # この行は検証 395.2（任務 2 の r1・r6、5 の r14、4 の r3・r4、6 の r16）
# 絵のまん中から見て、物の位置はどこか：種類ごとの「絵のまん中 − 物の位置」［横（左を向いた絵で右が＋）, 縦（下が＋）］px。romtools/leynos2_origin.py が状態から測った中央値（実。試作 498）。ここに無い種類は、まん中が位置か、足もとが位置（人型）
SHIFT = {'r3': (10, 7), 'r4': (10, 6), 'r15': (-7, -1), 'r18': (-4, -2), 'r31': (-3, 2), 'r22': (4, 31), 'r22b': (-1, -24)}
def placed(url, kind):
    if kind not in SHIFT: return url
    im = Image.open(io.BytesIO(base64.b64decode(url.split(',')[1]))).convert('RGBA'); dx, dy = SHIFT[kind]; b = io.BytesIO()
    centered(im, im.width // 2 - dx, im.height // 2 - dy).save(b, 'PNG'); return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
def png(name):
    if name not in RIGHT: return 'data:image/png;base64,' + base64.b64encode(open(d + name + '.png', 'rb').read()).decode()
    b = io.BytesIO(); Image.open(d + name + '.png').transpose(Image.FLIP_LEFT_RIGHT).save(b, 'PNG'); return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
# 色だけが替わる灯り（<絵>_lamp.png と lamps.json。romtools/leynos2_lamps.py の masks）：絵と同じ返し・置き直しをして、任務 → art.json の名前 → [{ cyc 色の 1 周り, at 絵の中の四角 }…] を romtools の出力の隣 romdata/leynos2/piclamps.json に書く。場面の表の欄 lamps に入る（tools/make_valken_scenes.py）
LAMP = {p + k: v for p in ('', 'obj/') for k, v in json.load(open(d + p + 'lamps.json')).items()}; lamps = {}
def lampOf(key, name, kind=None):
    if name not in LAMP: return
    q = LAMP[name]; v = np.array(Image.open(d + name + '_lamp.png')); im = Image.fromarray(np.dstack([v, v * 0, v * 0, v]).astype(np.uint8), 'RGBA')
    if name in RIGHT: im = im.transpose(Image.FLIP_LEFT_RIGHT)
    if kind in SHIFT: dx, dy = SHIFT[kind]; im = centered(im, im.width // 2 - dx, im.height // 2 - dy)
    v = np.array(im)[..., 0]; lamps.setdefault(q['m'], {})[key] = [{'cyc': [['#%02x%02x%02x' % tuple(c), f] for c, f in cyc], 'at': tiles.spots(v == i + 1)} for i, cyc in enumerate(q['cyc'])]
n = 0
for m in range(1, 8):
    used = {}
    for init, kind in sorted((a, k) for (mm, a), k in NAME.items() if mm == m and k not in SKIP):
        a0 = int(init, 16); best = None
        if (m, init) in MANUAL:
            nm = [k for k in ix if k == MANUAL[(m, init)]] or [k for k in ix if k.startswith(MANUAL[(m, init)])]   # 同じ名前を先に（_wrongcolor などを拾わない）
            if nm: art['vx_l2_%d_%s' % (m, kind)] = png(nm[0]); lampOf('vx_l2_%d_%s' % (m, kind), nm[0], kind); n += 1; print('任務 %d 種類 %s ← %s %s（手で決めた）' % (m, init, nm[0], ix[nm[0]]['size'])); continue
        for name, v in ix.items():
            if '_duel_' in name or '_boss_' in name or '_shift_' in name: continue
            mm, pal, h = name.split('_'); p = int(pal[1:], 16)
            if mm != 'm%d' % m or p < 0x40 or p in COMMON or v['size'][0] > 420: continue
            if v['votes'] and max(v['votes'], key=v['votes'].get) == '00000001': continue      # 自機の絵
            al = ALIAS.get((m, init)); inr = v['votes'].get(al, 0) if al else sum(c for hh, c in v['votes'].items() if 0 <= int(hh, 16) - a0 < 0x400); tot = sum(v['votes'].values())
            big = v['size'][0] * v['size'][1] >= 20000      # 大きい絵（本体）は部品が多く、位置の票が入りにくいので、1 票でも使う
            if ((inr >= 5 and inr >= 0.2 * tot) or (big and inr >= 1)) and (best is None or inr > best[0]): best = (inr, name)
        # 1 つの色の組は 1 つの種類だけに使う（番地が 0x10 より近い、同じ処理のちがう入り口は別）。票の少ないほうは絵なし
        if best and best[1] in used and abs(used[best[1]][1] - a0) >= 0x10:
            if used[best[1]][0] >= best[0]: best = None
            else: del art['vx_l2_%d_%s' % (m, NAME[m, used[best[1]][2]])]; print('  （%s は票が少ないので外した）' % used[best[1]][2])
        if best: used[best[1]] = (best[0], a0, init)
        if best: art['vx_l2_%d_%s' % (m, kind)] = png(best[1]); n += 1; print('任務 %d 種類 %s ← %s %s 票 %d' % (m, init, best[1], ix[best[1]]['size'], best[0]))
        else: print('任務 %d 種類 %s：絵なし' % (m, init))
# その任務で撮った絵が無い種類は、同じ種類のほかの任務の絵を使う（任務 4 の飛ぶ敵 r6 は任務 2 の絵。検証 333.5）
for k, q in KINDS.items():
    have = [m for m in q if 'vx_l2_%d_%s' % (m, k) in art]
    for m in q:
        if have and m not in have: art['vx_l2_%d_%s' % (m, k)] = art['vx_l2_%d_%s' % (have[0], k)]; n += 1; print('任務 %d 種類 %s ← 任務 %d の絵' % (m, k, have[0]))
for k, q in KINDS.items():
    for m in q:
        nm = 'vx_l2_%d_%s' % (m, k)
        if nm in art: art[nm] = placed(art[nm], k)
# 小さい物と補給部隊の車（romtools/leynos2_tex_cut.py。どの任務でも同じ絵。撮ったままは右向きで、向きを返さずに描く車と、部品を重ねて描く任務 1 の最後の敵はそのまま。向きで返す物は RIGHT で左向きにそろえる）
# 小さい物・部品の姿の名前は、置き場 obj/ のファイル名でもある。重なると、後から切り出した絵が前の絵を消す（4 人目の浮く砲が、浮く姿 d4＋hov に替わっていた。試作 646）
PART = r'(body|low|arm2?|[fn][abl]|up|dn|hov|go|br|f[\du])'
for k in json.load(open(d + 'obj/split.json')):
    for q in json.load(open(d + 'obj/pos.json')): assert not re.fullmatch(k + PART, q), '名前が重なる：' + q
for k in json.load(open(d + 'obj/pos.json')): art['vx_l2_' + k] = png('obj/' + k); n += 1
# 狙う向きに銃と腕が回り、脚が動く機体（romtools/leynos2_split_art.py）：部品と姿の絵 <名前><部品>。1 枚の絵 vx_l2_<任務>_<種類>（倒れた機体が使う）は、銃を前へ向けて立った姿に重ねる
AS = {'r2': [(4, 'r2')], 'd1': [(3, 'r14')], 'd2': [(3, 'r2')], 'r14': [(5, 'r14'), (6, 'r14')], 'r14w': [(5, 'r14w'), (6, 'r14w')]}   # 名前と、使う任務・種類。ここに無い名前は、同じ名前の種類が出る任務の全部
for k, at in json.load(open(d + 'obj/split.json')).items():
    C = 100; im = Image.new('RGBA', (2 * C, 2 * C)); P = [f[len(k):-4] for f in sorted(os.listdir(d + 'obj')) if re.fullmatch(k + PART + r'\.png', f)]; free = 'fa' not in P
    for p in P: art['vx_l2_' + k + p] = png('obj/' + k + p); n += 1
    for p in (['arm', 'body'] if k == 'r5' else ['arm2', 'fa', 'body', 'na', 'arm']):   # 奥から。戦車の砲身は車体の奥
        if p in P: q = Image.open(d + 'obj/' + k + p + '.png').convert('RGBA'); x, y = at[p == 'arm2'] if p[:3] == 'arm' else (0, 0); im.alpha_composite(q, (C + x - q.width // 2, C + y - q.height // 2))
    im = im.transpose(Image.FLIP_LEFT_RIGHT); bb = im.getbbox(); hw = max(C - bb[0], bb[2] - C); hh = max(C - bb[1], bb[3] - C)   # 横のまん中が置く所。足で立たない物は縦も
    b = io.BytesIO(); im.crop((C - hw, C - hh if free else bb[1], C + hw, C + hh if free else bb[3])).save(b, 'PNG'); u = 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
    for m, kind in AS.get(k) or [(m, k) for m in KINDS[k]]: art['vx_l2_%d_%s' % (m, kind)] = u; n += 1
for k in json.load(open(d + 'obj/qz.json')): art['vx_l2_' + k] = png('obj/' + k); lampOf('vx_l2_' + k, 'obj/' + k); n += 1   # 任務 7 の QZ の体と砲（romtools/leynos2_qz_art.py）
json.dump(lamps, open('assets/original/romdata/leynos2/piclamps.json', 'w'), separators=(',', ':')); json.dump(art, open('assets/original/art.json', 'w')); print('入れた絵', n)
