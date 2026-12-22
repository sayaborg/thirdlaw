# レイノス2：灰・緑の艇（$060A0708）の、目標の高さ r10＋20 が替わった f と量、爆弾の数え r10＋8 が進む f を、止まっている f と動いている f に分けて数える（検証 373 章）
# 使い方：python3 romtools/scratch/verify/l2boatalt.py 状態 f
import sys, collections; sys.path[:0] = ['romtools']
from saturn_emu import Sat
st, F = sys.argv[1], int(sys.argv[2]); e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/%s.st' % st, 'rb').read()); e.run(1)
OT = 0x06018824; s = lambda v: v - 65536 if v > 32767 else v; L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2); P = {}; C = collections.defaultdict(collections.Counter); D = collections.defaultdict(list); base = {}
for f in range(F):
    e.poke8(0x060189A8, 700 >> 8); e.poke8(0x060189A9, 700 & 255); e.step([])
    for n in range(81, 113):
        o = OT + 120 * n
        if L(o + 4) != 0x060A0708: P.pop(n, None); continue
        q = (L(o - 16), e.peek16(o - 28), s(e.peek16(o + 16)), e.peek8(o - 26), L(o + 80), L(o - 20) & 0xFFFF, e.peek8(o + 11)); k = (n, '緑' if q[6] else '灰'); p = P.get(n); P[n] = q
        if p is None: base[n] = q[5]; continue
        if q[0] != p[0]: D[k].append((f, (q[0] - p[0]) / 16, '元から %.0f' % ((q[0] - q[5]) / 16)))
        mv = '止' if p[2] == 0 else '動'; C[k][mv] += 1; C[k][mv + '・数え進む'] += q[1] > p[1]; C[k]['落とす'] += q[3] != p[3]
for k in sorted(C): print(st, k, dict(C[k]), '目標の替わり', D[k][:12])
