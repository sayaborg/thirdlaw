# ヴァルケン：敵の弾の枠（$1286〜）が空きから埋まった f と、その時の処理・位置を並べる＝弾の組の発数（検証 421 章）。自機は動かさない
#  使い方：python3 romtools/scratch/verify/vburst.py フレーム 状態…
import sys; sys.path[:0] = ['romtools']
from collections import Counter
from emu import Emu
e = Emu('v'); s16 = lambda v: v - 65536 if v > 32767 else v
for st in sys.argv[2:]:
    e.load(open('assets/original/romdata/states/' + st + '.bin', 'rb').read()); old = {}; b = []
    for f in range(int(sys.argv[1])):
        if f % 60 == 0: e.data.memory.assign(0x7E14D4, '<u2', 250)
        e.step([]); m = e.ram()[0x7E0000]; W = lambda a: int(m[a]) | int(m[a + 1]) << 8
        for a in range(0x1286, 0x14CA, 0x3A):
            h = W(a)
            if h and old.get(a) == 0: b.append((f, h, W(a + 0xA), s16(W(a + 0x22)), s16(W(a + 0x26))))
            old[a] = h
    for h, d in sorted({(q[1], q[2]) for q in b}): F = [q[0] for q in b if q[1:3] == (h, d)]; print(st, '処理 %04X 威力 %d' % (h, d), len(F), '同じ f の数', sorted(Counter(Counter(F).values()).items()), 'f', F[:18])
