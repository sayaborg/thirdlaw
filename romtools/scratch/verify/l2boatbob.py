# レイノス2：大きな飛ぶ艇（r3・r4、$060A05D4・$060A05D0）と、R1 などの縦の動きから揺れ（$06032CD4、4 回ずらす・位相 ＋32）を見る（検証 435 章）。使い方：python3 romtools/scratch/verify/l2boatbob.py 状態 f
import sys, collections; sys.path[:0] = ['romtools']
from saturn_emu import Sat
st, F = sys.argv[1], int(sys.argv[2]); e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/%s.st' % st, 'rb').read()); e.run(1)
OT = 0x06018824; s = lambda v: v - 65536 if v > 32767 else v; L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
T = [s(e.peek16(0x06004644 + 2 * i)) for i in range(128)]
def wob(ph, n): i = (ph & 0x3FF) >> 2; v = T[i & 127]; v = ((-v if i & 128 else v) & 0xFFFFFFFF) >> n & 0xFF; return v - 256 if v & 128 else v
P = {}; C = collections.Counter(); D = collections.defaultdict(list); H = collections.Counter()
for f in range(F):
    e.poke8(0x060189A8, 700 >> 8); e.poke8(0x060189A9, 700 & 255); e.step([])
    for n in range(81, 113):
        o = OT + 120 * n; h = L(o + 4)
        if not 0x060A0600 <= h < 0x060A0C00 and h not in (0x060A05D0, 0x060A05D4): P.pop(n, None); continue
        y, ph, st0 = s(e.peek16(o + 0x22)), s(e.peek16(o - 36 + 2)), L(o); H['%X %X' % (h, st0)] += 1; p = P.get(n)
        if p and ph != p[1]: d = y - p[0]; C['位相 ＋%d' % ((ph - p[1]) & 1023)] += 1; C['縦 − 揺れ %d' % (d - wob(ph, 4))] += 1; D[n].append(d - 0)
        P[n] = (y, ph)
print(st, dict(H.most_common(8))); print(C.most_common(14)); [print('  物体', n, '1 f の縦（1/16 px）', v[40:80]) for n, v in list(D.items())[:3]]
