#!/usr/bin/env python3
"""ヴァルケンの弾の絵（敵と、自機の武器）を、実機の状態の VRAM と色の表から描く。
弾は、物の表の欄 ＋06 の語（駒の番号 9 bit・色の組 3 bit・左右上下の返し）が指す 16×16 px の絵 1 枚で、語を替えて動かす（実：語と画面の駒を並べて確かめた。＋04 が 0 と $8005 の物）。
表 SHOTS：名前 → (状態ファイル, 語の並び, 1 コマの f 数)。語は、ひな形・コマの表・実の記録から。
絵は 1 f ＝ 16 px のコマを横に並べた 1 枚（描く側は f ごとに次のコマを出す）。名前の決まりは src/page.html の shotPic：弾の欄 art（ふつうの弾は、銃の表 VARM の欄 art ＝ 組の ＋2E の語。無ければ、どの場面にもある弾 語 $216C＝shotEn）か、飛び方の名前。面では決めない（試作 627）。
使い方：python3 -W ignore romtools/valken_shots.py → assets/original/sprites/shots/*.png。そのあと python3 tools/add_vscene_art.py"""
import os, struct
from collections import Counter
import numpy as np
from PIL import Image, ImageOps
from emu import Emu, ROM
from snesgfx import parse2, tile4, rgb555, obj_list, render2
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'original')
X = lambda v: (v, v ^ 0x4000)   # 毎 f 左右を返す（ふつうの弾の処理 $82:A550・A535・A54B）
Y = lambda v: (v, v ^ 0x8000)   # 毎 f 上下を返す（$82:CBA3・A594）
DARK = {}
SHOTS = {
    'v1scrap': ('st_boss_real', (0x39EE, 0x39E8, 0x39EA, 0x39EC, 0x39C8, 0x39CA, 0x79CC, 0x79EC), 1),   # ステージ1 の終わりに、床の穴から吸い出されるがれき（表 $83:91F1。試作 616）
    'v0scrap': ('st_s0_open', (0x39EE, 0x39E8, 0x39EA, 0x39EC, 0x79EE, 0x79E8, 0x79CC, 0x79CA), 1),   # ステージ1 の始まりの、突き破った壁の切れはし（$83:91E1）
    # 画面を下から上へ流れる火の粉（$82:C932。語の表 $83:B199・C089・C093。試作 520）：場面 4 と場面 5
    'v04ember': ('st_s4_at_1304_920', (0x3D8E, 0x3DCE, 0x3DEE, 0x3DCE), 1), 'v05emberA': ('st_s5_play', (0x2DC0, 0x2DC2, 0x2DA6, 0x2D86), 1), 'v05emberB': ('st_s5_play', (0x2DE8, 0x2DC8, 0x2DEA, 0x2DCA), 1),
    # 弾の尾（$83:9D02・9D14 の表 9D32・9D42。語 1 つ 2 f）と、隔壁の火花（$83:AA46 の表 AA58。語 1 つ 4 f）。検証 504.2・505.3、試作 553
    'v1tail': ('st_s2_gate', range(0x2DC0, 0x2DCE, 2), 1), 'v1aimtail': ('st_s2_gate', range(0x2BC0, 0x2BCE, 2), 1), 'v3spark': ('st_s3_k46', (0xA522, 0xA522, 0xA524, 0xA524, 0xA52E, 0xA52E, 0xA52E), 1),
    's2lamp': ('st_s2_k28', (0x6D2C, 0x6D2E), 1),   # 種類 28 が放したミサイルの噴射の光（$83:9C93。検証 504.2）
    's2podlamp': ('st_s2_bossarea', (0x2D2C, 0x2D2E), 1),   # ボスの場のミサイルの噴射の光（$83:9C9C）
    'v11spray': ('st_sc11_guns_shot', (0x2D80, 0x2D80, 0x2D80, 0x2DA0, 0x2DA0, 0x2DA2, 0x2DA2, 0x2DA4, 0x2DA4), 1), 'v14dust': ('st_sc14_play', (0x2BA4, 0x2B84, 0x2BA4), 1),   # 場面 11 の雪しぶき（$83:BA3C の表 BA4E）、場面 14 の突進の砂ぼこり（$83:C828 の表 C844）。検証 505.3
    'v17tail': ('st_sc17_play', (0x3D0C, 0x3D0C, 0x3D0C, 0x3D2C, 0x3D2C, 0x3D2C, 0x3D0E, 0x3D0E, 0x3D2E, 0x3D2E), 1),   # 芯の弾の残像（$83:CD74 の表 CD86。語 1 つ 2 f）
    # 奥行きのある粒（$82:F433。ひな形 $83:ED40・ED64・ED52。試作 547）：ステージ3 の外と場面 5 の星、場面 11 の雪
    'v0star': ('st_s0_open', (0x21CE,), 1), 'v2star': ('st_sc02_15', (0x218A,), 1), 'v5star': ('st_s5_play', (0x09CC,), 1), 'v11snow': ('st_sc11_play', (0x3D0E,), 1),
    # 場面 10 の長い敵が岩の中にいる間の土くず（$83:B710・B722・B734。検証 509.6、試作 558）
    'v2rubble': ('st_s2_gate', (0x2B08, 0x2B0A), 1),   # 岩のかけら（$84:9A81 の表。試作 566）
    'v10dirtA': ('st_sc10_mid', (0x2DCC,), 1), 'v10dirtB': ('st_sc10_mid', (0x2DCE,), 1),
    # 飾り（試作 494）：ステージ1 の集まる火花（$84:983E）、場面 4 の橋げたの板（$83:AACD。右の端・骨の向き 2 通り）、場面 16 の伸びる柱（$82:FA23。段・下の端）、場面 13 の煙（$83:C576。1 コマ 2 f）
    'vdust': ('st_s2_gate', (0x24A8, 0x64A8, 0x24AA, 0x64AA, 0x24AC, 0x64AC), 2),   # その場に残る小さい煙（ひな形 $83:8B2F の表 $8B49）
    'vlaunch': ('st_s2_gate', (0x24A8, 0x64A8, 0x24AA, 0x64AA) * 2 + (0x24AC, 0x64AC), 2),   # 打ち出しの煙 $82:B7B7（作る所 $84:8501、コマの表 $83:8B41）
    'v1mote': ('st_v2', (0x24AE,), 16), 'v2glow': ('st_s2_gate', (0x2DC0, 0x2DC2, 0x2DC4, 0x2DC6, 0x2DC8, 0x2DCA, 0x2DCC, 0x2DCC, 0x2DCC), 1), 'v4girder': ('st_s4_at_1112_1656', (0x2D8C, 0x2D6A, 0x6D6A), 1), 'v16col': ('st_sc16_play', (0x394E, 0x396E), 1), 'v13smoke': ('st_sc13_play', (0x3540, 0x3540, 0x3540, 0x3542, 0x3542, 0x3560, 0x3560, 0x3562), 2),
    'v1': ('st_s2_gate', (0x3DC0,), 1), 'v1aim': ('st_s2_gate', (0x3BC0,), 1),   # v1aim：狙って撃つ弾（$84:A9F2 が色の組を 1 つ下げる。検証 504.2）
    'v3': ('st_s3_k46', X(0x2B2C), 1), 'v5': ('st_s5_play', X(0x2968), 1), 'v7boss': ('st_sc07_boss', X(0x2900), 1), 'v8': ('st_sc08_play', X(0x2D24), 1),
    'v12': ('st_sc12_play', X(0x298C), 1), 'v12s': ('st_sc12_play', X(0x2B26), 1), 'v14': ('st_sc14_play', X(0x3B68), 1), 'v14bit': ('st_sc14_play', X(0x3BCC), 1), 'v14dron': ('st_sc14_play', (0x2B08, 0x2B0A, 0x2B2A, 0xAB0A, 0xAB08, 0xEB0A, 0xEB2A, 0x6B0A), 1), 'v16': ('st_sc16_play', X(0x2B26), 1), 'v16man': ('st_sc16_play', (0x3B26,), 1),
    'v17': ('st_sc17_play', (0x3D6C, 0x3D6E), 2), 'v17fly': ('st_sc17_play', (0x3988,), 1),
    'v8side': ('st_sc08_play', (0x25AE, 0xE5AE), 1), 'v8slant': ('st_sc08_play', (0x25CC, 0xE5CC), 1), 'v8down': ('st_sc08_play', (0x25CE, 0xE5CE), 1),
    'mis7': ('st_sc07_11', (0x2D04,), 1), 'fall': ('st_sc07_11', (0x2D2C,), 1), 'falldn': ('st_sc07_11', (0x2D2E,), 1),
    'v7bat': ('st_sc07_11', (0x314E, 0x316E), 4), 'drop6': ('st_s6_late', X(0x2B46), 1), 'lob30up': ('st_sc07_boss', (0x396E,), 1), 'lob30': ('st_sc07_boss', (0x39A2, 0x39A0, 0x39A0, 0x394E), 4), 'drop11': ('st_sc11_guns_shot', (0x2B6A,), 1), 'v11shell': ('st_sc11_play', (0x354A, 0xF54A), 1),
    'v9muz': ('st_sc09_late', (0x250C, 0x252C, 0x252E), 4),   # 場面 9 の浮いて来る機体の銃口の光（コマの表 $83:B39C。1 コマ 2 f で 2 つずつ）
    'v9bolt': ('st_sc09_late', Y(0x250E), 1), 'bounce': ('st_sc09_late', (0x292A, 0x6908, 0x690A, 0xE908, 0xA92A, 0xA908, 0x290A, 0x2908), 2), 'beam32': ('st_sc07_11', Y(0x216A), 1), 'beam32mid': ('st_sc07_11', (0x2168, 0xE168), 1),
}

