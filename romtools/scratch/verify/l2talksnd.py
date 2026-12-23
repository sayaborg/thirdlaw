"""レイノス2：会話の番号 $06018A58 が変わった f と、その前後 6 f に頼まれた効果音を並べる（試作 463）。python3 -W ignore romtools/scratch/verify/l2talksnd.py f の数 状態…"""
import sys, gzip; sys.path[:0] = ['romtools']
from saturn_emu import Sat
e = Sat(); e.run(2)
for st in sys.argv[2:]:
    e.load(gzip.open('assets/original/romdata/states/leynos2/%s.st.gz' % st).read()); e.run(2); pv = None; T = []; S = []; frz = 0
    for f in range(int(sys.argv[1])):
        for c in range(8): e.poke8(0x06004DB4 + 4 * c, 0); e.poke8(0x06004DB5 + 4 * c, 0x28)
        w = e.peek16(0x06018A58); frz = frz + 1 if w & 1 and w >> 8 else 0; e.step(['START'] if frz > 60 and f % 20 < 8 else ['RIGHT']); w = e.peek16(0x06018A58)
        S += [(f, '%02X' % v) for v in (e.peek16(0x06004DB4 + 4 * c) for c in range(8)) if v != 0x28]
        if w != pv: T.append((f, '%04X' % w)); pv = w
    print(st, ' ／ '.join('%d %s %s' % (f, w, ','.join('%+d:%s' % (g - f, k) for g, k in S if -6 <= g - f <= 6)) for f, w in T))
