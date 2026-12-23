# レイノス2：物が「生まれた」（枠が空きだった）と「処理の番地が替わった」を分けて数える（検証 421 章。ヴァルケン・レイノスは birthscan.py）
#  使い方：python3 romtools/scratch/verify/l2birthscan.py フレーム 状態…     （枠 60 以上。武器は撃たない）
import sys; sys.path[:0] = ['romtools', 'tools']
from collections import Counter, defaultdict
from saturn_emu import Sat
import gzip
e = Sat(); e.run(2); N = int(sys.argv[1]); born, turn, same = Counter(), defaultdict(list), defaultdict(Counter); L = lambda a: e.peek16(a) << 16 | e.peek16(a + 2); OT = 0x06018824
for st in sys.argv[2:]:
    e.load(gzip.open('assets/original/romdata/states/leynos2/' + st + '.st.gz').read()); e.run(1); old = {}; age = {}
    for f in range(N):
        if f % 30 == 0: e.poke8(0x060189A8, 0); e.poke8(0x060189A9, 160)
        e.step([['RIGHT'], ['LEFT'], ['A'], ['RIGHT']][f // 80 % 4]); now = Counter()
        for n in range(33, 252):
            h = L(OT + 120 * n + 4); o = old.get(n, h)
            if h and not o: born[h] += 1; age[n] = f; now[h] += 1
            elif h and o != h: turn[o, h].append(f - age.get(n, f))
            old[n] = h
        for h, c in now.items(): same[h][c] += 1
for h, n in sorted(born.items()): print('生まれた %08X' % h, n, '同じ f に出た数', sorted(same[h].items()))
for (o, h), v in sorted(turn.items(), key=lambda q: -len(q[1])):
    if not born[h]: print('番地が替わるだけ %08X → %08X' % (o, h), len(v), '生まれてからの f', Counter(v).most_common(4))
