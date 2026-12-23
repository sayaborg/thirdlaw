"""レイノス2：狙う向きに銃・腕が回り、脚が胴に対して動く機体の絵を、胴・脚・回る部品（銃と腕）に分けて取り出す（検証 484.1・485.4・487.1・488。実）。
  python3 romtools/leynos2_split_art.py [名前 …] -> assets/original/sprites/leynos2/obj/<名前><部品>.png と split.json（一度に動かすのは 1 つだけ：split.json を読んで書き足す）
絵はどれも右向きで、透明を足して、絵のまん中が置く所。体と脚は足もと（FREE は物の位置）、回る部品は回す軸（同じ軸で一緒に回る物は 1 枚に重ねる）。
部品：body 胴（脚の無い機体は体の全部）／arm・arm2 回る部品／地面の脚は 奥 f・手前 n の、胴より前へ出た a と後ろへ引いた b（fa・na、fb・nb。立った時の足もとが置く所。脚が 2 枚の機体は 1 組だけ）／
  前かがみ（滑る・しゃがむ）は胴 low と脚 fl・nl／宙の姿は、胴と脚を重ねた 1 枚ずつ（up・dn／hov・go・br／f0〜f4・fu）。
split.json：名前 → [arm の軸, arm2 の軸]（置く所から、右・下が＋ px）。page.html の表 ARMED の値。
脚の無い行の体は、いちばん長く出ていた部品の並び。元の位置（物の位置）は、写っている f の全部の中央値"""
import sys, os, json, struct, gzip; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE]
import numpy as np
from PIL import Image
from saturn_emu import Sat
from leynos2_vdp1 import parse, tex
from leynos2_sprites import quads, ramof, objects
OUT = os.path.join(HERE, '../assets/original/sprites/leynos2/obj/'); SV = os.path.join(HERE, '../assets/original/romdata/states/leynos2/%s%s.st.gz')
state = lambda n: gzip.open(next(p for p in (SV % (d, n) for d in ('', 'rest_20261212/')) if os.path.exists(p))).read()
FOOT, FREE = 'foot', 'free'   # 体を置く元：足もと・物の位置
S24, S32, S40, TOR, S34, S43 = (24, 24), (32, 32), (40, 40), (40, 32), (24, 32), (40, 32)
# 脚が 2 枚の機体（検証 488.1）：[ふだん, 上がる up, 落ちる dn] の順に、奥・手前の [番地, 大きさ, 胴のまん中から脚の絵のまん中まで（右向き）]。胴は T（大きさ None：描く命令のまま）
def two(T, stand, up, dn, **more): f, n = stand; return dict(body=[[T, None, (0, 0)]], fa=[f], na=[n], up=[up[0], [T, None, (0, 0)], up[1]], dn=[dn[0], [T, None, (0, 0)], dn[1]], **more)
# 腰と脚が 3 枚の機体（検証 488.2）：絵の並びは胴 1 の番地 T から同じ間で並ぶ（R21・試合 4・5 人目・R25・R26・R32 で確かめた）。hov 浮く・go 横へ速める・br 遅くするか落ちる：宙では脚が 1 枚
def three(T):
    B, W, L = [T, TOR, (0, 0)], [T + 0xF00, S24, (1, 11)], T + 0x2400; F = [T + 0x500, TOR, (0, 0)]; f, n = (5, 14), (0, 16)
    return dict(body=[W, B], fa=[[L, S32, f]], fb=[[L + 0x400, S32, f]], na=[[L + 0xC00, S32, n]], nb=[[L + 0x1000, S32, n]], low=[[T + 0xF00, S24, (0, 11)], F], fl=[[L + 0x800, S32, (4, 14)]], nl=[[L + 0x1400, S32, (-3, 16)]],
                hov=[[T + 0x19C0, S32, (3, 20)], B], go=[[T + 0x1380, S40, (0, 19)], F], br=[[T + 0x1DC0, S40, (5, 18)], F])
