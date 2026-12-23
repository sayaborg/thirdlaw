"""レイノス2：狙う向きに銃・腕が回る機体の絵を、体（胴と脚）と、回る部品（銃と腕）に分けて取り出す（検証 484.1・485.4。実）。
  python3 romtools/leynos2_split_art.py [名前 …] -> assets/original/sprites/leynos2/obj/<名前>body.png・<名前>arm.png と split.json
絵はどれも右向き。体の置く所の元は、足で立つ機体は足もと、ほかは物の位置。部品は回す軸（銃と腕は同じ軸で一緒に回るので 1 枚に重ねる）。
split.json：名前 → body・arm［元からの絵の左上］、at［元からの軸］px（右・下が＋）。前の 2 つは art.json の絵の名前、3 つとも page.html の表 LAYAT・ARMED の値。
体の絵には、両足の高さがいちばんそろった f を使う。元の位置は、写っている f の全部の中央値"""
import sys, os, json, struct, gzip; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE]
import numpy as np
from PIL import Image
from saturn_emu import Sat
from leynos2_vdp1 import parse, tex
from leynos2_sprites import quads, ramof, objects
OUT = os.path.join(HERE, '../assets/original/sprites/leynos2/obj/'); SV = os.path.join(HERE, '../assets/original/romdata/states/leynos2/%s%s.st.gz')
state = lambda n: gzip.open(next(p for p in (SV % (d, n) for d in ('', 'rest_20261212/')) if os.path.exists(p))).read()
FOOT, FREE = 'foot', 'free'   # 体を置く元：足もと・物の位置
# 名前: [任務, 状態, 進める f, 色, 胴の絵, 胴のまん中から軸まで（右向き）, 回る部品 [絵の番地, 軸（絵の左上から）]（奥から）, 元]。R1 の別種 r1b は腕が回らないので、腕も体の絵に入る。r14w は R14 の型 1（色だけ違う）
ROW = {'r1': [1, 'l2_run_m1_12000', 150, 0x2380, [0x25820], (-4.8, -2.5), [[0x27320, (9.2, 8.3)]], FOOT],
       'r1b': [4, 'l2_m4_r4b', 60, 0x23C0, [0x25820], None, [], FOOT],
       'r2': [4, 'l2_run_m4_12000', 90, 0x2340, [0x280A0], (2, -6), [[0x2AAA0, (13, 7)]], FOOT],
       'r5': [1, 'l2_run_m1_12000', 60, 0x2340, [0x280A0], (32.3, -3.8), [[0x28FA0, (8.1, 8.3)]], FREE],
       'r6': [2, 'l2_m2_base', 90, 0x2540, [0x30980], (3.5, -5.4), [[0x30FA0, (13.3, 5.5)]], FREE],
       'r9': [3, 'l2_d3go', 150, 0x2580, [0x2CF20], (0.4, -4.8), [[0x33BE0, (17.3, 7.1)]], FOOT],
       'r14': [5, 'l2_run_m5_3000', 150, 0x2300, [0x24660], (3, -4), [[0x27EE0, (12, 8)]], FOOT],
       'r14w': [5, 'l2_boss_m5_go', 60, 0x2340, [0x24660], (3, -4), [[0x27EE0, (12, 8)]], FOOT],
       'r25': [6, 'l2_run_m6_1500', 100, None, [0x58500], (0, 3), [[0x5BE40, (17, 6)], [0x5BC00, (8, 8)]], FOOT],
       'r26': [4, 'l2_run_m1_12000', 150, None, [0x58000], (0, 4), [[0x5BE40, (17, 6)], [0x5BC00, (8, 8)]], FOOT],
       'r32': [6, 'l2_play_m6_3000', 100, None, [0x5C5E0], (0, 4), [[0x60040, (17, 7)], [0x5FCE0, (8, 9)]], FOOT],
       'd2': [3, 'l2_d2go', 150, None, [0x299E0], (2.6, -6.6), [[0x2C3E0, (14.5, 6.2)]], FOOT],
       'd4': [3, 'l2_d4go', 150, None, [0x355E0, 0x35AE0], (0, 2), [[0x39420, (11, 1)], [0x391E0, (9, 8)]], FOOT],
       'd5': [3, 'l2_d5go', 150, None, [0x398C0, 0x39DC0], (0, 4), [[0x3D700, (10, 2)], [0x3D4C0, (8, 8)]], FOOT]}
C = 100; H = 0x100000; J = {}; e = Sat(); e.run(2)
def cut(im, name): bb = im.getbbox(); im.crop(bb).save(OUT + name + '.png'); return [bb[0] - C, bb[1] - C]
for name, (m, st, n, col, body, at, guns, base) in ROW.items():
    if sys.argv[1:] and name not in sys.argv[1:]: continue
    e.load(state(st)); GS = [g[0] for g in guns]; best = None; keep = {}; off = []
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
                if ck['colr'] == c['colr'] and ck['src'] not in GS + body and qk[0][1] == qk[1][1] and d < 32 * z and (ck['src'] not in near or d < near[ck['src']][1]): near[ck['src']] = (k, d)
            ks = sorted([i] + [k for k, _ in near.values()]); low = [Q[k][1][:, 1].max() for k in ks if k != i]; off.append([right * (o[0] - mid[0]) / z, (o[1] - mid[1]) / z])
            rank = (-min(len(ks), 3), max(low) - min(low) if low else 0)
            if best is None or rank < best[0]: best = (rank, [Q[k] for k in ks], mid, right, v1, cr, z, f)
    if best is None or len(keep) < len(GS): print(name, 'なし', best is None, [hex(k) for k in keep]); continue
    rank, qs, mid, right, v1, cr, z, f = best; o = np.median(off, 0); im = Image.new('RGBA', (2 * C, 2 * C))   # まん中＝胴のまん中
    for c, q, p in qs:
        t = Image.fromarray(tex(v1, cr, dict(c, flip=0))); d = (p - mid) / z; same = (q[1][0] > q[0][0]) == (right > 0)
        im.alpha_composite(t if same else t.transpose(Image.FLIP_LEFT_RIGHT), (round(C + right * d[0] - t.width / 2), round(C + d[1] - t.height / 2)))
    org = [round(o[0]), im.getbbox()[3] - C if base == FOOT else round(o[1])]; p = cut(im, name + 'body'); J[name] = {'body': [p[0] - org[0], p[1] - org[1]]}
    if guns:
        G = Image.new('RGBA', (2 * C, 2 * C)); [G.alpha_composite(keep[s], (round(C - a[0]), round(C - a[1]))) for s, a in guns]; J[name].update(arm=cut(G, name + 'arm'), at=[round(at[0] - org[0]), round(at[1] - org[1])])
    print(name, 'f', f, '色', hex(qs[0][0]['colr']), '部品', [hex(c['src']) for c, _, _ in qs], '足の差', rank, '物は胴のまん中から', np.round(o, 1).tolist(), '散らばり', np.round(np.std(off, 0), 1).tolist(), J[name])
P = OUT + 'split.json'; old = json.load(open(P)) if os.path.exists(P) else {}; json.dump({k: v for k in ROW for v in [J.get(k, old.get(k))] if v}, open(P, 'w'))   # 名前を選んだ時は、ほかの行を残す
