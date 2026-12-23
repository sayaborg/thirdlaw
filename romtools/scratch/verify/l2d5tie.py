# レイノス2：試合 5 人目（毎 f の処理 $060A78C0）がひも（$06032A2C：画面の中心から縦 448・横 640 px）にかかるか、かかったあと戻るか（検証 426 章。327.3 の【未】の答え）
#  使い方：python3 romtools/scratch/verify/l2d5tie.py f 数。自機は左の壁へ押しつけたまま、始めの 1100 f は 60 f ごとに跳ぶ。縦か横に 100 px より大きく飛んだ f と、200 f ごとの位置（画面の中心から）を出す
import os, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, os.path.join(H, '..', '..')]
import l2energy as E
e, W = E.e, E.W; M = 0x06018824 + 360; B = 0x06018824 + 120 * 112; W.load('l2_d5go.st'); e.run(2); p = None
s = lambda v: v - 65536 if v > 32767 else v
P = lambda a: s(e.peek16(a)) / 16
for f in range(int(sys.argv[1])):
    e.poke8(M + 0x1C, 2); e.poke8(M + 0x1D, 188); e.step((['LEFT'] if f < 1100 else ['RIGHT'] if f // 200 % 2 else ['LEFT']) + (['A'] if f % 60 < 20 else [])); x, y = P(B + 0x20), P(B + 0x22)
    if f % 200 == 0 or p and abs(x - p[0]) + abs(y - p[1]) > 100:
        q = e.save(); c = [s(E.gb(q, a) << 8 | E.gb(q, a + 1)) / 16 for a in (200, 202)]
        print(f, '飛んだ' if f % 200 else '', '相手（中心から）', x - c[0], y - c[1], '自機から', x - 1024, y - 1024, '段 %04X' % e.peek16(B + 2), flush=True)
    p = (x, y)
