# レイノス2：飛ぶ敵 R6 の縦の揺れを実機で測り、表から作った値と比べる（検証 435 章）。1 f の縦の動き − 縦の速さ＝揺れ。
# 使い方：python3 romtools/scratch/verify/l2wobrun.py 状態 f [hit]
import sys, collections, struct; sys.path[:0] = ['romtools']
from saturn_emu import Sat
st, F, HIT = sys.argv[1], int(sys.argv[2]), len(sys.argv) > 3; e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/%s.st' % st, 'rb').read()); e.run(1)
OT = 0x06018824; s = lambda v: v - 65536 if v > 32767 else v; L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
T = [s(e.peek16(0x06004644 + 2 * i)) for i in range(128)]
def wob(ph, n): i = (ph & 0x3FF) >> 2; v = T[i & 127]; v = ((-v if i & 128 else v) & 0xFFFFFFFF) >> n & 0xFF; return v - 256 if v & 128 else v
N = {0x060A8974: ('B', 3), 0x060A8A20: ('D', 3), 0x060A8AA4: ('F', 6), 0x060A8B88: ('H', 3)}
P = {}; C = collections.Counter(); S = {}; out = []; t0 = {}
for f in range(F):
    e.poke8(0x060189A8, 700 >> 8); e.poke8(0x060189A9, 700 & 255); e.step([])
    for n in range(81, 113):
        o = OT + 120 * n
        if L(o + 4) != 0x060A86C8 or L(o) not in N: P.pop(n, None); continue
        k, sh = N[L(o)]; y, vy, ph = s(e.peek16(o + 0x22)), s(e.peek16(o + 0x12)), s(e.peek16(o - 36 + 16)); p = P.get(n)
        if p and p[0] == k:
            w = wob(ph, sh); d = y - p[1]; r = 'ほかの力' if d not in (w, w + vy) else ('揺れだけ' if d == w and vy and k != 'F' else '合う')
            C[k + ' ' + r] += 1; a = S[n]; a[1] += w; a[2] += 1; a[3] = min(a[3], a[1]); a[4] = max(a[4], a[1])
        else:
            if n in S: out.append(S[n])
            S[n] = [k, 0, 0, 0, 0]
            if k == 'F': t0[n] = f
        if HIT and k == 'F' and f - t0.get(n, f) == 20: e.poke8(o + 13, 1)
        P[n] = (k, y)
print(st, 'hit' if HIT else '', dict(C))
for k in 'BDFH':
    v = [(a[2], a[1] / 16, a[3] / 16, a[4] / 16) for a in out if a[0] == k and a[2] > 3]; print('  ', k, '回', len(v), '[f, 揺れの和 px（下が＋）, 上の端, 下の端]', [tuple(round(q, 1) for q in a) for a in v[:8]])
