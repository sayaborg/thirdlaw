# レイノス2：状態ファイルを右＋撃つで動かし、出て来た物の処理の番地（物の先頭の 4 バイト）を全部集める（検証 471.3）。使い方：python3 l2handlers.py f数 組 組の数
import sys, glob, os, collections; sys.path[:0] = ['romtools']
from saturn_emu import Sat
e = Sat(); e.run(2); R = collections.defaultdict(lambda: [0, set(), None]); KEY = (['RIGHT', 'B'], ['RIGHT'], ['RIGHT', 'B'], ['LEFT']); n, i, k = map(int, sys.argv[1:4])
for s in sorted(glob.glob('/home/claude/rom/saturn_save/*.st'))[i::k]:
    try: e.load(open(s, 'rb').read())
    except Exception: continue
    nm = os.path.basename(s)[:-3]
    for f in range(0, n, 5):
        for o in range(0, 64):
            b = 0x06018824 + 120 * o; h = e.peek16(b) << 16 | e.peek16(b + 2)
            if 0x06000000 < h < 0x06100000: q = R['%08X' % h]; q[0] += 1; q[1].add(nm); q[2] = q[2] or (o, f)
        e.run(5, KEY[f // 5 % 4])
for h, q in sorted(R.items()): print(h, q[0], ','.join(sorted(q[1])[:5]), *q[2])
