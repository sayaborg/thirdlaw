# レイノス2 の実機：任務 3 の相手を自機から決まった横の距離に留め、武器の 1 回の傷（1 f に減った耐久）を距離ごとに数える（検証 617 章。試作は dmgdist_proto.js）。使い方：python3 l2dmgdist.py 番号[,…] [距離,…]
import sys, collections; sys.path[:0] = ['romtools/scratch/verify', 'romtools']
import leynos2_weapon_fire as W
e = W.e; P = lambda a: e.peek8(a) << 8 | e.peek8(a + 1); L = lambda a: P(a) << 16 | P(a + 2); OT = 0x06018824
def w(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
DS = list(map(int, sys.argv[2].split(','))) if len(sys.argv) > 2 else [40, 70, 100, 130, 160]
for k in map(int, sys.argv[1].split(',')):
    for d in DS:
        W.load('l2_duel_m3_r1.st'); e.run(2); W.setslot(2, k); e.run(4); T = [n for n in range(81, 113) if 0x060A0000 <= L(OT + 120 * n + 4) < 0x060C0000 and 0 < P(OT + 120 * n + 0x1C) < 0x7000]; t = OT + 120 * max(T, key=lambda n: P(OT + 120 * n + 0x1C)); C = collections.Counter(); last = P(t + 0x1C); f = 0; q = 0; K = collections.Counter(); F = []
        while f < 150 and q < 500:
            q += 1; tk = P(0x06018A58); w(0x060189A8, 700)
            if tk & 1 and tk >> 8: e.step(['A'] if q % 16 < 4 else []); continue
            w(t + 0x20, (1024 + d) * 16); w(t + 0x22, 1024 * 16); w(t + 0x1C, 5601); e.step((['RIGHT' if d > 0 else 'LEFT'] if f < 3 else []) + ['B']); f += 1; h = P(t + 0x1C)
            if 0 < 5601 - h < 5601: C[5601 - h] += 1; F.append(f)
            K['%X' % L(t + 4)] += 1
        print(k, W.N.get(str(k)), '距離', d, '傷（1 f の減り: 回数）', dict(C), '合計', sum(a * b for a, b in C.items()), '当たった f', *F, flush=True)
