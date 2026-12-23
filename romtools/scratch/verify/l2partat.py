# レイノス2：物 1 つの部品の絵ごとに、置く所・回す軸・描く順を測る（検証 484 章）。使い方：python3 l2partat.py 状態 処理の始め 広さ px f の数 [色の組（16 進、, 区切り）] [絵を置く所]
# 位置は物の位置からの px（右・下が＋）を、左を向いた形にそろえて出す（描く時に左右を返した絵＝四角の始めの角が右、を左向きとみる。返し無しの時は横を裏返す）。順は命令の順（小さいほど奥）
# 環境変数 BASE＝胴の絵の番地（, 区切り）：物の位置でなく、同じ f の胴の絵のまん中からの px で出す（体の上下の揺れを除く）。AT＝横,縦[;横,縦…]：40 f ごとに物を自機からその px へ置き直す（狙う角を変える）
# 角は横を返す前の、絵の横の辺の傾き（左向きにそろえた時計回り）。回る絵は、角の違う 2 つの f から、動かない点（回す軸）を絵の左上からの px で出す
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
import struct, math
from collections import defaultdict
import numpy as np
from saturn_emu import Sat
from leynos2_vdp1 import parse, cmds, tex
from leynos2_sprites import ramof, objects
st, a0, R, N = sys.argv[1], int(sys.argv[2], 16), int(sys.argv[3]), int(sys.argv[4]); COL = {int(c, 16) for c in sys.argv[5].split(',')} if len(sys.argv) > 5 and sys.argv[5] != '-' else None; OUT = sys.argv[6] if len(sys.argv) > 6 else None
BASE = os.environ.get('BASE', '').split(','); e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/%s.st' % st, 'rb').read()); S = defaultdict(list); m = int(st[st.index('_m') + 2]) if '_m' in st else 3; SH = os.environ.get('AT')
for f in range(N):
    e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC)
    if SH and f % 40 == 0:   # 物を自機のそばへ置き直す（AT=横,縦 px）
        for n in list(range(81, 113)) + list(range(9, 19)):
            o = 0x06018824 + 120 * n; h = e.peek16(o + 4) << 16 | e.peek16(o + 6)
            if a0 <= h < a0 + 0x900:
                for k, v in zip((0x20, 0x22), SH.split(';')[f // 40 % len(SH.split(';'))].split(',')): v = 0x4000 + 16 * int(v); e.poke8(o + k, v >> 8); e.poke8(o + k + 1, v & 255)
                break
    e.step([])
    if f % 3: continue
    b = e.save(); ram = ramof(b); H = 0x100000; L = lambda a: struct.unpack('>i', ram[H + a:H + a + 4])[0]; z = struct.unpack('>H', ram[H + 0x18A14:H + 0x18A16])[0] / 256; c0 = [L(0x18960 + 0x9C) / 16 + 1024 - L(0x2F954) / 16, L(0x18960 + 0xA0) / 16 + 1024 - L(0x2F958) / 16]; v1, _, cr = parse(b); C = [c for c in cmds(v1) if c['cmd'] == 2]
    OB = objects(ram, m)
    for n, h, rx, ry in OB:
        if m == 3 and h >> 24 == 3: h = 0x060A0234
        if not a0 <= h < a0 + 0x900: continue
        sx, sy = 160 + z * (c0[0] + rx), 112 + z * (c0[1] + ry)
        if not -10 < sx < 330 or not 0 < sy < 224: continue
        for i, c in enumerate(C):
            if COL and c['colr'] >> 7 not in COL: continue
            q = [((x - sx) / z, (y - sy) / z) for x, y in c['xy']]
            if abs(sum(p[0] for p in q) / 4) > R or abs(sum(p[1] for p in q) / 4) > R: continue
            mx, my = sum(p[0] for p in q) / 4 + rx, sum(p[1] for p in q) / 4 + ry
            if min(OB, key=lambda o: math.hypot(o[2] - mx, o[3] + (-16 if o[0] == 3 else 0) - my))[0] != n: continue   # ほかの物に近い絵は除く
            u, v = ((q[1][0] - q[0][0], q[1][1] - q[0][1]), (q[3][0] - q[0][0], q[3][1] - q[0][1])); left = u[0] * v[1] - u[1] * v[0] < 0   # 裏返しの四角＝左右を返した絵
            if not left: q = [(-x, y) for x, y in q]; u = (-u[0], u[1])
            S['%X' % c['src'], c['w'], c['h'], '%X' % (c['colr'] >> 7)].append((n, f, i, q[0], u, (q[3][0] - q[0][0], q[3][1] - q[0][1]), sum(p[0] for p in q) / 4, sum(p[1] for p in q) / 4))
            if OUT:
                from PIL import Image; p = '%s/p_%X_%dx%d.png' % (OUT, c['src'], c['w'], c['h'])
                if not os.path.exists(p): t = tex(v1, cr, c); Image.fromarray(t).save(p) if t is not None else 0
if BASE == ['auto']:   # 半分より多くの f に出る、回らない絵のうち、いちばん大きい物と、同じ大きさ・同じ組の絵
    top = max(len(v) for v in S.values()); g = max((k for k, v in S.items() if len(v) > top * .4 and max(abs(q[4][1]) for q in v) < 1), key=lambda k: k[1] * k[2]); BASE = [k[0] for k in S if k[1:] == g[1:]]; print('胴', g)
if BASE[0]:
    P = {(q[0], q[1]): (q[6], q[7]) for k, v in S.items() if k[0] in BASE for q in v}
    S = {k: [(q[0], q[1], q[2], (q[3][0] - P[q[0], q[1]][0], q[3][1] - P[q[0], q[1]][1]), q[4], q[5], q[6] - P[q[0], q[1]][0], q[7] - P[q[0], q[1]][1]) for q in v if (q[0], q[1]) in P] for k, v in S.items()}
for k, v in sorted(((k, v) for k, v in S.items() if len(v) > 2), key=lambda t: np.median([q[2] for q in t[1]])):
    if len(v) < 3: continue
    A = [round(math.degrees(math.atan2(-q[4][1], -q[4][0]))) for q in v]; X = [round(q[6], 1) for q in v]; Y = [round(q[7], 1) for q in v]; s = '絵 %s %d×%d 組 %s 数 %d 順 %d まん中 横 %s〜%s 縦 %s〜%s（中央 %s, %s） 角 %d〜%d' % (*k, len(v), np.median([q[2] for q in v]), min(X), max(X), min(Y), max(Y), np.median(X), np.median(Y), min(A), max(A))
    if max(A) - min(A) > 8:   # 軸：物の位置からの点 P と、絵の中の点 (a, b)。P = q0 + a·û + b·v̂ を最小 2 乗で
        V = v
        for _ in range(12):   # 残りの大きい f（となりの物の絵が混じった分）を除きながら合わせる
            M, B = [], []
            for q in V:
                U = np.array(q[4]) / k[1]; W = np.array(q[5]) / k[2]
                for i in (0, 1): M.append([1 - i, i, -U[i], -W[i]]); B.append(q[3][i])
            M, B = np.array(M), np.array(B); r, *_ = np.linalg.lstsq(M, B, rcond=None); E = np.abs(M @ r - B).reshape(-1, 2).max(1)
            if E.max() < 1.6 or len(V) < 8: break
            V = [q for q, x in zip(V, E) if x < max(1.6, np.percentile(E, 85))]
        s += ' 軸 胴（物）から (%.1f, %.1f)、絵の左上から (%.1f, %.1f)、残り %.1f（%d／%d）' % (*r, E.max(), len(V), len(v))
    print(s)