R1P = two(0x25820, [[0x26420, S24, (2, 13)], [0x26BA0, S24, (-6, 15)]], [[0x26660, S24, (2, 12)], [0x26DE0, S24, (-7, 15)]], [[0x268A0, (32, 24), (6, 7)], [0x27020, (32, 24), (-3, 16)]])
# 試合の 1 人目と R14。R14 が飛ぶ間は、向きに対する横の速さで 5 組（f0〜f4。後ろへ 2 px／f 以上・1 以上・その間・前へ 1 以上・2 以上）と、横にほぼ止まったまま上へ進む fu（検証 489.3）
D1P = two(0x24660, [[0x25F60, S24, (7, 14)], [0x26620, S24, (-3, 16)]], [[0x261A0, S24, (5, 13)], [0x26860, S24, (-5, 15)]], [[0x263E0, S24, (13, 10)], [0x26AA0, S24, (4, 16)]])
R14P = dict(D1P, **{'f' + i: [[a, S24, p], [T, TOR, (0, 0)], [b, S24, q]] for i, T, a, p, b, q in [('0', 0x24660, 0x26CE0, (15, 6), 0x26F20, (8, 13)), ('1', 0x24660, 0x27160, (13, 11), 0x273A0, (1, 14)), ('2', 0x24660, 0x261A0, (5, 13), 0x26860, (-5, 15)),
            ('u', 0x24660, 0x275E0, (1, 13), 0x27820, (-8, 15)), ('3', 0x25560, 0x275E0, (1, 12), 0x27820, (-9, 14)), ('4', 0x25A60, 0x27A60, (-5, 11), 0x27CA0, (-13, 11))]})
def r2p(T, f, n): return two(T, [[f, S32, (9, 15)], [n, S32, (-1, 16)]], [[f + 0x400, S34, (8, 15)], [n + 0x400, S34, (0, 17)]], [[f + 0x700, S43, (14, 12)], [n + 0x700, S43, (5, 19)]])
R9P = two(0x2CF20, [[0x318A0, S24, (9, 16)], [0x31660, S24, (-2, 18)]], [[0x31D20, S24, (7, 16)], [0x31AE0, S24, (-3, 19)]], [[0x32260, (32, 24), (15, 13)], [0x31F60, (32, 24), (2, 19)]])
W24 = (32, 24)   # R9 が浮く間も同じ 5 組（検証 490.1）。胴も 5 種類
R9P.update({'f%d' % i: [[a, w, p], [T, (48, 40), t], [b, x, q]] for i, (T, t, a, w, p, b, x, q) in enumerate([(0x30EE0, (-5, 0), 0x338E0, W24, (10, 17), 0x335E0, W24, (7, 24)), (0x30760, (0, -1), 0x333A0, S24, (10, 20), 0x33160, S24, (1, 24)), (0x2CF20, (0, 0), 0x31D20, S24, (9, 21), 0x31AE0, S24, (-5, 25)),
            (0x2F860, (3, 1), 0x32860, W24, (8, 21), 0x32560, W24, (-8, 24)), (0x2FFE0, (6, 2), 0x32E60, W24, (5, 22), 0x32B60, W24, (-10, 22))])}); del R9P['up']
