# レイノス2：自機を置いたまま、出て 60 f たった敵（枠 81〜112）を倒し続け、新しく出た物を種類ごとに数える（検証 456 章。405.3 の残り）
# 使い方：python3 -W ignore l2keepkill.py f数 状態:任務…（saturn_save の名前、.st なし）
import sys, collections; sys.path[:0] = ['romtools', 'tools']
from saturn_emu import Sat; from l2kinds import NAME
e = Sat(); e.run(2); N = int(sys.argv[1]); L = lambda a: e.peek16(a) << 16 | e.peek16(a + 2)
for q in sys.argv[2:]:
    st, M = q.split(':'); M = int(M); e.load(open('/home/claude/rom/saturn_save/%s.st' % st, 'rb').read()); e.run(1); on = {}; dead = set(); T = collections.defaultdict(list); R = collections.defaultdict(list); X = collections.defaultdict(list)
    for f in range(N):
        e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 188); e.step(['A'] if f % 240 in (100, 101) else [])
        for n in range(81, 113):
            b = 0x06018824 + 120 * n; h = L(b + 4); hp = e.peek16(b + 0x1C)
            if not h or h >= 0x06100000: on.pop(n, None); dead.discard(n); continue
            k = NAME.get((M, '%X' % h), '%X' % h)
            if n not in on:
                on[n] = f
                if f: T[k].append(f); X[k].append((e.peek16(b + 0x20) >> 4) - 1024)
            if n in dead and 0 < hp < 32768: R[k].append(f); dead.discard(n); on[n] = f
            if 0 < hp < 32768 and f - on[n] >= 60 and h >= 0x060A0000 and n not in dead: e.poke8(b + 0x1C, 0); e.poke8(b + 0x1D, 0); dead.add(n)
    print(st, '任務', M, {k: (len(v), v[:5], v[-1], '横', X[k][:4]) for k, v in T.items()}, '同じ枠で戻った', {k: (len(v), v[:5]) for k, v in R.items()}, flush=True)
