# ヴァルケンの歩兵（種類 4A、処理の組 $83:AC1F）の考える数え ＋12 が、段ごとに進むか・戻るかを見る（検証 437 章）。使い方：python3 romtools/scratch/verify/vinfcount.py [f]
import sys, struct, collections; sys.path.insert(0, 'romtools')
from emu import Emu
e = Emu('v'); e.load(open('assets/original/romdata/states/st_s3_k4A.bin', 'rb').read()); F = int(sys.argv[1]) if len(sys.argv) > 1 else 1200
rd = lambda r, a: struct.unpack_from('<H', r, a)[0]; P = {}; C = collections.Counter(); R = collections.defaultdict(list)
for f in range(F):
    e.data.memory.assign(0x7E14D4, '|u1', 0); e.data.memory.assign(0x7E14D5, '|u1', 1); e.step([]); r = bytes(e.ram()[0x7E0000])
    for o in range(0x1578, 0x17F6, 0x3A):
        if rd(r, o + 0x2A) != 0xAC1F or not rd(r, o): P.pop(o, None); continue
        h, n = rd(r, o), rd(r, o + 0x12); p = P.get(o)
        if p: d = n - p[1]; C['%04X 数え %s' % (p[0], '＋%d' % d if 0 <= d < 4 else '戻る')] += 1; (R[o].append((f, '%04X→%04X' % (p[0], h), p[1], n)) if not 0 <= d < 4 or h != p[0] else None)
        P[o] = (h, n)
print(dict(C)); [print('%04X' % o, v[:24]) for o, v in R.items()]
