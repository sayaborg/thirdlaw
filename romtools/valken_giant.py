#!/usr/bin/env python3
"""ヴァルケン場面 17 の最後の敵（巨人）の絵を取り出す。体は奥の面（BG2）、頭・腕・継ぎ目の玉・砲は物（OAM の色の組 4）、光線は色の組 6。
  出る所：assets/original/sprites/scene17/giant_*.png と、置き方の表 giant.json（絵の名前 → [左, 上]。物の位置からの px。体は、巨人の元（物 $82:DCCC）からの px）。
  体は画面の外の分が後から読みこまれるので、画面を上下に動かして、映っている行だけを集める。壊れた後の体は、変わった所だけを別の絵にする。
使い方：python3 -W ignore romtools/valken_giant.py。このあと python3 tools/add_vscene_art.py"""
import json, struct, sys
sys.path[:0] = ['romtools']
import numpy as np
from PIL import Image
from bg import bgmap
from emu import Emu
from snesgfx import blocks, obj_list, parse2, render2, CG_OFF

OUT = 'assets/original/sprites/scene17/giant_'; ROOT, ARM, LOCK, JOINT, FOOT, HEAD, GUN = 0x1578, 0x15B2, 0x15EC, 0x1626, 0x1660, 0x169A, 0x16D4
e = Emu('v'); S = open('assets/original/romdata/states/st_sc17_play.bin', 'rb').read()
r = lambda a: struct.unpack_from('<h', e.ram()[0x7E0000], a)[0]
def W(a, v): e.data.memory.assign(0x7E0000 + a, '<u2', v & 0xFFFF)
at = {}
def tick(keys=()): W(0x14D4, 400); e.step(list(keys))
def crop(name, im, x, y):
    b = im.getbbox(); im.crop(b).save(OUT + name + '.png'); at[name] = [b[0] - x, b[1] - y]; print(name, im.crop(b).size, at[name])

# ── 体（BG2）。返す絵の左上は、巨人の元から見て (0, -32)＝画面の送りが 0 の時の画面の左上
#  下の噴射は色の表を回して光らせているので、色の表は始めの 1 つ（CG）にそろえる
def still(st): i = st.index(blocks(st)['PPU']) + CG_OFF; return st[:i] + CG + st[i + 512:]
e.load(S); tick(); CG = blocks(e.save())['PPU'][CG_OFF:CG_OFF + 512]
def view(cg=still):   # 今の画面に映っている奥の面（224 行 × 256）。cg：色の表の決め方
    im = bgmap(cg(e.save()), 1)[0]; return im[(np.arange(224) + r(0x1C6) + 1) % im.shape[0]][:, (np.arange(256) + r(0x1C4)) % im.shape[1]]
def body(kill):
    e.load(S)
    for a in kill:
        W(a + 0xA, 0xFFFF)
        for _ in range(200): tick(['UP', 'LEFT'])
    for _ in range(200): tick(['UP', 'LEFT'])
    pic = np.zeros((600, 256, 4), np.uint8); got = np.zeros(600, bool)
    for _ in range(420):
        tick(['DOWN', 'LEFT']); cam = r(0x19CE)
        if cam % 8 and cam != 352: continue
        now = view()
        for y in range(224):
            if not got[cam + y]: pic[cam + y] = now[y]; got[cam + y] = True
        if cam == 352: break
    return pic[:576]
whole = body([]); im = Image.fromarray(whole); crop('body', im, 16, 32)
for name, kill in (('foot', [FOOT]), ('lock', [GUN, LOCK])):
    q = body(kill); d = np.any(q != whole, axis=2)
    ys, xs = np.flatnonzero(d.any(1)), np.flatnonzero(d.any(0)); box = (xs[0], ys[0], xs[-1] + 1, ys[-1] + 1); Image.fromarray(q).crop(box).save(OUT + name + '.png'); at[name] = [int(box[0]) - 16, int(box[1]) - 32]; print(name, box)

# 胸と足は、撃たれると自分の色（胸は 68〜6E 番、足は 71〜7F 番）だけを明るい色に替える（$82:DF07 → $80:FDF1。検証 568）。色の替わる所を、体の絵から切り分ける（chest・leg）。位置は、その部品の中心から。
#  送りを cam で止め、撃たれた数え ＋14 を書いた時と書かない時を比べる（$84 が 0 の間は胸は光らない）
for name, a, cam, (x, y) in (('chest', LOCK, 40, (152, 112)), ('leg', FOOT, 352, (192, 360))):
    V = []
    for hit in (0, 10):
        e.load(S)
        for _ in range(200): tick(['UP', 'LEFT'])
        while r(0x19CE) < cam: tick(['DOWN', 'LEFT'])
        for _ in range(40): W(0x84, 1); W(a + 0x14, hit); tick()
        V.append((r(0x19CE), view(), view(lambda st: st)))
    (top, p, a0), (t1, _, a1) = V; assert top == t1; crop(name, Image.fromarray(np.where(np.any(a0 != a1, axis=2)[..., None], p, 0).astype(np.uint8)), 16 + x, 32 + y - top)

