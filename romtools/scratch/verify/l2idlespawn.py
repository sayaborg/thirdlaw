"""検証 405：レイノス2。自機を動かさず（耐久は保つ）、敵の枠 81〜112 に新しく出た物を種類ごとに数える（時間で出る物を見る。試作の側は idlespawn_proto.js）。
使い方：python3 -W ignore romtools/scratch/verify/l2idlespawn.py f数 状態.st.gz 任務"""
import sys, os, gzip, collections
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(HERE, '..', '..'), os.path.join(HERE, '..', '..', '..', 'tools')]
from saturn_emu import Sat; from l2kinds import NAME
N, st, M = int(sys.argv[1]), sys.argv[2], int(sys.argv[3])
e = Sat(); e.run(2); e.load(gzip.open(st).read()); e.run(1); L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
old = {}; T = collections.defaultdict(list)
for f in range(N):
    e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 188); e.step(['A'] if f % 240 in (100, 101) and len(sys.argv) > 4 else [])
    for n in range(81, 113):
        o = 0x06018800 + 120 * n; h = L(o + 40)
        if h and h < 0x06100000 and not old.get(n): T[NAME.get((M, '%X' % h), '%X' % h)].append(f)
        old[n] = h
print(os.path.basename(st), '任務', M, 'GL', e.peekL8(0x002FFC00), '時計', e.peekL16(0x002FFC4C), {k: (len(v), v[:6], v[-1]) for k, v in T.items()})
