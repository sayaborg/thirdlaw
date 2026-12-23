"""検証 501：銃口の光が出た f に、いちばん近い物はだれか（弾に結びつかない光の持ち主さがし）。使い方：python3 l2litowner.py 状態 [f 200]
 物の置き場は自機からの差（$20・$22）× 画面の倍率。画面の中心からの差と、その f の光の置き場を比べ、弾（113〜299）でない物のうち近い物の処理の番地と種類を出す"""
import sys, os; R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); sys.path.insert(0, R)
from collections import Counter
import numpy as np
from saturn_emu import Sat
from leynos2_vdp1 import parse, cmds
from leynos2_foe_light import ld, OT, REC, MOVE
st, N = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 200
e = Sat(); e.run(2); e.load(ld(st)); e.run(1); L = lambda p: e.peek16(p) << 16 | e.peek16(p + 2); s16 = lambda v: v - 65536 if v >= 32768 else v
prev = {n: L(OT + 120 * n + 4) for n in range(300)}; B = []; O = []
for f in range(N):
    e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC); e.step([]); z = e.peek16(0x06018A14) / 256; obj = []; new = []
    for n in range(300):
        p = OT + 120 * n; w = L(p + 4); a = L(p)
        xy = [(s16(e.peek16(p + k)) / 16 - 1024) * z for k in (0x20, 0x22)]
        if a or w:
            if w in MOVE:
                if prev[n] not in MOVE and n >= 113: new.append((a - REC) // 20 if a >= REC else -1)
            else: obj.append((n, '%X:%X' % (a, w), xy))
        prev[n] = w
    lit = [(np.array(c['xy']).reshape(-1, 2).mean(0) - 160, c['colr']) for c in cmds(parse(e.save())[0]) if c['src'] == 0x70EA0]
    for q, col in lit: B.append((f, q, col, obj, new))
for f, q, col, obj, new in B:
    r = sorted(obj, key=lambda o: np.hypot(o[2][0] - q[0], o[2][1] - q[1]))[:2]
    O.append(('%X' % col, tuple(o[1] for o in r[:1]), '弾 ' + ','.join(map(str, sorted(set(new)))) or '無し'))
for k, v in Counter(O).most_common(16): print(st, v, k)
