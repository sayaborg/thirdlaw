"""検証 506：レイノス2 の状態を進め、物の枠 113〜299 に生まれた物（弾・飾り）を処理の番地で数え、同じ f に近い持ち主（枠 3〜112）の処理と、生まれる間（f）を並べる。環境変数 SCRIPT=1 で、処理でなく「処理:絵の台本（＋28）」ごとに分ける。使い方：python3 l2fxborn.py f 状態…"""
import sys, gzip, os, collections; sys.path[:0] = ['romtools', 'tools']
from saturn_emu import Sat
e = Sat(); e.run(2); N = int(sys.argv[1]); B = 0x06018824; W = e.peek16; S = lambda v: v - 65536 if v > 32767 else v; L = lambda a: W(a) << 16 | W(a + 2)
C = collections.defaultdict(collections.Counter); G = collections.defaultdict(collections.Counter); ST = collections.defaultdict(collections.Counter)
for st in sys.argv[2:]:
    e.load(gzip.open('assets/original/romdata/states/leynos2/%s.st.gz' % st).read()); e.run(1); old = {n: L(B + 120 * n + 4) for n in range(113, 300)}; last = {}
    for f in range(N):
        e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC); e.step([['RIGHT', 'B'], ['RIGHT', 'A'], ['LEFT', 'B'], []][f // 40 % 4]); O = None
        for n in range(113, 300):
            a = B + 120 * n; h = L(a + 4)
            if h and not old[n]:
                if os.environ.get('SCRIPT'): h = '%08X:%08X' % (h, L(a + 0x28))
                x, y = S(W(a + 0x20)), S(W(a + 0x22))
                O = O or [(q, L(B + 120 * q + 4), S(W(B + 120 * q + 0x20)), S(W(B + 120 * q + 0x22))) for q in range(3, 113) if L(B + 120 * q + 4)]
                o = min(O, key=lambda o: abs(o[2] - x) + abs(o[3] - y), default=(0, 0, x, y)); k = '自機' if o[0] == 3 else '%08X' % o[1]
                C[h][k] += 1; ST[h][st] += 1
                if (h, o[0]) in last and f > last[h, o[0]]: G[h, k][f - last[h, o[0]]] += 1
                last[h, o[0]] = f
            old[n] = L(a + 4)
for h in sorted(C):
    print(h if isinstance(h, str) else '%08X' % h, sum(C[h].values()), '持ち主', [(k, c, '間', G[h, k].most_common(2)) for k, c in C[h].most_common(4)], '状態', [s for s, _ in ST[h].most_common(3)])