def one(P, v, n=2):
    """語 v の絵 1 枚（8×8 px の駒が 横 n × 縦 n）。"""
    im = Image.new('RGBA', (8 * n, 8 * n)); W = 8 * n - 1
    for t in range(n * n):
        T = tile4(P['vram'], 0x8000 + ((v & 0x1FF) + t % n + 16 * (t // n)) * 32)
        for y in range(8):
            for x in range(8):
                if not T[y, x]: continue
                a, b = t % n * 8 + x, t // n * 8 + y
                im.putpixel((W - a if v & 0x4000 else a, W - b if v & 0x8000 else b), (*rgb555(P['cg'][128 + 16 * (v >> 9 & 7) + T[y, x]]), 255))
    return im
RIGHT = {'v14dust', 'v3inf0', 'v3inf2', 'v12inf', 'v10hop', 'v7man'}   # 語の絵が右向きで、向きを返す物。左向きにそろえる（画面は物の向き face だけで返す。試作 434）
def strip(name, fr):
    """コマを横に並べて 1 枚に。"""
    im = Image.new('RGBA', (sum(f.width for f in fr), fr[0].height)); x = 0
    for f in fr: im.paste(f, (x, 0)); x += f.width
    im.save(os.path.join(ROOT, 'sprites', 'shots', name + '.png'))

# ── 自機の武器（試作 425）。絵は、武器を選んだ時にレベルごとに VRAM へ読みこまれるので、武器を選んで撃った状態から描く ──
#  VULCAN（$82:9660）：1 f ごとに色の組を替える（語 ^ $0200）。レベルごとに別の絵
#  MISSILE（$82:976A）：語の表 $83:859D（16 向き。上から右回り）。煙は $84:9AAD：1 f おきに出し、弾と反対の向きへ 3 px／f、コマの表 $83:8B49
#  NAPALM（$82:9946）：弾そのものの絵は無い。炎だけ（$84:8BAA：1 f おき、縦横 ±16 px のくじ、その場に残る。コマの表 $83:8A5A、32×32 px、1 コマ 4 f）
VUL = {1: 0x2040, 2: 0x2042, 3: 0x2060}
SMOKE = (0x24A8, 0x64A8, 0x24AA, 0x64AA, 0x24AC, 0x64AC); FIRE = (0x24C0, 0x24C4, 0x24C8, 0x24CC)
CLOUD = (0x34C0, 0x34C4, 0x34C0, 0x34C4, 0x34C0, 0x34C8, 0x34C4, 0x34C0, 0x34C4, 0x34C0, 0x34C8, 0x34C4, 0x34C8, 0x34CC, 0x34C8, 0x34CC)   # ミサイル L3 の雲の 8 つの炎（$82:9A6E、コマの表 $83:8A38、1 コマ 2 f）
#  爆発 1 つ（$82:9D80。32×32 px、1 コマ 4 f × 9。検証 391.1）
BOOM = (0x34C0, 0x34C4, 0x34C0, 0x34C8, 0x34C4, 0x34C8, 0x34CC, 0x34C8, 0x34CC)
#  艦の突入（場面 0 の始まり）の間、艦の先から後ろへ流れる爆発（$84:D886 → $82:9D7C。コマの表 $83:8A70、1 コマ 4 f × 16）
V4BURN = ('st_s4_at_1304_920', 0x644C)   # 場面 4 の大型機の噴射の炎（$82:C79B。32×32 px）
CRASH = (0x34C0, 0x34C4, 0x34C8, 0x34C4, *(0x34C0, 0x34C4, 0x34C8, 0x34CC) * 3)
def arm(e, k, lv):
    """ステージ5 の始めで武器 k（0 VULCAN〜4 NAPALM）をレベル lv で持つ。返す値：1 f 進める step。"""
    put = lambda a, v: [e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255) for i in (0, 1)]
    cur = lambda: e.ram()[0x7E0000][0x1F0]
    def step(keys=()): put(0x14D4, 256); e.step(keys)   # 耐久を保つ
    e.load(open(os.path.join(ROOT, 'romdata', 'states', 'st_s5_play.bin'), 'rb').read()); put(0x66 + 2 * k, lv)
    for n in range(8):
        if cur() == k: break
        step(['X']); [step() for _ in range(29)]
    assert cur() == k; [step() for _ in range(60)]
    return step
def beam(step, e, lv, n0=24, n1=8):
    """LASER（$82:96D7）の太さと色を画面から。コマは横 17・縦 33 px：左の 16 列は銃口より後ろの丸い端、最後の 1 列は線の切り口（描く側が線の長さへ伸ばす）。始めの n0 f と、そのあと繰り返す n1 f。閉じる間（検証 544.2）は、当たりの太さの半分 1 px から順に並べる。"""
    def look(keys):
        step(keys); im = np.array(e.em.get_screen())[:, :, :3].astype(int); seen = {}
        for x in range(170, 250, 2):   # 80 px ぶんの縦の列で、いちばん多い太さと色を取る（ほかの物の絵が重なる列がある）
            c = im[110, x]; r = 0
            while r < 17 and (im[110 - r - 1, x] == c).all() and (im[110 + r + 1, x] == c).all(): r += 1
            if c.max() > 200 and r < 17: seen[(r, *c)] = seen.get((r, *c), 0) + 1
        if not seen: return None
        r, *c = max(seen, key=seen.get); hit = (im == c).all(2); tip = 160
        while hit[110, tip - 1]: tip -= 1
        return (r, tuple(map(int, c)), tuple(max((abs(y - 110) for y in range(110 - r, 111 + r) if hit[y, tip - 16 + x]), default=-1) for x in range(16)))
    fr = []
    while len(fr) < 40:
        q = look(['Y']); assert q or not fr
        if q: fr.append(q)
    out = {}
    def shut():   # 画面の線の太さの半分は、当たりの太さの半分（$1ABA）より 1 px 小さい（1 の f は見えない）。1 px ずつ細くなって 1 で終わる並びを取る
        run = []
        for _ in range(24):
            q = look([]); run = [] if not q else [*run, q] if run and q[0] == run[-1][0] - 1 else [q]
            if q and q[0] == 1: out.update({p[0] + 1: p for p in run})
    shut(); step = arm(e, 1, lv); [step(k) for k in (['Y'],) * 3]; shut()   # 続けて撃つと面の出来事が始まるので、始めから。すぐ離すと、保つ太さより太い所からも閉じる
    #  端の形は太さだけで決まる：同じ太さの f のうち、いちばん多い形（ほかの物の絵が重なった f を除く。銃と腕に隠れた所は、上下に見えている間を埋める）
    cap = {r: Counter(q[2] for q in [*fr, *out.values()] if q[0] == r).most_common(1)[0][0] for r in {q[0] for q in [*fr, *out.values()]}}
    def pic(r, c, _):
        g = Image.new('RGBA', (17, 33)); [g.putpixel((x, y), (*c, 255)) for x, d in enumerate((*cap[r], r)) for y in range(16 - d, 17 + d)]; return g
    assert sorted(out) == list(range(2, len(out) + 2)), sorted(out)
    strip('vla%d_out' % lv, [Image.new('RGBA', (17, 33)), *(pic(*out[r]) for r in sorted(out))])
    strip('vla%d_in' % lv, [pic(*q) for q in fr[:n0]]); strip('vla%d_loop' % lv, [pic(*q) for q in fr[-n1:]]); return [2 * q[0] + 1 for q in fr[:n0]], ['%02x%02x%02x' % q[1] for q in fr[-n1:]], cap[fr[-1][0]]
def punch(e, lv, cg, n=22):
    """PUNCH（$82:9886・$82:98C6）の、上半身と伸びる腕（物の絵 $000・$008・$00C・$00E）と、こぶしの光の玉。1 f に 1 コマ、横 104・縦 34 px。胴の絵 torso の左上が (0, 1)。
    光の玉は窓で描く丸で、中心は $1AB0・$1AB2（弾の位置）、半径は $1ABA − 1。弾が消えたあとも、腕を引き終わるまで残る（実）。色は画面から（ふだんの色 cg は、赤くないステージ3 の状態から）。"""
    step = arm(e, 3, lv); step(['Y']); S = []
    for f in range(n + 1): step(['Y'] if f < 1 else []); m = e.ram()[0x7E0000]; S.append((parse2(e.save()), [struct.unpack_from('<h', m, a)[0] for a in (0x1AB0, 0x1AB2, 0x1ABA)], np.array(e.em.get_screen())[:, :, :3]))
    fr = []; c = (248, 248, 56)
    for (P, (x, y, r), _), (_, _, im) in zip(S, S[1:]):
        P['cg'] = cg; q = obj_list(P, 3); o = next(o for o in q if o['name'] == 0 and o['size'] == 32 and o['pal'] == 0); ox, oy = o['x'], o['y'] + 1   # 物の絵は、置いた行の 1 行下に出る
        for C in ((248, 248, 56), (240, 240, 240), (248, 24, 248), (56, 248, 56)):
            if (im[y - r:y + r + 1, max(x - r, 0):x + r + 1] == C).all(2).sum() > 9: c = C
        g = Image.new('RGBA', (104, 34)); d = r - 1
        if x - ox > 16 and r > 0: [g.putpixel((x - ox + i, 1 + y - oy + j), (*c, 255)) for i in range(-d, d + 1) for j in range(-d, d + 1) if i * i + j * j <= (d + 0.5) ** 2 and 0 <= x - ox + i < 104 and 0 <= 1 + y - oy + j < 34]
        b = Image.fromarray(render2(P, 3, 0x4000, sel=lambda o: o['pal'] == 0 and o['name'] in (0, 8, 0xC, 0xE)), 'RGBA').crop((ox, oy - 1, ox + 104, oy + 33)); g.alpha_composite(b); fr.append(g)
    strip('vpu%d' % lv, fr[:n])
def mechjet(e):
    """自機の噴射の光（物の絵 $04C、32×32 px、色の組 2。試作 542）。跳ぶボタンを押し続けて噴いている間、4 f に 1 f だけ出る（場面 10・11・12 で実）。胴の絵 $000 の左上から (−24, ＋8)。コマは光と、何も無い 3 コマ。炎の付け根（絵の左上から (29, 3)）をコマのまん中に置く。"""
    e.load(open(os.path.join(ROOT, 'romdata', 'states', 'st_sc12_play.bin'), 'rb').read()); F = []
    for f in range(140):
        e.step(['B'] if f >= 30 else []); P = parse2(e.save()); q = [o for o in obj_list(P, 3) if (o['name'], o['size'], o['pal']) == (0x4C, 32, 2)]
        if q: F.append(f); x, y = q[0]['x'], q[0]['y'] + 1; g = Image.fromarray(render2(P, 3, 0x4000, sel=lambda o: o['name'] == 0x4C and o['pal'] == 2), 'RGBA').crop((x, y, x + 32, y + 32))
    assert {b - a for a, b in zip(F, F[1:])} == {4}, F
    c = Image.new('RGBA', (64, 64)); c.paste(g, (3, 29)); strip('vjet_rot', [c] + [Image.new('RGBA', (64, 64))] * 3)
def packjet(e):
    """背負う噴射器の光（物の絵 $04C、32×32 px、色の組 2。試作 545）。背負って飛ぶ間、4 f に 1 f だけ出る（ステージ2 の始めと場面 7 の終わりで実）。置き場は、背負わない時の光（mechjet）と同じ、胴の絵の左上から (−24, ＋8)。コマのまん中が付け根（絵の右上）。"""
    e.load(open(os.path.join(ROOT, 'romdata', 'states', 'st_stage2_fly.bin'), 'rb').read()); e.step([]); g = None
    for f in range(8):
        P = parse2(e.save()); q = [o for o in obj_list(P, 3) if (o['name'], o['size'], o['pal']) == (0x4C, 32, 2)]
        if q: x, y = q[0]['x'], q[0]['y'] + 1; g = Image.fromarray(render2(P, 3, 0x4000, sel=lambda o: o['name'] == 0x4C and o['pal'] == 2), 'RGBA').crop((x, y, x + 32, y + 32)); break
        e.step([])
    c = Image.new('RGBA', (64, 64)); c.paste(g, (4, 28)); strip('vpackjet_rot', [c])
def jet(e):
    """場面 4 のエンジンの噴射の柱（試作 428）。原作は 1 f おきに出して消し、出る f ごとに 4 通りの絵を順に替える。絵は縦 16 px のくり返し。
    自機をエンジンの右へ運んで画面に柱を入れ、画面から取る（見える柱は幅 77 px で、傷の箱（幅 96）の左の端から 16 px の所に始まる。左の端はまっすぐ切れている。エンジン 2 で実）。粉がかぶる所は、くり返しの中で一番多い色にする。"""
    e.load(open(os.path.join(ROOT, 'romdata', 'states', 'st_s4_at_840_216.bin'), 'rb').read()); rd = lambda a: struct.unpack_from('<h', e.ram()[0x7E0000], a)[0]
    def W(a, v): [e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255) for i in (0, 1)]
    x, y = rd(0x1BC) + rd(0x14EC), rd(0x1BE) + rd(0x14F0); T = []
    for f in range(96):
        W(0x14D4, 256); x += max(-3, min(3, 960 - x)); y += max(-3, min(3, 170 - y)); W(0x14EC, x - rd(0x1BC)); W(0x14F0, y - rd(0x1BE)); e.step([])
        im = np.array(e.em.get_screen())[:, :, :3]
        if (im > 200).all(2).sum() > 9000: T.append((rd(0x1BC), rd(0x1BE), im))
    fr = []
    for cx, cy, im in T[-4:]:
        g = Image.new('RGBA', (77, 16)); x1 = Counter(int(np.flatnonzero((row == (128, 0, 0)).all(1))[-1]) for row in im[44:150, 1056 - cx:1140 - cx]).most_common(1)[0][0] + 1057 - cx   # 柱の右の端（暗い赤）。送りの値は画面と 1〜2 px ずれることがあるので、絵の端でそろえる
        for q in range(77):
            for p in range(16):
                c = Counter(tuple(int(v) for v in im[r, x1 - 77 + q]) for r in range(44, 210) if (r + cy) % 16 == p).most_common(1)[0][0]
                if any(c): g.putpixel((q, p), (*c, 255))
        fr.append(g)
    strip('v4jet', fr)
def silo(e):
    """場面 7 の終わりのシャトル（試作 501。$82:E431〜E5CB・$84:D8EB）。st_sc07_silo から右へ進めて打ち上げを見る。
    siloup：噴射の柱。面の駒を 1 f に 1 つ（$28 の数え 15〜0）替えて、下へ 8 px ずつ流す。16 f で始めに戻り、絵は縦 120 px のくり返し。画面の、ほかの絵がかぶらない行 20〜150 から、くり返しの同じ行で一番多い色を取る。
    silopuff：下からわく煙（語は表 $83:8A70 の始めの 1 つに 0x0E00 を足した物。動く間も替わらない。32×32 px）。
    silofrost：機体から下がる白い煙（語の表 $83:8B5F、12 個）。"""
    e.load(open(os.path.join(ROOT, 'romdata', 'states', 'st_sc07_silo.bin'), 'rb').read()); rd = lambda a: struct.unpack_from('<h', e.ram()[0x7E0000], a)[0]; F = []; P = None
    for f in range(1130):
        e.data.memory.assign(0x7E14D4, '<u2', 400); e.step((['A'] if f % 16 < 3 else []) if rd(0x1B7A) else ['RIGHT'])
        if f == 900: P = parse2(e.save())
        if f >= 1080: F.append(np.array(e.em.get_screen())[:, :, :3].astype(int))
    X, N, per = (106, 174), 130, 120; crop = [im[20:20 + N, X[0]:X[1]] for im in F]; S = [0]   # S：始めの f からの、下への動き
    for a, b in zip(crop, crop[1:]): S.append(S[-1] + min(range(-4, 10), key=lambda d: np.abs(b[max(0, d):N + min(0, d)] - a[max(0, -d):N - max(0, d)]).mean()))
    g = Image.new('RGBA', (X[1] - X[0], per))
    for q in range(per):
        for x in range(X[1] - X[0]):
            c = Counter(tuple(map(int, im[y, x])) for im, s in zip(crop, S) for y in range((q + s) % per, N, per)).most_common(1)[0][0]
            if min(c) > 100: g.putpixel((x, q), (*c, 255))   # 柱は灰と白だけ
    strip('siloup', [g]); rom = open(ROM['v'], 'rb').read(); strip('silopuff', [one(P, struct.unpack_from('<H', rom, 0x18A70)[0] | 0x0E00, 4)])
    strip('silofrost', [one(P, v) for v in struct.unpack_from('<12H', rom, 0x18B5F)])

def ace_fall(e):
    """場面 14 のエースの倒れた体（試作 505。$82:DA90・DACF・$84:C786）。st_sc14_play で耐久を 0 にし、落ちる間と、着いたあと 16 f ごとに替わる形を、実機のスプライトのうち体の駒（色 5・左右返し）だけで組む。
    v14fall：80×80 px（描く側は正方形のコマで切る） の 4 コマ、まん中が物の位置。v14ember：落ちる間に散る破片（語の表 $83:C868 の 6 つ、16×16 px）。"""
    e.load(open(os.path.join(ROOT, 'romdata', 'states', 'st_sc14_play.bin'), 'rb').read()); w = lambda a: struct.unpack_from('<h', bytes(e.ram()[0x7E0000]), a)[0]; F = {}
    for f in range(400):
        if f == 5: e.data.memory.assign(0x7E1582, '<u2', 0xFFFF)
        n = w(0x158A); k = 0 if f == 105 else n >> 4 if w(0x1578) & 0xFFFF == 0xDACF and n & 15 == 8 and 0 < n >> 4 < 4 else None
        if k is not None and k not in F:
            P = parse2(e.save()); x, y = w(0x159A), w(0x159E); im = Image.fromarray(render2(P, 3, 0x4000, sel=lambda o: o['pal'] == 5 and o['hf'])); F[k] = im.crop((x - 40, y - 40, x + 40, y + 40))
        e.data.memory.assign(0x7E14D4, '<u2', 400); e.step(['A'] if w(0x1B7A) and f % 16 < 3 else [])
    strip('v14fall', [F[k] for k in range(4)]); strip('v14ember', [one(P, 0x2BC4 + 2 * k) for k in range(6)])

def snow9(e):
    """場面 9 の浮いて来る機体（試作 507。描く処理 $84:BEED。st_sc09_late の VRAM）。組は $83 番地の表の、点の並び［横, 下］と語の並び［語, 印（8000 で終わり）］。
    v9boss：胴（$B254）・脚（表 $B264。3 形）・ふた（表 $B2C0。4 形）・中の物（表 $B2C8。ふたが開く間の 3 形）を 1 枚に。コマ ＝ 脚 × 7 ＋（ふた 0〜3、開いたふたと中の物 4〜6）。前に描く物が手前。まん中が物の位置。"""
    rom = open(ROM['v'], 'rb').read(); P = parse2(open(os.path.join(ROOT, 'romdata', 'states', 'st_sc09_late.bin'), 'rb').read()); w = lambda a, f='<H': struct.unpack_from(f, rom, 0x18000 + (a & 0x7FFF))[0]
    def group(at, words):
        out = []
        while True:
            out.append((w(words), w(at, '<h'), w(at + 2, '<h'))); end = w(words + 2) & 0x8000; at += 4; words += 4
            if end: return out
    def pic(leg, lid):
        im = Image.new('RGBA', (112, 112)); G = group(0xB254, 0xB25C) + group(w(0xB264 + 2 * leg), w(0xB292 + 2 * leg)) + group(w(0xB2C0 + 2 * min(lid, 3)), w(0xB30A + 2 * min(lid, 3)))
        if lid > 3: G += group(w(0xB2C0 + 2 * lid), w(0xB30A + 2 * lid))
        for v, x, y in reversed(G): im.alpha_composite(one(P, v), (56 + x, 56 + y))
        return im
    strip('v9boss', [pic(leg, lid) for leg in range(3) for lid in range(7)])

def worm10(e):
    """場面 10 の長い敵（$84:C17B、置き方の表 $83:B5F0、語の表 $83:B67C。プ）：頭 v10wormH・長い節 v10wormA は 16 向き（上から右回り）、丸い節 v10wormB は 1 つ。1 コマ 64×64 px、まん中が物の位置。試作 576"""
    e.load(open(os.path.join(ROOT, 'romdata', 'states', 'st_sc10_play.bin'), 'rb').read()); P = parse2(e.save()); rom = open(ROM['v'], 'rb').read(); u = lambda a: struct.unpack_from('<H', rom, 0x18000 + a - 0x8000)[0]; s16 = lambda v: v - 65536 if v & 0x8000 else v
    def pose(kind, d):
        i, q = u(0xB5F0 + kind + (d & 7) * 2), u(0xB67C + kind + (d & 7) * 2); E = u(0xB5E8 + (d >> 2) * 2); im = Image.new('RGBA', (64, 64)); parts = []
        while True:
            x, y, t, c = s16(u(i)), s16(u(i + 2)), u(q), u(q + 2); n = 32 if c & 255 else 16; i += 4; q += 4
            parts.append((one(P, t ^ E, n // 8), 32 + (-x - n if E & 0x4000 else x), 32 + (-y - n if E & 0x8000 else y)))
            if c & 0x8000: break
        for g, x, y in reversed(parts): im.paste(g, (x, y), g)   # 始めの駒が手前
        return im
    for name, kind, n in (('v10wormA', 0, 16), ('v10wormH', 16, 16), ('v10wormB', 32, 1)): strip(name, [pose(kind, d) for d in range(n)])

def boss2(e):
    """ステージ2 のボス（試作 573。処理 $82:B060、段の表 $83:9E26）。壊れるごとに、前の部分の駒を組から外し（$82:B154）、駒の絵を読みかえる（$82:950F）ので、st_s2_bossarea で耐久を負にして段ごとの VRAM を取る。
    コマ ＝ 壊れた数 0〜3 × 4 ＋ 傷口の赤の明るさ 0〜3（$7E658C：64 f で 0 → 31 → 0。色の組 4 の 2 番）。192×192 px、まん中が物の位置"""
    rom = open(ROM['v'], 'rb').read(); w = lambda a, f='<H': struct.unpack_from(f, rom, 0x18000 + (a & 0x7FFF))[0]; put = lambda a, v: e.data.memory.assign(0x7E0000 + a, '<u2', v & 0xFFFF); b = 0x1748
    e.load(open(os.path.join(ROOT, 'romdata', 'states', 'st_s2_bossarea.bin'), 'rb').read()); L = []; ram = lambda a, f='<h': struct.unpack_from(f, bytes(e.ram()[0x7E0000]), a)[0]
    for f in range(410):
        put(0x14D4, 250); n = f - 150
        if n > 0: put(b + 0x22, 150); put(b + 0x26, 120)   # 画面の中に置いておく
        if n in (100, 160, 220, 250):
            P = parse2(e.save()); at, wo, G = ram(b + 4, '<H'), ram(b + 6, '<H'), []
            while not G or not G[-1][1] & 0x8000: G.append((w(wo), w(wo + 2), w(at, '<h'), w(at + 2, '<h'))); at += 4; wo += 4
            for r in (4, 12, 20, 28):
                Q = dict(P); c = list(P['cg']); c[128 + 66] = r; Q['cg'] = c; im = Image.new('RGBA', (192, 192))
                for v, q, x, y in reversed(G): im.alpha_composite(one(Q, v, 4 if q & 2 else 2), (96 + x, 96 + y))
                L.append(im)
            put(b + 0xA, -1)   # 次の段へ
        e.step(['DOWN'] if ram(b + 0x26) > ram(0x14F0) + 20 else (['A'] if f % 30 < 3 else []))
    strip('v2boss', L)

def cloud7(P):
    """雲（$82:B716。場面 7 の始めの空と場面 8）：32×32 px の語 2 つを横に。まん中が物の位置"""
    im = Image.new('RGBA', (64, 64)); [im.paste(one(P, v, 4), (x, 16)) for v, x in ((0x2B40, 0), (0x2B44, 32))]; return im

def sky7(e):
    """場面 7 の始めの空の戦いの、描くだけの物（試作 513。検証 468.2）。st_sc07_7 から 602 f（流れている所）の VRAM。
    v7cloud：雲（cloud7）。v7flak：下から上がる砲火（$82:B790。語は表 $83:9FA0 の順＝速さ 10・8・6・4 px/f）。"""
    e.load(open(os.path.join(ROOT, 'romdata', 'states', 'st_sc07_7.bin'), 'rb').read()); rd = lambda a: struct.unpack_from('<h', e.ram()[0x7E0000], a)[0]
    for f in range(602): e.step(['A'] if rd(0x1B7A) and f % 16 < 3 else [])
    P = parse2(e.save()); strip('v7cloud', [cloud7(P)]); strip('v7flak', [one(P, v) for v in (0x314E, 0x316E, 0x314C, 0x316C)])

def sky6(e):
    """場面 6 の空のシャトル（試作 521。$82:D614・D623。検証 475.2）。st_s6_start の VRAM。組は $83:C12F（機体）と $83:C137（機体と炎）を 1 f おき。炎の点滅は半分の濃さ【案】。v6shut：コマ 0 降りる間・1 昇る間（80×80 px、まん中が物の位置）。v6let：離れて行く小さい物（$82:D65D）。"""
    e.load(open(os.path.join(ROOT, 'romdata', 'states', 'st_s6_start.bin'), 'rb').read()); rd = lambda a: struct.unpack_from('<H', bytes(e.ram()[0x7E0000]), a)[0]
    for f in range(2600):
        if rd(0x19D0) & 255 == 6 and rd(0x19C2) == 500: break
        e.data.memory.assign(0x7E14D4, '<u2', 250); e.step(['A'] if rd(0x1B7A) and f % 16 < 3 else [])
    P = parse2(e.save()); L = []
    for fire in (0, 1):
        im = Image.new('RGBA', (80, 80))
        for v, x, y in ((0x3DCC, -16, -5), (0x3DCE, 0, -5)) + (((0x3DEC, -40, 7), (0x3DEE, -24, 7)) if fire else ()):
            g = one(P, v)
            if y > 0: g.putalpha(g.split()[3].point(lambda a: a // 2))
            im.alpha_composite(g, (40 + x, 40 + y))
        L.append(im)
    strip('v6shut', L); strip('v6let', [one(P, 0x3DCA)])

def esc8(e):
    """場面 8 の護衛の絵 6 枚（試作 524。検証 477.2）：0〜2 は戦う時（自機との横の差が 32 px 未満・64 px 未満・64 px 以上。$83:A6E6・A6F2 の並び）、3・4 は近づく間（A74A・A742）、5 は昇る間（A732）。組は [横, 縦] の並びと [語, 大きさ（2：32 px）と終わりの印] の並び"""
    e.load(open(os.path.join(ROOT, 'romdata', 'states', 'st_sc08_play.bin'), 'rb').read()); P = parse2(e.save())
    while max(sum(rgb555(c)) for c in P['cg'][193:208]) < 600: e.step(); P = parse2(e.save())   # 場面の始めは暗い。護衛の色の組 4 が明るくなるまで進める
    strip('v8chip', [one(P, v) for v in (0x390C, 0x392C, 0x392E, 0x390E)])   # シャトルの体が壊れた所の切れはし（$83:FA9F、コマの表 $83:FAB9。色は護衛と同じ組）
    rom = open(ROM['v'], 'rb').read()[3 * 0x8000:4 * 0x8000]; rd = lambda a, f: struct.unpack_from('<' + f, rom, a & 0x7FFF)
    for k, (at, tl) in enumerate(((0xA6FE, 0xA75A), (0xA70E, 0xA76A), (0xA722, 0xA77E), (0xA74A, 0xA7A6), (0xA742, 0xA79E), (0xA732, 0xA78E))):
        im = Image.new('RGBA', (64, 64)); i = 0
        while True:
            (x, y), (v, b) = rd(at + 4 * i, 'hh'), rd(tl + 4 * i, 'HH'); im.alpha_composite(one(P, v, 4 if b & 2 else 2), (32 + x, 32 + y)); i += 1
            if b & 0x8000: break
        strip('v8esc%d' % k, [im.transpose(Image.FLIP_LEFT_RIGHT)])   # 組は右向き。左向きにそろえる

def fly17(e):
    """場面 17 の、飛ぶ弾の絵が VRAM に入った時（砲が壊れてから読みこむ。前の状態ファイルでは、同じ番号の駒に別の絵が入っている）"""
    ram = lambda a, t='<H': struct.unpack_from(t, bytes(e.ram()[0x7E0000]), a)[0]; put = lambda a, v: e.data.memory.assign(0x7E0000 + a, '<u2', v & 0xFFFF)
    e.load(open(os.path.join(ROOT, 'romdata', 'states', 'st_sc17_fight.bin'), 'rb').read())
    for f in range(2200):
        for a, v in ((0x14D4, 400), (0x14EC, 120), (0x14F0, 100)): put(a, v)
        if f == 700: put(0x16D4 + 0xA, -1)
        e.step(['A'] if f % 16 < 3 and ram(0x1B7A, '<h') else [])
        if any(ram(s) == 0xDFF9 for s in range(0x610, 0x1A00, 0x3A)): return parse2(e.save())
    raise SystemExit('場面 17 の飛ぶ弾が出なかった')

def show16(e):
    """場面 16 の決まった時刻の出来事の、描くだけの物（試作 559）。st_sc16_play の VRAM。まん中が物の位置。
    v16suit：漂う機体（組 $83:F64F・F657 を 1 f おき）、v16shot：その弾（語 0x2B26）、v16muz：種類 78 の銃口の光（語 0x2B46 が 6 f。コマの表 $83:F49E）、v16wreck：落ちる残骸（$82:FB1F）、v16spark：炎の粒 4 コマ（$82:FB80）、v16bit：かけら 2 種（$82:FBCC）、v16beam：光の柱の 5 つの幅（$83:F6C1〜。縦にくり返す 16 px）"""
    P = parse2(open(os.path.join(ROOT, 'romdata', 'states', 'st_sc16_play.bin'), 'rb').read())
    def pic(N, ps, H=None):
        im = Image.new('RGBA', (N, H or N))
        for v, x, y, k in ps: im.alpha_composite(one(P, v, k), (N // 2 + x, (H or N) // 2 + y))
        return im
    strip('v16suit', [pic(48, [(0x2980, -10, -10, 2), (v, x, y, 2)]) for v, x, y in ((0x2B84, 0, -12), (0x2B82, 2, -8))]); strip('v16shot', [one(P, 0x2B26)]); strip('v16muz', [one(P, 0x2B46)] * 6); strip('v16spark', [one(P, 0x2D88 + 2 * k) for k in range(4)]); strip('v16bit', [one(P, v) for v in (0x2DC4, 0x2DC6)])
    strip('v16wreck', [pic(64, [(0x2DA8, -32, -8, 4), (0x2DAC, 0, -24, 4)])])
    strip('v16beam', [pic(32, [(0x6DC2, -16, -8, 2), (0x2DC2, 0, -8, 2)], 16)] + [pic(32, [(v, -8, -8, 2)], 16) for v in (0x2DC0, 0x2DA6, 0x2DA4, 0x2DA2)])

def turns(e):
    """向きで絵を選ぶ物（_dir：下から反時計回りの 16 コマ。続けて 16 コマずつ、1 f ごとの色ちがい）。原作の、16 向きの語の表（0 が真上、時計回り）から（検証 509.1・509.2、試作 558）
    barrel：砲台の砲身（$82:9F94）、s2turret：回る砲台（$82:AE1E）、s2bolt：その火の弾（$84:AB54）、s3trail：追うミサイルの尾（$84:B995）、v17bolt：場面 17 の動き出した弾（$82:DFE8。1 f ごとに語 ^ $0400）
    s3bolt：丸い部屋の緑の光（$84:B5BE）。語と駒の置き場の組が 8 つ（表 $83:AF6F・AF5F）と、1/4 周ごとの返し（$83:AF57）"""
    rom = open(ROM['v'], 'rb').read(); W = lambda a, n, t='H': struct.unpack_from('<%d%s' % (n, t), rom, 0x18000 + a - 0x8000)
    st = lambda n: parse2(open(os.path.join(ROOT, 'romdata', 'states', n + '.bin'), 'rb').read())
    for name, s, a, n, flips in (('barrel', 'st_bot_4800', 0x930A, 4, (0,)), ('s2turret', 'st_s2_k28', 0x9BB4, 2, (0,)), ('s2bolt', 'st_s2_k28', 0x9BD4, 2, (0,)), ('s3trail', 'st_s3_rail', 0xA9E9, 2, (0,)), ('v17bolt', None, 0xCCC0, 2, (0, 0x400))):
        P = st(s) if s else fly17(e); T = W(a, 16); strip(name + '_dir', [one(P, T[(8 - i) % 16] ^ c, n) for c in flips for i in range(16)])
    P = st('st_s3_room'); fr = []
    for i in range(16):
        d = (8 - i) % 16; pic, at, turn = W(0xAF6F, 8)[d & 7], W(0xAF5F, 8)[d & 7], W(0xAF57, 4)[d >> 2]; g = Image.new('RGBA', (80, 80)); k = 0
        while True:
            (v, q), (x, y) = W(pic + 4 * k, 2), W(at + 4 * k, 2, 'h'); n = 4 if q & 2 else 2; g.alpha_composite(one(P, v, n), (40 + x, 40 + y)); k += 1
            if q & 0x8000: break
        fr.append(ImageOps.flip(g) if turn & 0x8000 else g); fr[-1] = ImageOps.mirror(fr[-1]) if turn & 0x4000 else fr[-1]
    strip('s3bolt_dir', fr)

def balls():
    """直径が最大 128 px の火の玉（検証 573.1）。計器と同じ面に、8 px のますを 16×16 並べて描かれる。形 4 通り（表 $81:F1B3）× 7 段。段のますは [回数 << 4 | 値] の並び（0 で終わり。$85:ED3E）で、値 → 1 色のます（表 $81:F203。値 1〜3 と 5〜7 は色の組 5、9〜11 は組 7 の、色 1〜3。ほかは透明）"""
    from bg import blocks
    ppu = blocks(open(os.path.join(ROOT, 'romdata', 'states', 'st_s3_dome.bin'), 'rb').read())['PPU']; cg = struct.unpack('>256H', ppu[63:575]); rom = open(ROM['v'], 'rb').read(); at = lambda a: 0x8000 + (a & 0x7FFF); W = lambda a: struct.unpack_from('<H', rom, at(a))[0]
    col = {v: rgb555(cg[(W(0xF203 + 2 * v) >> 10 & 7) * 4 + (v & 3)]) for v in range(12) if v & 3}
    def ball(a):
        c = []; a = at(a)
        while rom[a]: c += [rom[a] & 15] * (rom[a] >> 4); a += 1
        g = Image.new('RGBA', (16, 16)); g.putdata([(*col[v], 255) if v in col else (0, 0, 0, 0) for v in c]); return g.resize((128, 128), Image.NEAREST)
    for i, k in enumerate('ABCD'): strip('vball' + k, [ball(W(W(0xF1B3 + 2 * i) + 2 * n)) for n in range(7)])

def groups():
    """何枚かを組んだ飾り（検証 505.3）。v6pillar：場面 6 の落とす物が地形に当たった火の柱（$83:BF7B。下から積む絵 12 段、1 段 2 f。柱の下の端が枠のまん中）。v14muz：場面 14 の銃口の光（$83:C7DC。体のまん中が枠の右の端のまん中）"""
    st = lambda n: parse2(open(os.path.join(ROOT, 'romdata', 'states', n + '.bin'), 'rb').read()); rom = open(ROM['v'], 'rb').read(); W = lambda a, n: struct.unpack_from('<%dH' % n, rom, 0x18000 + a - 0x8000)
    def pillar(P, a):
        g = Image.new('RGBA', (160, 160)); k = 0
        while True:
            v, q = W(a + 4 * k, 2); g.alpha_composite(one(P, v), (72, 64 - 16 * k)); k += 1
            if q & 0x8000: return g
    P = st('st_s6_late'); strip('v6pillar', [pillar(P, a) for a in W(0xBF8D, 24)[::2] for _ in range(2)])
    P = st('st_sc14_play'); g = Image.new('RGBA', (80, 80))
    for v, x, y in ((0x3B24, 1, -7), (0x3B28, 56, -19), (0x3B26, 40, -19)): g.alpha_composite(one(P, v), (x, 40 + y))
    strip('v14muz', [ImageOps.mirror(g)])
    P = st('st_boss_real'); strip('v1gun', [one(P, 0x2944, 4)]); strip('v1wire', [one(P, 0x2148)])   # ステージ1 のボスの砲台の体（$82:A082）と、本体と砲台を吊るワイヤー（$82:9D1A。16 px ごとに 1 枚）。試作 645
    P = st('st_sc11_play')   # 場面 11 の対空砲（$82:F71B。駒の並び $83:F2BC・置き方 $83:F2D0。実：画面の物の絵の並び）：台 v11gun と、撃つと右下へ下がる砲身 v11barrel。まん中が物の位置。試作 639
    for name, ps in (('v11gun', ((0x29C4, -16, -16, 4), (0x29E8, 16, 0, 2), (0x29CC, -16, 16, 4), (0x29C8, 16, 16, 2), (0x29CA, 20, -16, 2))), ('v11barrel', ((0x29C0, -16, -48, 4),))):
        g = Image.new('RGBA', (96, 96)); [g.alpha_composite(one(P, v, n), (48 + x, 48 + y)) for v, x, y, n in ps]; strip(name, [g])

def bits(e):
    """壊れた物のかけらと炎（検証 504.2・507.5。試作 570）。語は $83 番地の表のまま、1 語 1 コマ。
    v16man2：場面 16 の種類 72・78 が倒れた時（$83:F3B2）。v16plank：種類 76 の箱に触れた時（$83:F3E2、1 コマ 4 f）。v14brick：場面 14 の天井（$83:C8AC の始めの 4 つ。残り 4 つは左右返し）。
    v12bit：種類 6C が倒れた時（$83:C2EA）。vblaze：落ちる艦の炎（$83:8A70、1 コマ 4 f）"""
    st = lambda n: parse2(open(os.path.join(ROOT, 'romdata', 'states', n + '.bin'), 'rb').read()); rom = open(ROM['v'], 'rb').read(); W = lambda a, n: struct.unpack_from('<%dH' % n, rom, 0x18000 + a - 0x8000)
    P = st('st_sc16_play'); strip('v16man2', [one(P, W(0xF3B2, 1)[0])]); strip('v16plank', [one(P, v) for v in W(0xF3E2, 6)])
    P = st('st_sc12_play'); strip('v12bit', [one(P, W(0xC2F0, 1)[0])]); strip('vblaze', [one(P, v, 4) for v in W(0x8A70, 16)])
    e.load(open(os.path.join(ROOT, 'romdata', 'states', 'st_sc14_play.bin'), 'rb').read()); w = lambda a: struct.unpack_from('<H', bytes(e.ram()[0x7E0000]), a)[0]
    for f in range(560):   # エースの耐久を 0 にすると、552 f で最初の天井が割れる
        if f == 5: e.data.memory.assign(0x7E1582, '<u2', 0xFFFF)
        e.data.memory.assign(0x7E14D4, '<u2', 400); e.step(['A'] if w(0x1B7A) and f % 16 < 3 else [])
    P = parse2(e.save()); strip('v14brick', [one(P, v) for v in W(0xC8AC, 4)])

def rock6(e):
    """場面 6 の、母艦が地面をこする間に飛ぶ岩のかけら（$82:D21C。語は 4 f ごと。試作 524。検証 477.3）。絵は、場面の始めの状態から 500 f 進めた、かけらが出ている所の VRAM"""
    e.load(open(os.path.join(ROOT, 'romdata', 'states', 'st_s6_start.bin'), 'rb').read()); [e.step(['RIGHT']) for _ in range(500)]; P = parse2(e.save()); strip('v6rock', [one(P, v) for v in (0x2984, 0x2986, 0x29A6, 0x29A4)])

def room15(e):
    """場面 15（大統領の部屋。試作 520。物の表 $83:C5DC）の、描くだけの物。st_sc15_s15 の時計 60 の VRAM。語は表のまま。
    v15man：机と人（組 $83:C674 の 9 行：机 0x2922 が左、体が右。32×32 px、まん中が物の位置）。v15lamp：明かり（$82:D91D。0x2928 と 0x292A を 1 f おきに替える。点滅は目にきついので、2 つの平均の色 1 枚【案】）。
    v15rubA・v15rubB：がれき（$82:D924 の 16×16、$82:D928 の 32×32）。v15frag：飛びこんだ時に散るかけら（$82:9E2B）。"""
    e.load(open(os.path.join(ROOT, 'romdata', 'states', 'st_sc15_s15.bin'), 'rb').read()); rd = lambda a: struct.unpack_from('<H', bytes(e.ram()[0x7E0000]), a)[0]
    for f in range(1100):
        if rd(0x19D0) & 255 == 15 and rd(0x19C2) == 60: break
        e.step(['A'] if rd(0x1B7A) and f % 16 < 3 else [])
    P = parse2(e.save()); M = []
    for k in range(9): im = Image.new('RGBA', (32, 32)); im.paste(one(P, 0x2922), (0, 8)); im.paste(one(P, 0x2900 + 2 * k if k < 8 else 0x2920), (16, 8)); M.append(im)
    a, b = (np.array(one(P, v)).astype(int) for v in (0x2928, 0x292A)); on = a[..., 3:] + b[..., 3:]; c = (a[..., :3] * a[..., 3:] + b[..., :3] * b[..., 3:]) // np.maximum(on, 1)
    strip('v15man', M); strip('v15lamp', [Image.fromarray(np.dstack([c, np.minimum(on, 255)]).astype(np.uint8))]); strip('v15rubA', [one(P, 0x2940)]); strip('v15rubB', [one(P, 0x2924, 4)]); strip('v15frag', [one(P, 0x292C)])

def lostarm(e, cg):
    """やられた自機が壊れる時に、上へ飛び出して回る腕（$84:84C2 → $82:9622。16 コマで 1 回り、$7E19C2 の下 4 bit がコマ）。1 コマ 64×64 px、まん中が物の位置。画面の駒は、数えより 1 つ前のコマ。"""
    e.load(open(os.path.join(ROOT, 'romdata', 'states', 'st_sc13_play.bin'), 'rb').read()); e.run(2); e.data.memory.assign(0x7E14D4, '<u2', 0); fr = {}; was = None
    for _ in range(140):
        e.step(); m = e.ram()[0x7E0000]; r = lambda a: struct.unpack_from('<h', m, a)[0]; s = next((s for s in range(0x600, 0x1A00, 2) if r(s) & 0xFFFF == 0x9622 and r(s + 2) & 0xFFFF == 0x8283), None)
        if s is None: was = None; continue
        now = (r(0x19C2), r(s + 0x22), r(s + 0x26))
        if was and now[0] == was[0] + 1:
            P = parse2(e.save()); P['cg'] = cg; o = next(o for o in obj_list(P, 3) if (o['name'], o['size'], o['pal']) == (8, 32, 0)); g = Image.new('RGBA', (64, 64))
            g.paste(one(P, 8 | o['hf'] << 14, 4), (32 + o['x'] - was[1], 32 + o['y'] + 1 - was[2])); fr[was[0] & 15] = g   # 出た f は VRAM がまだ前の絵なので、2 回り目で上書きする
        was = now
    strip('vlostarm', [fr[i] for i in range(16)])
def own(e):
    e.load(open(os.path.join(ROOT, 'romdata', 'states', 'st_s3_k46.bin'), 'rb').read()); cg = parse2(e.save())['cg']; lostarm(e, cg); [punch(e, lv, cg) for lv in (1, 2, 3)]
    for lv, v in VUL.items():
        step = arm(e, 0, lv); [step(['Y'] if i < 4 else []) for i in range(10)]; P = parse2(e.save()); strip('vvul%d' % lv, [one(P, v), one(P, v ^ 0x200)])
        print('LASER', lv, beam(arm(e, 1, lv), e, lv))
    step = arm(e, 2, 1); [step(['Y'] if i < 4 else []) for i in range(12)]; P = parse2(e.save()); rom = open(ROM['v'], 'rb').read(); T = struct.unpack_from('<16H', rom, 0x1859D)
    strip('vmis_dir', [one(P, T[(8 - i) % 16]) for i in range(16)]); strip('vmistail', [one(P, v) for v in SMOKE for _ in range(2)])
    strip('vcloud', [one(P, v, 4) for v in CLOUD for _ in range(2)]); strip('vboom', [one(P, v, 4) for v in BOOM for _ in range(4)]); strip('vcrash', [one(P, v, 4) for v in CRASH])
    #  弾が当たった所（$84:9DC4 → $82:9DF0：1 コマ 2 f）：小さい爆発（コマの表 $83:8AAE）と、小さい光（$83:8AC0）。検証 521.1
    strip('vhit', [one(P, v) for v in (0x3488, 0x3488, 0x348C, 0xB48C, 0x748C, 0x348A, 0xB48A, 0x748A) for _ in range(2)]); strip('vglint', [one(P, v) for v in (0x2488, 0x2488, 0x24A2, 0xA4A2, 0xA4AC) for _ in range(2)])
    #  打ち上がる光の弾が体に当たった所の火花（$82:B7B1、コマの表 $83:8A9A。試作 599）
    strip('v11chip', [one(P, v) for v in (0x7488, 0x748A, 0xB48A, 0x3488, 0x3488, 0x3488, 0x348A, 0xB48A, 0x348A) for _ in range(2)])
    #  撃った時に出る物（検証 391.3）：銃口の光（$82:9DF0。語は実機の並び）、薬莢（$82:9E2B）。PUNCH L3 の火花（$82:9B40）は v1mote と同じ語
    strip('vmuz', [one(P, v) for v in (0x248C, 0x248E, 0xA48C) for _ in range(2)]); strip('vcase', [one(P, 0x202E)])
    step = arm(e, 4, 1); [step(['Y'] if i < 4 else []) for i in range(12)]; P = parse2(e.save()); strip('vnaptail', [one(P, v, 4) for v in FIRE for _ in range(4)])

if __name__ == '__main__':
    e = Emu('v'); out = os.path.join(ROOT, 'sprites', 'shots'); os.makedirs(out, exist_ok=True); P = {}
    for name, (st, words, hold) in SHOTS.items():
        if st not in P: e.load(open(os.path.join(ROOT, 'romdata', 'states', st + '.bin'), 'rb').read()); P[st] = parse2(e.save())
        while not any(P[st]['cg'][129:]) or st in DARK and P[st]['cg'] != DARK[st]: DARK[st] = P[st]['cg']; [e.step() for _ in range(8)]; P[st] = parse2(e.save())   # 暗くしてある状態（場面 0・8）は、明るくなりきるまで（8 f で色が変わらなくなるまで）進める
        strip(name, [one(P[st], v ^ (0x4000 if name in RIGHT else 0)) for v in words for _ in range(hold)])
    snow = []   # 場面 9 の雪しぶき（$83:B480・B492 の表 B4C8。1 組 2 f）：下の端がコマの下の端に来る
    for t in ((0x2BA6, 0x2BA4), (0x2BA2, 0x2BA0), (0x2BA6, 0x2BA4), (0x2BAA, 0x2BA8), (0x2BAC,), (0x2BAE,)):
        g = Image.new('RGBA', (32, 32)); [g.paste(one(P['st_sc09_late'], v), (8, 16 - 16 * i)) for i, v in enumerate(t)]; snow.append(g)
    strip('v9snow', snow); strip('v9snowup', [snow[i] for i in (5, 4, 4, 3, 3, 2, 2, 1, 1, 2, 2, 3, 3, 4, 4, 5)])   # 最後の敵が跳び上がって出る時の雪（$83:B4B6 の表 B4E2）
    e.load(open(os.path.join(ROOT, 'romdata', 'states', V4BURN[0] + '.bin'), 'rb').read()); strip('v4burn', [one(parse2(e.save()), V4BURN[1], 4)])
    strip('v10dirtC', [one(P['st_sc10_mid'], 0x2DC8, 4)])
    strip('v3frag', [one(P['st_s3_k46'], v, 4) for v in FIRE for _ in range(8)])   # ステージ3 の天井から落ちる物のかけら（$82:BF04。同じ表を 1 コマ 8 f）
    #  人（16×16 px、語 1 つずつ 1 コマ。検証 393 章、試作 432）：歩兵 4A（副番号 0・2）と 62 は、組の ＋20 の歩く表と ＋22 の撃つ表（$83:AC4F・AC57、AC61・AC69、C2CC・C2DC）。
    #   歩く人 48（副番号 0・2・4）は始めの語 $83:AB3B と台本 $83:AB45・AB7B・AB97 の語、吹き飛ぶ人（副番号 8）は 2B20 と 2B28。場面 10 の機雷は語 2DEC、うさぎ（種類 5A）は座った 2DE0 と跳んだ 2DE2。場面 7 の発射場から逃げる人は表 $83:9608 の語
    for name, st, words in (('v3inf0', 'st_s3_k46', (0x2B0A, 0x2B0C, 0x2B0E, 0x2B0C, 0x2B20, 0x2B2A, 0x2B4E, 0x2B44)), ('v3inf2', 'st_s3_k46', (0x2B48, 0x2B4A, 0x2B4C, 0x2B4A, 0x2B46)),
                            ('v12inf', 'st_sc12_play', (0x2900, 0x2902, 0x2904, 0x2906, 0x2920, 0x2922)), ('v3man0', 'st_s3_k46', (0x2B60, 0x2B62, 0x2B64, 0x2B66)), ('v3man2', 'st_s3_k46', (0x2B40, 0x2B42, 0x2B26)),
                            ('v3man4', 'st_s3_k46', (0x2B20, 0x2B0A, 0x2B0C, 0x2B0E)), ('v3blow', 'st_s3_k46', (0x2B20, 0x2B28)), ('v7man', 'st_sc07_silo', (0x21AA, 0x21AC, 0x21AE)), ('v10mine', 'st_sc10_mid', (0x2DEC,)), ('v10hop', 'st_sc10_mid', (0x2DE0, 0x2DE2))):
        if st not in P: e.load(open(os.path.join(ROOT, 'romdata', 'states', st + '.bin'), 'rb').read()); P[st] = parse2(e.save())
        strip(name, [one(P[st], v ^ (0x4000 if name in RIGHT else 0)) for v in words])
    #  場面 13 の燃える火（$82:D8B8。語の表 $83:C504・置き場の表 $83:C530）：[語, 横, 縦, 8 px の駒の数]。1 コマ 48×48 px、まん中が物の位置
    fire = []
    for q in ([(0x3566, 4, -16, 2), (0x3546, -12, -16, 2), (0x3568, -8, 0, 2)], [(0x3544, -1, -13, 2), (0x3564, -8, 0, 2)], [(0x354A, 4, -16, 2), (0x3548, -12, -16, 2), (0x356A, -8, 0, 2)], [(0x354C, -12, -16, 4)]):
        g = Image.new('RGBA', (48, 48)); [g.alpha_composite(one(P['st_sc13_play'], v, n), (24 + x, 24 + y)) for v, x, y, n in q]; fire.append(g)
    strip('v13fire', fire)
    #  天井から落ちる物（$82:BEB8）と、丸い部屋の発射機（$82:C49D。向き 16 の語の表 $83:AEE2、上から右回り）。どちらも 32×32 px の 1 枚（検証 392.1）
    strip('v3drop', [one(P['st_s3_k46'], 0x2B6C, 4)]); T = struct.unpack_from('<16H', open(ROM['v'], 'rb').read(), 0x1AEE2)
    e.load(open(os.path.join(ROOT, 'romdata', 'states', 'st_s3_room.bin'), 'rb').read()); Q = parse2(e.save()); strip('v3laun_dir', [one(Q, T[(8 - i) % 16], 4) for i in range(16)])
    #  光の段で発射機の口に育つ玉（$82:C460。検証 504.2）：大きさ 6 つ（表 $83:AF02、駒の大きさ $83:AF0E）× 時計の 2 f ごとの色と返し 4 つ（表 $83:AF1A）を、32×32 のコマで大きさの順に
    r = open(ROM['v'], 'rb').read(); T, Z, C = (struct.unpack_from('<%dH' % n, r, 3 * 0x8000 + a) for a, n in ((0x2F02, 6), (0x2F0E, 6), (0x2F1A, 4))); ball = []
    for t, z in zip(T, Z):
        for c in C: n = 2 if z & 1 else 4; im = Image.new('RGBA', (32, 32)); im.paste(one(Q, t | c, n), (16 - 4 * n, 16 - 4 * n)); ball.append(im)
    strip('v3ball', ball)
    #  場面 14 の部品（$82:DAD7。検証 504.2）：16 向き（表 $83:C7AC、0 が真上で時計回り）。絵は、部品が出てから VRAM に入る
    T = struct.unpack_from('<16H', r, 3 * 0x8000 + 0x47AC); e.load(open(os.path.join(ROOT, 'romdata', 'states', 'st_sc14_play.bin'), 'rb').read()); [e.step([]) for _ in range(400)]; Q = parse2(e.save()); strip('v14part_dir', [one(Q, T[(8 - i) % 16]) for i in range(16)])
    T = struct.unpack_from('<16H', open(ROM['v'], 'rb').read(), 3 * 0x8000 + (0xA88A & 0x7FFF))   # 場面 8 の砲の砲身（$82:BAE4、試作 528）：16 向き、0 が真上で時計回り。場面の始めは暗いので、色が明るくなるまで進める
    e.load(open(os.path.join(ROOT, 'romdata', 'states', 'st_sc08_play.bin'), 'rb').read()); [e.step([]) for _ in range(150)]; Q = parse2(e.save()); strip('v8bar_dir', [one(Q, T[(8 - i) % 16]) for i in range(16)]); strip('v8cloud', [cloud7(Q)])
    #  場面 8 の、外れて落ちる部品（$82:BC0D。表 $82:A840 の語 2 つを、(−16, −16) と (−16, ＋16) から 32×32 px ずつ。検証 520.2）
    im = Image.new('RGBA', (64, 64)); [im.paste(one(Q, v, 4), (16, y)) for v, y in ((0x3D48, 0), (0x3D4C, 32))]; strip('v8drop', [im])
    #  箱の中身（$82:E0FC：語は表 $83:CDD9 と、武器 0x30A6。時計の 4 f ごとに色の組を替える。試作 427）
    [strip('vit' + k, [one(P['st_s3_k46'], v ^ c) for c in (0, 0x200) for _ in range(4)]) for k, v in (('H', 0x3084), ('P', 0x3086), ('W', 0x30A6))]
    #  場面 4 の大型機の腕（$82:C623・C641）：飛ぶ間は組 $83:B054（前に取った絵 oam_boss_arm0。爪の語 0x2DCC）、待つ・戻る間は $83:B044（爪の語 0x2DEC）。違うのは爪の 2 枚だけなので、そこを替えて作る
    e.load(open(os.path.join(ROOT, 'romdata', 'states', 'st_s4_at_1304_920.bin'), 'rb').read()); Q = parse2(e.save()); im = Image.open(os.path.join(ROOT, 'sprites', 'scene4', 'oam_boss_arm0.png')).convert('RGBA')
    for v, y in ((0x6DCC, 65), (0xEDCC, 81)):
        a = one(Q, v); im.paste((0, 0, 0, 0), (64, y, 80, y + 16), a.split()[3])
    for v, y in ((0x6DEC, 65), (0xEDEC, 81)): im.alpha_composite(one(Q, v), (64, y))
    im.save(os.path.join(ROOT, 'sprites', 'scene4', 'oam_boss_arm1.png'))
    #  場面 7 の飛ぶ機体。2 種類とも、組の部品（語・左上の点・大きさ）を 1 枚に並べる
    #   種類 34（$82:B7E3）：胴の点は $83:A01E（語 $83:A04A）、撃ち落とされると $83:A02E。爆弾は残りの数だけ（語 $83:A05A、点 $83:A03E）。コマは、落とした数 0〜3 と、撃ち落とされた形の 0〜3
    #   画面の上下・時間の表で出る機体（$82:B880）：語 $83:A45A、点 $83:A24B
    Q = P['st_sc07_silo'] if 'st_sc07_silo' in P else P['st_sc07_11']
    def parts(n, ps):
        im = Image.new('RGBA', (n, n))
        for v, x, y, k in ps: im.alpha_composite(one(Q, v, k), (n // 2 + x, n // 2 + y))
        return im
    body = lambda ys: [(v, x, y, k) for (v, x, k), y in zip(((0x2D08, -39, 4), (0x2D0C, -7, 2), (0x2D0C, 9, 2), (0x2D0E, 25, 2)), ys)]; bombs = [(0x2D2C, x, -4, 2) for x in (14, 2, -10)]
    strip('v7fly', [parts(84, body(ys) + bombs[n:]) for ys in ((-16, -12, -12, -13), (-12, -10, -12, -15)) for n in range(4)])
    strip('v7jet', [parts(64, [(0x2D84, 0, -16, 4), (0x2D80, -32, -16, 4)])])
    own(e); mechjet(e); packjet(e); jet(e); silo(e); ace_fall(e); snow9(e); sky7(e); room15(e); sky6(e); esc8(e); rock6(e); groups(); balls(); bits(e); boss2(e); worm10(e); turns(e); show16(e)
