# レイノス2 の原作 ROM（エミュレーター）：武器ごとに、撃ちながら 立つ・歩く・引き返す・跳ぶ 時の自機の横の動き（px）を測る（検証 615 章。試作は armslide_proto.js）。使い方：python3 l2armmove.py 番号[,番号…] [状態]
import sys; sys.path[:0] = ['romtools/scratch/verify', 'romtools']
import leynos2_weapon_fire as W
e = W.e; N = W.N; st = (sys.argv[2] if len(sys.argv) > 2 else 'l2_m1_play') + '.st'
P = lambda a: e.peek8(a) << 8 | e.peek8(a + 1); X = lambda: (P(0x060189FC) << 16 | P(0x060189FE)) / 16
def run(k, pre, n, now, m):
    W.load(st); e.run(2); W.setslot(2, k); e.run(10); a = lambda: (W.slot(2)[4], W.slot(2)[9]); hold = lambda: (e.poke8(0x060189A8, 2), e.poke8(0x060189A9, 0xBC))
    for _ in range(n): hold(); e.step(pre)
    x = X(); s = 0; p = a(); T = []
    for f in range(m):
        hold(); e.step(now(f)); q = a(); s += q != p; p = q
        if f % 15 == 14: T.append(round(X() - x))
    return '%s（弾数の減り %d 回）' % (' '.join(map(str, T)), s)
for k in map(int, sys.argv[1].split(',')):
    print(k, N.get(str(k)), '| 立つ', run(k, [], 30, lambda f: ['B'], 90), '| 歩く', run(k, ['RIGHT'], 40, lambda f: ['RIGHT', 'B'], 90), '| 歩く 撃たない', run(k, ['RIGHT'], 40, lambda f: ['RIGHT'], 90), '| 逆', run(k, ['RIGHT'], 60, lambda f: ['LEFT', 'B'], 60), '| 跳ぶ', run(k, ['RIGHT'], 40, lambda f: ['RIGHT', 'B'] + ['A'] * (f < 4), 60), flush=True)
