# レイノス：山なりの弾 $6FE4 の縦の加速と、出た時の縦の速さ・上がる高さを、状態ごとに数える（検証 524 章。7a の居住区の中は重さが 0x1200）。使い方：python3 -W ignore romtools/scratch/verify/lylobfall.py 状態…
import sys, collections; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, s16, SLOTS, D
e = emu(); R = lambda m, a: (w16(m, a) << 16 | w16(m, a + 2)) - ((w16(m, a) >> 15) << 32)
for st in sys.argv[1:]:
    e.load(open(D + st + '.bin', 'rb').read()); T = {}; A = collections.Counter(); H = collections.Counter(); m = mem(e)
    for f in range(2400):
        e.data.memory.assign(0xFFB044, '>u1', 9); e.step(['RIGHT', 'B'] if f % 60 < 30 else ['RIGHT']); m = mem(e)
        for s in SLOTS:
            if w16(m, s) != 0x6FE4: 
                T.pop(s, None); continue
            v = [R(m, s + o) for o in (0x1A, 0x1E, 0x22)]
            if s in T:
                for i in range(3):
                    d = v[i] - T[s][i]
                    if d: A['+%X %+d/65536' % (0x1A + 4 * i, d)] += 1
            else: H['出た時 ' + '/'.join('%.2f' % (x / 65536) for x in v)] += 1
            T[s] = v
    print(st, '面の重さ 0x%X' % w16(m, 0xB720), A.most_common(4), H.most_common(5), flush=True)