# 名前: [任務, 状態, 進める f, 色, 胴の絵, 回る部品の一覧 [胴のまん中から軸まで（右向き）, [絵の番地, 軸（絵の左上から）]（奥から）…], 元, 姿の絵]。軸は検証 484.1・485.4・487.1。r14：型 0（茶）・r14w：型 1（灰）は色の組が違う
ROW = {'r1': [1, 'l2_run_m1_12000', 150, 0x2380, [0x25820], [[(-4.8, -2.5), [0x27320, (9.2, 8.3)]]], FOOT, R1P],
       'r1b': [4, 'l2_m4_r4b', 60, 0x23C0, [0x25820], [[(4, 1), [0x277A0, (16, 12)]]], FOOT, R1P],   # 腕は回らない
       'r2': [4, 'l2_run_m4_12000', 90, 0x2340, [0x280A0], [[(2, -6), [0x2AAA0, (13, 7)]]], FOOT, r2p(0x280A0, 0x292A0, 0x29EA0)],
       'r5': [1, 'l2_run_m1_12000', 60, 0x2340, [0x280A0], [[(32.3, -3.8), [0x28FA0, (8.1, 8.3)]]], FREE, {}],
       'r6': [2, 'l2_m2_base', 90, 0x2540, [0x30980], [[(3.5, -5.4), [0x30FA0, (13.3, 5.5)]]], FREE, {}],
       'r9': [3, 'l2_d3go', 150, 0x2580, [0x2CF20], [[(0.4, -4.8), [0x33BE0, (17.3, 7.1)]]], FOOT, R9P],
       'r14': [5, 'l2_run_m5_3000', 150, 0x2300, [0x24660], [[(3, -4), [0x27EE0, (12, 8)]]], FOOT, R14P],
       'r14w': [5, 'l2_boss_m5_go', 60, 0x2340, [0x24660], [[(3, -4), [0x27EE0, (12, 8)]]], FOOT, R14P],
       'r21': [6, 'l2_m6_37a4_go', 300, 0x2500, [0x34440, 0x34940], [[(0.5, 3.5), [0x38940, (8.5, 7.5)], [0x38DC0, (3, -1.5)]], [(1, 1), [0x38E80, (11, 6.5)]]], FOOT, three(0x34440)],
       'r25': [6, 'l2_run_m6_1500', 100, None, [0x58500], [[(0, 3), [0x5BE40, (17, 6)], [0x5BC00, (8, 8)]]], FOOT, three(0x58000)],
       'r26': [4, 'l2_run_m1_12000', 150, None, [0x58000], [[(0, 4), [0x5BE40, (17, 6)], [0x5BC00, (8, 8)]]], FOOT, three(0x58000)],
       'r32': [6, 'l2_play_m6_3000', 100, None, [0x5C5E0], [[(0, 4), [0x60040, (17, 7)], [0x5FCE0, (8, 9)]]], FOOT, three(0x5C0E0)],
       'd1': [3, 'l2_d1go', 150, 0x2300, [0x24660], [[(7, 0), [0x290E0, (16, 12)]]], FOOT, D1P],   # 腕は回らない
       'd2': [3, 'l2_d2go', 150, 0x2340, [0x299E0], [[(2.6, -6.6), [0x2C3E0, (14.5, 6.2)]]], FOOT, r2p(0x299E0, 0x2ABE0, 0x2B7E0)],
       'd4': [3, 'l2_d4go', 150, 0x2380, [0x355E0, 0x35AE0], [[(0, 2), [0x39420, (11, 1)], [0x391E0, (9, 8)]]], FOOT, three(0x355E0)],
       'd5': [3, 'l2_d5go', 150, 0x2400, [0x398C0, 0x39DC0], [[(0, 4), [0x3D700, (10, 2)], [0x3D4C0, (8, 8)]]], FOOT, three(0x398C0)]}
C = 100; H = 0x100000; J = {}; e = Sat(); e.run(2)
def cut(im, at, name):   # 画布のまん中から at の点が、絵のまん中になるように切る
    x, y = round(C + at[0]), round(C + at[1]); a, b, c, d = im.getbbox(); w, h = max(x - a, c - x), max(y - b, d - y); im.crop((x - w, y - h, x + w, y + h)).save(OUT + name + '.png')
def canvas(ts):   # [絵, まん中の置き場] を重ねる
    G = Image.new('RGBA', (2 * C, 2 * C)); [G.alpha_composite(t, (round(C + x - t.width / 2), round(C + y - t.height / 2))) for t, (x, y) in ts]; return G
