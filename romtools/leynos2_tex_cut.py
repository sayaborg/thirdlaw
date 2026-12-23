"""レイノス2：小さい物と補給部隊の車の絵を、スプライトの命令からそのまま取り出す（拡大も回しもしていない元の絵）。
  python3 romtools/leynos2_tex_cut.py -> assets/original/sprites/leynos2/obj/*.png と pos.json
物とスプライトの命令の結びつけ：物の表の相対位置 (x, y) と画面の位置は 157 ＋ 1.25 × (x, y)（任務 4 の状態で、同じ絵の命令がいつもこの位置にあることを確かめた。
  誘導弾 $06036454〜 は 0x73380（大きい 2 種類は 0x733C0・0x73420）、緑の艇の爆弾 $060A0158〜 は落ちる間 0x25620・地雷 0x257A0、灰の艇の爆弾 $060A0464〜 は 0x255E0（飛んでいる爆弾の処理を書きかえて確かめた））。
補給部隊の車は、色の組 0x49 が車だけなので、その命令を近いものどうしで分ける（左から：しんがり・小さい車 3 台・大きい車・先頭）。pos.json は物の位置からの絵の左上 [横, 縦]（px）。"""
import sys, os, json; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from PIL import Image
from saturn_emu import Sat
from leynos2_vdp1 import parse, tex
from leynos2_sprites import quads, clusters, draw
OT = 0x06018824; P = OT + 360; S, K = 1.1875, 1.25; OUT = os.path.join(HERE, '../assets/original/sprites/leynos2/obj/'); os.makedirs(OUT, exist_ok=True)
SRC = {0x73380: 'msl', 0x25620: 'r4b', 0x257A0: 'mine'}
s16 = lambda v: v - 65536 if v & 32768 else v; pos = {}
e = Sat(); e.run(2)
obj = lambda n: (e.peek16(OT + 120 * n + 4) << 16 | e.peek16(OT + 120 * n + 6), *((s16(e.peek16(OT + 120 * n + k)) - s16(e.peek16(P + k))) / 16 for k in (0x20, 0x22)))
def frames(st, n):
    e.load(open('/home/claude/rom/saturn_save/' + st + '.st', 'rb').read())
    for f in range(n):
        e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC)   # 自機の耐久力を保つ
        e.step(['START'] if e.peek16(0x06018A58) & 0x200 and f % 20 < 10 else []); yield f