# ── 物。base：巨人の元を置く画面の点、arm：動く腕を置く点。撮らない物は、画面の右の外（横 256〜511）か左の外へ置く。put：毎フレームの書きこみ
def objs(base, arm, put=lambda: None, n=4, pre=S, pal=4):
    e.load(pre)
    for _ in range(n):
        W(ROOT + 0x22, base[0]); W(ROOT + 0x26, base[1]); W(ARM + 0x22, arm[0]); W(ARM + 0x26, arm[1]); W(0x14EC, 0x1F0); put(); tick()
    return Image.fromarray(render2(parse2(e.save()), 3, 0x4000, sel=lambda q: q['pal'] == pal and q['y'] < 224))
def one(name, a, box, *q, **k):   # a：物の番地、box：物の位置のまわりで切り取る四角 [左, 上, 右, 下]
    im = objs(*q, **k); x, y = r(a + 0x22), r(a + 0x26); X, Y = max(0, x + box[0]), max(0, y + box[1]); crop(name, im.crop((X, Y, min(256, x + box[2]), min(224, y + box[3]))), x - X, y - Y)
off = (130, 0); away = (304, 80)
for k in range(8):   # 腕の傾き 8 段（＋30。$83:CABE）。2 段目（壊れたあと）は 1 枚
    one('arm%d' % k, ARM, (-90, -60, 140, 60), off, (100, 110), lambda: (W(ARM + 0x30, k * 8 + 3), W(ARM + 0x2E, 90), W(ARM + 0x2C, 0)))
e.load(S); W(ARM + 0xA, 0xFFFF)
for _ in range(260): tick(['UP', 'LEFT'] if not r(0x1B7A) else ['B'] if _ % 16 < 3 else [])
one('arm_cut', ARM, (-90, -60, 140, 60), off, (100, 110), pre=e.save())
one('head', HEAD, (-60, -40, 60, 40), (-60, 60), away)
one('dome', GUN, (-60, -46, 40, 46), (-60, -140), (304, -100), pal=5)
for k in range(8): one('gun%d' % k, GUN, (-60, -46, 40, 46), (-60, -140), (304, -100), lambda: W(GUN + 0x2A, 128 + k * 16))   # 砲身：向き ＋2A（256 で 1 回り。128 が真下、192 が左）の 8 段
for k, y in enumerate((-4, 12, 52, 100, 132)): one('joint%d' % k, JOINT, (-24, -24, 24, 24), (-388, 100), (300, y))   # 継ぎ目の玉：巨人の元からの高さで 5 段（$83:CB3A）
# ── 頭の光線（$84:D451 → $82:E03A。色の組 6）：出口の玉 2 コマと、向き 16 通りの 1 節（16 px 四方。節の間は表 $83:CCE0・$83:CD00）。位置は節の真ん中
e.load(S)
for a in (GUN, LOCK):
    W(a + 0xA, 0xFFFF)
    for _ in range(200): tick(['LEFT'] if not r(0x1B7A) else ['B'] if _ % 16 < 3 else [])
while r(HEAD + 0x2E) != 4: tick(['LEFT'] if not r(0x1B7A) else ['B'] if r(0x19C2) % 16 < 3 else [])
beam = next(a for a in range(0x610, 0x1500, 0x3A) if r(a) & 0xFFFF == 0xD451); first = e.save()
for k, nm in ((0, 424), (1, 392)):   # 玉は 2 コマを 1 f ごとに替える（駒の名前で選ぶ）
    e.load(first); on = lambda q: q['name'] == nm and q['y'] < 224
    while True:
        tick(); P = parse2(e.save())
        if any(map(on, obj_list(P, 3))): break
    crop('glow%d' % k, Image.fromarray(render2(P, 3, 0x4000, sel=on)), r(beam + 0x22), r(beam + 0x26))
def bits(P, pal, names=None): return [q for q in obj_list(P, 3) if q['pal'] == pal and q['size'] == 16 and q['y'] < 200 and 0 < q['x'] < 240 and (names is None or q['name'] in names)]
for d in range(16):   # 色は 1 f おきに組 4（緑）と組 6（桃）を替える。緑の方を採る。cap：元の丸い端（先の端は逆の向きの物）、mid：間の節
    e.load(first); names = None
    for f in range(80):
        W(ROOT + 0x22, -60); W(ROOT + 0x26, 90); tick(); W(beam + 0x2A, d * 2); P = parse2(e.save())
        if f < 30: continue
        if names is None: q = bits(P, 6); names = [o['name'] for o in q] if len(q) > 2 else None; continue
        q = bits(P, 4, names)
        if len(q) > 2: break
    for nm, k in (('cap', 0), ('mid', 1)):
        if nm == 'cap' or d < 8: crop('%s%d' % (nm, d), Image.fromarray(render2(P, 3, 0x4000, sel=lambda o: o['i'] == q[k]['i'])), q[k]['x'] + 8, q[k]['y'] + 9)
json.dump(at, open(OUT[:-1] + '.json', 'w'), indent=0)