for name, (m, st, n, col, body, guns, base, pose) in ROW.items():
    if sys.argv[1:] and name not in sys.argv[1:]: continue
    GS = [q[0] for _, *g in guns for q in g]; seen = {}; keep = {}; off = []; e.load(state(st))
    for f in range(n):
        e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC); e.step(['START'] if e.peek16(0x06018A58) & 0x200 and f % 20 < 10 else [])   # 自機の耐久を満たんに保ち、会話は送る
        if f % 3: continue
        b = e.save(); v1, _, cr = parse(b); ram = ramof(b); L = lambda a: struct.unpack('>i', ram[H + a:H + a + 4])[0]; z = struct.unpack('>H', ram[H + 0x18A14:H + 0x18A16])[0] / 256
        c0 = [L(0x18960 + 0x9C + 4 * k) / 16 + 1024 - L(0x2F954 + 4 * k) / 16 for k in (0, 1)]; Q = [(c, np.array(q), np.array(q).mean(0)) for c, q, _ in quads(v1)]; ob = [np.array([160 + z * (c0[0] + x), 112 + z * (c0[1] + y)]) for _, _, x, y in objects(ram, m)]
        for c, _, _ in Q:
            if c['src'] in GS and c['src'] not in keep: keep[c['src']] = Image.fromarray(tex(v1, cr, dict(c, flip=0)))
        for i, (c, q, mid) in enumerate(Q):
            if c['src'] not in body or (col and c['colr'] != col) or not ob: continue
            o = min(ob, key=lambda p: np.abs(p - mid).sum())
            if np.abs(o - mid).sum() > 50: continue
            right = 1 if q[1][0] > q[0][0] else -1; near = {}
            for k in range(max(0, i - 6), min(len(Q), i + 7)):   # 同じ色の組で、すぐ近くの、回っていない命令＝同じ体の部品
                ck, qk, mk = Q[k]; d = np.abs(mk - mid).max()
                if ck['colr'] == c['colr'] and d < 32 * z and ck['src'] not in GS + body and qk[0][1] == qk[1][1] and (ck['src'] not in near or d < near[ck['src']][1]): near[ck['src']] = (k, d)
            off.append([right * (o[0] - mid[0]) / z, (o[1] - mid[1]) / z]); ks = sorted([i] + [k for k, _ in near.values()])
            key = tuple((Q[k][0]['src'], *np.round((Q[k][2] - mid) / z * [right, 1]).astype(int).tolist()) for k in ks)
            g = seen.setdefault(key, [0, [(Image.fromarray(tex(v1, cr, dict(Q[k][0], flip=0))), (Q[k][2] - mid) / z * [right, 1], (Q[k][1][1][0] > Q[k][1][0][0]) == (right > 0)) for k in ks], v1, cr, c]); g[0] += 1
    if not seen or len(keep) < len(GS): print(name, 'なし', not seen, [hex(k) for k in keep]); continue
    key, (cnt, parts, v1, cr, c) = max(seen.items(), key=lambda q: q[1][0]); o = np.median(off, 0)   # 画布のまん中＝胴のまん中
    draw = lambda L: canvas([(Image.fromarray(tex(v1, cr, dict(c, src=a, flip=0, **(dict(w=wh[0], h=wh[1]) if wh else {})))), p) for a, wh, p in L])
    ims = {k: draw(L) for k, L in pose.items()} or {'body': canvas([(t if same else t.transpose(Image.FLIP_LEFT_RIGHT), p) for t, p, same in parts])}
    low = max(ims[k].getbbox()[3] for k in (('fa', 'na') if pose else ('body',))) - C; org = [round(o[0]), low if base == FOOT else round(o[1])]
    for k, im in ims.items(): cut(im, org, name + k)
    for i, (_, *g) in enumerate(guns): cut(canvas([(keep[s], (keep[s].width / 2 - a[0], keep[s].height / 2 - a[1])) for s, a in g]), (0, 0), name + 'arm' + '2' * i)
    J[name] = [[round(at[0] - org[0]), round(at[1] - org[1])] for at, *_ in guns]
    print(name, '色', hex(c['colr']), '部品', [hex(k[0]) for k in key], '出ていた数', cnt, '/', len(off), '物は胴のまん中から', np.round(o, 1).tolist(), '散らばり', np.round(np.std(off, 0), 1).tolist(), '足もと', low, J[name])
P = OUT + 'split.json'; old = json.load(open(P)) if os.path.exists(P) else {}; json.dump({k: v for k in ROW for v in [J.get(k, old.get(k))] if v}, open(P, 'w'))   # 名前を選んだ時は、ほかの行を残す