def save(name, c, v1, cr):
    im = Image.fromarray(tex(v1, cr, dict(c, flip=0))); im.save(OUT + name + '.png'); pos[name] = [-im.width // 2, -im.height // 2]; print(name, im.size)
for f in frames('l2_m4_escort', 400):
    if f % 5: continue
    v1, v2, cr = parse(e.save()); q = quads(v1)
    for c, _, _ in q:
        if c['colr'] >> 7 == 0x4B and SRC.get(c['src']) not in pos and c['src'] in SRC: save(SRC[c['src']], c, v1, cr)
    if f == 100:
        g = sorted(clusters([t for t in q if t[0]['colr'] >> 7 == 0x49], 6), key=lambda g: min(t[2][0] for t in g)); assert len(g) == 6
        for name, n, t in (('carRear', 13, g[0]), ('car', 14, g[1]), ('carBig', 17, g[4]), ('carLead', 18, g[5])):
            im = draw(t, v1, cr, S); b = im.getbbox(); im = im.crop(b); im.save(OUT + name + '.png'); x0 = min(u[2][0] for u in t)
            pos[name] = [round((x0 - 157 - K * obj(n)[1]) / S) - 1 + b[0], -im.height]; print(name, im.size, pos[name])   # 足もと（地面）に下の端を合わせる
new = None
for f in frames('l2_m4_r4b', 60):
    if new is None:
        for n in range(113, 254):
            if obj(n)[0] == 0x060A01B4 and abs(obj(n)[1]) < 100:
                new = n
                for i, b in enumerate((6, 0x0A, 4, 0x64)): e.poke8(OT + 120 * n + 4 + i, b)
                break
v1, v2, cr = parse(e.save()); x, y = obj(new)[1:]
c = next(c for c, _, b in quads(v1) if c['src'] == 0x255E0 and abs((b[0] + b[2]) / 2 - 157 - K * x) < 8); save('r3b', c, v1, cr)
# 任務 1 の最後の敵（$060A4924。4 本脚の巨大な機体。物 108＝本体、109〜112＝部品）：色の組 0x4A だけで描かれる 17 枚。奥から a（奥の脚）→ 頭の砲・尾の砲 → b → 背の砲 → 誘導弾の箱 → c（手前の脚と胴）の順。
#  砲は回していない元の絵で、pos は回す軸（部品の物の位置）からの左上。ほかは本体の位置から。歩く間も絵の並びは変わらない（600 f 見た。胴が 5〜8 px 沈むだけ）
for f in frames('l2_boss_m1_go', 681): pass
v1, v2, cr = parse(e.save()); q = [t for t in quads(v1) if t[0]['colr'] >> 7 == 0x4A]
for name, srcs in dict(r11a=[0x2C2A0, 0x2ECA0], r11b=[0x2A5A0, 0x29220, 0x2A6A0, 0x38560, 0x31320, 0x31C20], r11rack=[0x4A6E0], r11c=[0x326A0, 0x34D20, 0x3D7E0, 0x42460, 0x45D60]).items():
    t = [u for u in q if u[0]['src'] in srcs]; assert len(t) == len(srcs); im = draw(t, v1, cr, K); im.save(OUT + name + '.png')
    pos[name] = [round((min(u[2][k] for u in t) - 157 - K * obj(108)[k + 1]) / K) - 1 for k in (0, 1)]; print(name, im.size, pos[name])
for name, src, n in (('r11head', 0x47960, 109), ('r11gat', 0x50CA0, 110), ('r11tail', 0x504A0, 111)):
    c, p, _ = next(u for u in q if u[0]['src'] == src); x, y = (157 + K * v for v in obj(n)[1:]); ux, uy, vx, vy = p[1][0] - p[0][0], p[1][1] - p[0][1], p[3][0] - p[0][0], p[3][1] - p[0][1]; D = ux * vy - uy * vx; X, Y = x - p[0][0], y - p[0][1]
    save(name, c, v1, cr); pos[name] = [-round((X * vy - Y * vx) / D * c['w']), -round((ux * Y - uy * X) / D * c['h'])]; print('  軸から', pos[name])
    # 同じ所に出る別の絵（どれも始めから絵のメモリにある）：背の砲の回る絵の続き 3 枚（$060A6684・$060A6710 の絵の台本の順）と、壊れたあとの絵 X（背の砲・尾の砲。左上は壊れた時の絵の位置から）
    for k, s, wh, at in {'r11gat': (('1', 0x51F60, None, None), ('2', 0x53220, None, None), ('3', 0x544E0, None, None), ('X', 0x557A0, (96, 40), (-17, -18))), 'r11tail': (('X', 0x508A0, (64, 16), (-54, -5)),)}.get(name, ()):
        save(name + k, dict(c, src=s, **(dict(w=wh[0], h=wh[1]) if wh else {})), v1, cr); pos[name + k] = list(at or pos[name])
c = next(u[0] for u in q if u[0]['src'] == 0x4A6E0); save('r11rackX', dict(c, src=0x4D7A0, w=120, h=96), v1, cr); pos['r11rackX'] = [-154, -252]   # 誘導弾の箱の壊れたあと（左上は本体から）
# 任務 2 の落石（$060A9838）：小さい岩（大きさ 5・6・7）は 1 枚ずつ、大きさ 0〜4 は「割れて出る岩」の並びのまま小さい岩を重ねた物（どの大きさも、この 3 枚を拡大せずに回して描く。実）。画面の外の岩を自機の近くへ運んで取る
ROCK = {0x38A00: 'rock5', 0x39000: 'rock6', 0x38D00: 'rock7'}; pk = lambda a, v: (e.poke8(a, v >> 8 & 255), e.poke8(a + 1, v & 255))
e.load(open('/home/claude/rom/saturn_save/l2_run_m2_1500.st', 'rb').read())
for f in range(40):
    pk(0x060189A8, 700)
    for n in range(81, 113):
        o = OT + 120 * n
        if obj(n)[0] == 0x060A9668: pk(o + 0x20, s16(e.peek16(P + 0x20)) + (n % 4 * 50 - 90) * 16); pk(o + 0x22, s16(e.peek16(P + 0x22)) - 960)
    e.step([])
    if f % 4 == 3 and any(v not in pos for v in ROCK.values()):
        v1, v2, cr = parse(e.save())
        for c, _, _ in quads(v1):
            if c['src'] in ROCK and ROCK[c['src']] not in pos and c['colr'] == 0x25C0: save(ROCK[c['src']], c, v1, cr)
# 任務 3 の 4 人目が投げる物（$060A7674）：384 f 目に飛んでいる
for f in frames('l2_duel_m3_r4', 385): pass
v1, v2, cr = parse(e.save()); c = next(c for c, _, _ in quads(v1) if c['src'] == 0x396C0); save('d4t', c, v1, cr)
# 4 人目の頭の上に浮く砲（$060342B8）：同じ絵 2 枚が別々に回る。軸は球のまん中（絵の左上から 8, 8 px。回った時の絵の位置から）
c = next(c for c, _, _ in quads(v1) if c['src'] == 0x24480); save('d4hov', c, v1, cr); pos['d4hov'] = [-8, -8]
# 任務 2 の門（$060A4190。物 81）：砲身と本体の 2 枚。砲身は、会話 7 が出ている間に自機の方へ回る（$060A43A0。軸は物から (−78, −66) px）。軸の画面の点は、回る前と回った後の砲身の絵で動かない点。物の点はそこから決まる
import gzip, numpy as np
GATE, AXIS = (0x280A0, 0x292A0), (-78, -66); e.load(gzip.open(os.path.join(HERE, '../assets/original/romdata/states/leynos2/l2_m2_gate.st.gz')).read()); e.run(1); o = OT + 120 * 81; see = {}
for f in range(260):
    pk(0x060189A8, 700); pk(o + 0x20, s16(e.peek16(P + 0x20)) + 60 * 16); pk(o + 0x22, s16(e.peek16(P + 0x22))); e.step([])
    if f in (150, 259): v1, v2, cr = parse(e.save()); see[f] = {c['src']: (c, np.array(p, float)) for c, p, _ in quads(v1) if c['src'] in GATE}
way = lambda q: (q[1][0], np.array([(q[1][1] - q[1][0]) / q[0]['w'], (q[1][3] - q[1][0]) / q[0]['h']]).T)   # 絵の px → 画面の点：始めの点と、横・縦 1 px の向き
(p0, A), (p1, B) = way(see[150][GATE[0]]), way(see[259][GATE[0]]); u = np.linalg.solve(A - B, p1 - p0); save('gateGun', see[150][GATE[0]][0], v1, cr); pos['gateGun'] = [-round(q) for q in u]
b0, C = way(see[150][GATE[1]]); at = p0 + A @ u - np.array(AXIS) * np.abs(np.diag(A)); save('gateBody', see[150][GATE[1]][0], v1, cr); pos['gateBody'] = [-round(q) for q in np.linalg.solve(C, at - b0)]; print('  門：軸から', pos['gateGun'], '物から', pos['gateBody'])
# 任務 5・6 の大きい敵（$060A1CA8）：胴（奥から 3 枚）と、撃ち出す腕（2 枚）。腕は飛ぶ間・止まる間（$060A25A8）は胴を離れて 1 枚の絵として回る。
#  物の点の画面の位置：止まって回る腕（物 117）の 2 つの f で動かない点＝腕の物の点。胴の物（109）はそこからの差。胴に付いた腕も、物の点が軸。任務 5 は同じ絵を任務 5 の色の組で描く
BODY, ARM = (0x2EC20, 0x2BE40, 0x2CC40), (0x309A0, 0x31D80); see = {}
for f in frames('l2_run_m6_1500', 461):
    if f in (449, 460): v1, v2, cr = parse(e.save()); see[f] = [t for t in quads(v1) if t[0]['colr'] == 0x2580]
last = lambda q, s: [t for t in q if t[0]['src'] == s][-1]
(p0, A), (p1, B) = (way((c, np.array(p, float))) for c, p, _ in (last(see[f], ARM[1]) for f in (449, 460))); u = np.linalg.solve(A - B, p1 - p0); at = p0 + A @ u + K * (np.array(obj(109)[1:]) - obj(117)[1:]); print('  腕の軸（絵の中）', u)
flat = [t for t in see[460] if t[1][0][1] == t[1][1][1] and abs(t[2][0] - at[0]) < 200]; col = {6: cr}
e.load(gzip.open(os.path.join(HERE, '../assets/original/romdata/states/leynos2/l2_boss_m5_go.st.gz')).read()); e.run(1); col[5] = parse(e.save())[2]
for name, srcs in (('r16body', BODY), ('r16arm', ARM)):
    t = [last(flat, s) for s in srcs]
    for m, c5 in col.items():
        im = draw(t, v1, c5, K); im.save(OUT + name + str(m) + '.png'); pos[name + str(m)] = [round((min(q[2][k] for q in t) - at[k]) / K) for k in (0, 1)]; print(name, m, im.size, pos[name + str(m)])
# 任務 6 の止まった砲（$060A67D4。検証 483.1）：添え値 0〜4 で絵の記録（物の ＋28。$060A7450 から 14 バイトおき）が違う。砲身（物の点が軸）と、回らない台（0〜3 だけ。砲身の手前）。
#  物 97 を自機の右 90 px・上 50 px へ運び、絵の記録を書きかえて撮る。物の点の画面の位置は romtools/leynos2_origin.py の式（検証 28・296 章）。軸は、砲の向きのちがう f 5 つの中央の値
R19, BASE, o = (0x3C420, 0x3CA20, 0x3D140, 0x3D8C0, 0x3E640), 0x3AA60, OT + 120 * 97; long = lambda a: (e.peek16(a) << 16 | e.peek16(a + 2)) / 16
for k, src in enumerate(R19):
    e.load(open('/home/claude/rom/saturn_save/l2_m6_route1.st', 'rb').read()); see = {src: [], BASE: []}
    for f in range(41):
        pk(0x060189A8, 700); pk(o + 0x20, s16(e.peek16(P + 0x20)) + 90 * 16); pk(o + 0x22, s16(e.peek16(P + 0x22)) - 50 * 16); pk(o + 0x28, 0x060A); pk(o + 0x2A, 0x7450 + 14 * k); e.step([])
        if f % 8 or not f: continue
        v1, v2, cr = parse(e.save()); at = np.array([c + K * (long(a) + 1024 + d - long(b)) for c, a, b, d in zip((160, 112), (0x060189FC, 0x06018A00), (0x0602F954, 0x0602F958), obj(97)[1:])])
        for c, p, _ in quads(v1):
            if c['src'] in see: p0, A = way((c, np.array(p, float))); u = np.linalg.solve(A, at - p0); see[c['src']].append((abs(np.array(p).mean(0) - at).sum(), f, u, c))
    for s, name in ((src, 'r19g%d' % k), (BASE, 'r19base')):
        q = [min((g for g in see[s] if g[1] == f), key=lambda g: g[0]) for f in sorted({g[1] for g in see[s]})]
        if name in pos or not q or (s == BASE and k == 4): continue
        u = np.median([g[2] for g in q], 0); save(name, q[0][3], v1, cr); pos[name] = [-round(x) for x in u]; print('  物の点は絵の左上から', u, 'ばらつき', np.ptp([g[2] for g in q], 0))
# 誘導弾の大きい 2 種類（台本 $06036790：物の ＋0A が 1・2。プ。1 は任務 6・7 で飛ぶのを見た。実）
e.load(gzip.open(os.path.join(HERE, '../assets/original/romdata/states/leynos2/rest_20261212/l2_run_m6_3000.st.gz')).read()); e.run(1); v1, v2, cr = parse(e.save())
for name, src in (('msl1', 0x733C0), ('msl2', 0x73420)): save(name, dict(src=src, w=24, h=8, colr=0x25F0, pmod=0, flip=0), v1, cr)
json.dump(pos, open(OUT + 'pos.json', 'w'))
